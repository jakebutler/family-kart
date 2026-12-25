// Real host, two phones with real touch input and whole balloon battles in all
// arenas, on the pad of the Grand Prix. Run after npm run build, on its own:
//   node tests/battle-live.mjs [park] [fort] [mantel]
// Pictures land in test-results/battle-live if E2E_CAPTURE is set.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { blackBox } from './black-box.mjs'

const NAMES = {
  park: /Balloon Park/i,
  fort: /Jojo.s Box Fort/i,
  mantel: /The Mantelpiece/i,
}
const keys = process.argv.slice(2).filter((k) => k in NAMES)
const arenas = keys.length ? keys : Object.keys(NAMES)
const port = Number(process.env.E2E_PORT ?? 3234)
const url = 'http://127.0.0.1:' + port
const out = 'test-results/battle-live'
/** A machine without a graphics card takes its time. */
const PATIENCE = 240_000

assert(existsSync('dist/server.mjs'), 'Run npm run build first')
mkdirSync(out, { recursive: true })
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
await once(server.stdout, 'data')
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    [
      '/usr/bin/chromium',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ].find(existsSync),
  args: [
    '--enable-unsafe-swiftshader',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
  ],
})
const errors = []
const box = await blackBox(browser, out + '/black-box.txt')
let opened = 0
const began = performance.now()
const log = (...words) =>
  console.log(
    '[' + ((performance.now() - began) / 1000).toFixed(1) + 's]',
    ...words,
  )

async function open(width, height, look) {
  const isMobile = look !== undefined
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile,
    hasTouch: isMobile,
  })
  const page = await context.newPage()
  // Each phone remembers somebody else, so nobody has to choose.
  if (isMobile)
    await page.addInitScript(
      (l) => localStorage.setItem('kart:look', l),
      String(look * 10),
    )
  page.setDefaultTimeout(PATIENCE)
  box.watch(page, (isMobile ? 'phone ' : 'tv ') + ++opened)
  page.on('pageerror', (error) => errors.push(error.message))
  return page
}

async function play(arena) {
  const tv = await open(960, 540)
  const shoot = async (page, name) => {
    if (process.env.E2E_CAPTURE)
      await page.screenshot({ path: `${out}/${arena}-${name}.png` })
  }
  const state = (get) =>
    tv.evaluate(
      (get) => new Function('r', 'return ' + get)(familyKart.race()),
      get,
    )
  const phase = (page, p) =>
    page
      .locator(`body[data-phase=${p}]`)
      .waitFor({ state: 'attached', timeout: PATIENCE })
  // Counts race time. A busy machine runs slower than the clock.
  const until = (seconds) =>
    tv.waitForFunction(
      (t) => familyKart.race().battle.clock > t,
      Math.round(seconds * 60),
    )

  await tv.goto(
    `${url}/host/?mode=battle&arena=${arena}&quality=low&difficulty=normal`,
  )
  await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
  await tv.click('#chooser')
  assert.match(
    await tv
      .locator('.arena[aria-pressed=true], .arena[aria-checked=true]')
      .innerText(),
    NAMES[arena],
  )
  assert.equal(await tv.locator('.arenas .arena').count(), 4)
  await shoot(tv, 'setup')
  await tv.keyboard.press('Escape')
  const code = await tv.locator('#code').innerText()
  const phones = []
  for (const look of [1, 2]) {
    const phone = await open(844, 390, look)
    await phone.goto(url + '/pad/?room=' + code)
    await phone.locator('body[data-phase=lobby] #ready').waitFor()
    phones.push(phone)
  }
  const [one] = phones
  log(arena, 'two phones in the lobby')

  async function begin() {
    for (const p of phones)
      // It beats like a heart, and so never stands still. A tap on the page
      // after a battle would still belong to that battle.
      await p
        .locator('body[data-phase=lobby][data-ready=false] #ready')
        .tap({ force: true })
    // Everybody is ready, so the battle also begins by itself a little later.
    await tv.waitForFunction(() => {
      if (document.body.dataset.phase !== 'lobby') return true
      document.querySelector('#start:enabled')?.click()
      return false
    })
    await phase(tv, 'race')
    await phase(one, 'race')
    assert.deepEqual(
      await state('r.battle.drivers.map((d) => d.balloons)'),
      [5, 5, 5, 5],
    )
    assert.equal(await state('r.battle.arena'), arena)
    assert.equal(await tv.locator('#pane0 .bt-lives svg').count(), 5)
  }
  await begin()

  // The stick steers and the brake stops, as in a race.
  const stick = await one.locator('#stick').boundingBox()
  const touch = await one.context().newCDPSession(one)
  const finger = (type, dx) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd'
          ? []
          : [
              {
                x: stick.x + stick.width / 2 + dx,
                y: stick.y + stick.height / 2,
              },
            ],
    })
  await until(1)
  await finger('touchStart', 0)
  await finger('touchMove', stick.width * 0.4)
  const turned = tv.waitForFunction(() => familyKart.race().karts[0].turn > 0.5)
  await turned
  await finger('touchEnd')
  log(arena, 'the stick steers')
  assert(await one.locator('#item').isVisible())
  assert(await one.locator('#radar').isVisible())
  await shoot(tv, 'race')
  await shoot(one, 'pad')

  // From here on the computer drives, and pops are helped along.
  await tv.evaluate(() => {
    familyKart.drive(true)
    window.hit = async (seat, by) => {
      const { gp, battle } = familyKart.race()
      const kart = (s) => gp.karts.find((k) => k.seat === s)
      const [a, b] = [kart(by), kart(seat)]
      for (let i = 0; i < 400 && battle.drivers[seat].balloons; i++) {
        if (gp.flow !== 'race') return
        const w = (i % 8) * 0.8
        Object.assign(a, {
          x: b.x + Math.cos(w) * 1.5,
          y: b.y,
          z: b.z + Math.sin(w) * 1.5,
          starTicks: 40,
        })
        battle.drivers[by].room = battle.drivers[seat].room
        battle.drivers[seat].balloons = 1
        b.invulnTicks = b.bubbleTicks = b.starTicks = 0
        await new Promise(requestAnimationFrame)
      }
    }
  })
  await until(5)
  // Each pane says where the others are: over their karts, or at its rim.
  for (const pane of ['#pane0', '#pane1'])
    await tv.locator(`${pane} .bt-who:visible`).first().waitFor()
  await tv.evaluate(() => hit(0, 1))
  await one.locator('#controller.watching #watching').waitFor()
  await tv.locator('#pane0 .bt-feed em', { hasText: 'OUT' }).waitFor()
  log(arena, 'out of balloons, and watching')

  // Whoever is out can drop a peel, and choose whom to follow.
  await one.locator('#item.ready').waitFor()
  await tv.locator('#pane0 .bt-watch.armed').waitFor()
  await shoot(tv, 'watch')
  await shoot(one, 'pad-out')
  await tv.evaluate(() => familyKart.drive(false))
  await one.locator('#item').tap({ force: true })
  await tv.waitForFunction(
    () => familyKart.race().battle.drivers[0].prank > 400,
  )
  const before = await state('r.focus[0]')
  // A thumb stays down for a moment, and so must this one.
  const brake = await one.locator('#brake').boundingBox()
  const down = { x: brake.x + brake.width / 2, y: brake.y + brake.height / 2 }
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [down],
  })
  await tv.waitForFunction((s) => familyKart.race().focus?.[0] !== s, before)
  await finger('touchEnd')
  await tv.evaluate(() => familyKart.drive(true))
  log(arena, 'a peel dropped, and another driver to follow')

  await tv.evaluate(() => hit(2, 1))
  await tv.evaluate(() => hit(3, 1))
  await tv.waitForFunction(() => familyKart.race().gp.flow === 'finish')
  await shoot(tv, 'last')
  await phase(tv, 'results')
  assert.deepEqual(await state('r.battle.winners'), [1])
  assert.match(await tv.locator('#title').textContent(), /wins!/i)
  await shoot(tv, 'results')
  log(arena, 'results')

  await tv.locator('#options button', { hasText: 'Rematch' }).click()
  await begin()
  await until(3)
  log(arena, 'rematch')
  for (const page of [tv, ...phones]) await page.context().close()
}

try {
  for (const arena of arenas) await play(arena)
  assert.deepEqual(errors, [])
  console.log('Battle rehearsal passed')
} catch (e) {
  const pages = browser.contexts().flatMap((c) => c.pages())
  for (const [i, page] of pages.entries()) {
    const at = await page
      .evaluate(() => JSON.stringify(document.body.dataset))
      .catch(() => 'no answer')
    log('page', i, at)
    await page.screenshot({ path: `${out}/failed-${i}.png` }).catch(() => {})
  }
  throw e
} finally {
  box.done()
  await browser.close()
  server.kill()
}
