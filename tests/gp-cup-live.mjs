// Built-host rehearsal of the Grand Prix modes: a whole cup on the keyboard
// with a reload in the middle, a time trial against two ghosts, and phones that
// follow the TV from one course to the next. `familyKart.finish()` lets the
// computer drive the rest of a race at once. Run after npm run build.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { blackBox } from './black-box.mjs'

const port = Number(process.env.E2E_PORT ?? 3247)
assert(port > 1023 && port <= 65535)
const url = 'http://127.0.0.1:' + port
const out = process.env.E2E_OUT ?? 'test-results/gp-cup-live'
const only = process.env.E2E_ONLY
const executablePath =
  process.env.CHROMIUM_PATH ||
  [
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find(existsSync)

await mkdir(out, { recursive: true })
assert(existsSync('dist/server.mjs'), 'Run npm run build first')
const errors = []
let opened = 0
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
await Promise.race([
  once(server.stdout, 'data'),
  once(server, 'exit').then(() => {
    throw Error('Check E2E_PORT')
  }),
])
const browser = await chromium.launch({
  executablePath,
  args: [
    '--enable-unsafe-swiftshader',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
  ],
})
const box = await blackBox(browser, out + '/black-box.txt')
async function open(width, height, phone = false) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: phone,
    hasTouch: phone,
  })
  const page = await context.newPage()
  // E2E_PATIENCE=6 waits six times as long, for a computer with much to do.
  page.setDefaultTimeout(60000 * Number(process.env.E2E_PATIENCE ?? 1))
  box.watch(page, (phone ? 'phone ' : 'tv ') + ++opened)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return page
}
const phase = (page, name) =>
  page.waitForFunction((n) => document.body.dataset.phase === n, name)
const ready = (page) =>
  page.locator('body[data-phase=lobby] #demo:enabled').waitFor()
const finish = (page) => page.evaluate(() => window.familyKart.finish())
const hash = (page) =>
  page.evaluate(() => window.familyKart.race().gp.trackHash)
const shoot = (page, name) => page.screenshot({ path: `${out}/${name}.png` })

async function cup() {
  const tv = await open(1280, 720)
  await tv.goto(url + '/host/?fly=0')
  await ready(tv)
  await shoot(tv, 'lobby')
  await tv.click('#chooser')
  await tv.locator('#rosemary').waitFor()
  await wait(400)
  await shoot(tv, 'courses')
  await tv.click('#cup')
  await wait(400)
  await shoot(tv, 'cups')
  await tv.click('#apply')
  const roads = new Set()
  for (let n = 1; n <= 3; n++) {
    await phase(tv, 'race')
    await wait(900)
    roads.add(await hash(tv))
    await shoot(tv, 'race-' + n)
    assert.equal(await finish(tv), true)
    await tv.locator('#tour[data-view=table]').waitFor()
    if (n === 1) {
      await wait(1300)
      await shoot(tv, 'points')
    }
    await tv.locator('#tour .tour-actions .primary').waitFor()
    await wait(700)
    await shoot(tv, 'standings-' + n)
    await tv.keyboard.press('Enter')
    if (n === 3) break
    await tv.locator('#tour[data-view=next]').waitFor()
    if (n === 2) {
      // A closed lid must not cost anyone their cup.
      await tv.reload()
      await ready(tv)
      const label = await tv.locator('#start').innerText()
      assert.match(label, /Race 3 of 3/)
      await shoot(tv, 'resumed')
      await tv.click('#demo')
    } else {
      await tv.locator('#tourGo:enabled').waitFor()
      await wait(700)
      await shoot(tv, 'next-' + (n + 1))
      await tv.keyboard.press('Enter')
    }
  }
  assert.equal(roads.size, 3, 'three different roads')
  await tv.locator('#tour[data-view=podium]').waitFor()
  await tv.locator('#tour .tour-actions .primary').waitFor()
  await wait(900)
  await shoot(tv, 'podium')
  await tv.keyboard.press('Enter')
  await ready(tv)
  await tv.reload()
  await ready(tv)
  assert.match(await tv.locator('#start').innerText(), /Start cup/)
  await tv.close()
  console.log('Cup on the keyboard, with a reload, passed')
}

async function trial() {
  const tv = await open(1280, 720)
  await tv.goto(url + '/host/?course=rosemary&fly=0')
  await ready(tv)
  await tv.click('#chooser')
  await tv.click('#trial')
  await wait(300)
  await shoot(tv, 'trial-setup')
  await tv.click('#apply')
  await phase(tv, 'race')
  assert.match(await tv.locator('.place').first().innerText(), /Staff ghost/i)
  // The computer drives on until the first split shows.
  await tv.evaluate(async () => {
    window.familyKart.drive(true)
    while (!document.querySelector('.trial-split:not([hidden])')) {
      window.familyKart.finish(0.4)
      await new Promise(requestAnimationFrame)
    }
  })
  await shoot(tv, 'trial-split')
  assert(await tv.evaluate(() => !!window.familyKart.race().gpGhost))
  assert.equal(await finish(tv), true)
  await tv.locator('.trial-card').waitFor()
  await wait(1300)
  await shoot(tv, 'trial-result')
  await tv.keyboard.press('Enter')
  await phase(tv, 'race')
  await tv.keyboard.down('ArrowUp')
  await wait(3500)
  await shoot(tv, 'trial-own-ghost')
  assert.match(await tv.locator('.place').first().innerText(), /Your best/i)
  await tv.close()
  console.log('Time trial against two ghosts passed')
}

async function phones() {
  const tv = await open(640, 360)
  await tv.goto(url + '/host/?mode=cup&cup=coast&tv=director&fly=0')
  await ready(tv)
  await tv.locator('#stats').click()
  await tv.locator('#scale').selectOption({ label: '70%' })
  await tv.locator('#close').click()
  const code = await tv.locator('#code').innerText()
  const pad = await open(844, 390, true)
  await pad.goto(url + '/pad/?room=' + code)
  await pad.locator('#ready').waitFor()
  const views = []
  const press = (page, selector) =>
    page.evaluate((s) => document.querySelector(s)?.click(), selector)
  for (let n = 1; n <= 2; n++) {
    // A slow test machine drops the phone or pauses itself now and then. Do
    // what a player would do until the phone has drawn this course.
    for (let k = 0; ; k++) {
      assert(k < 90, 'the phone draws race ' + n)
      const now = await tv.evaluate(() => document.body.dataset.phase)
      if (now === 'race' && (await pad.locator('.live.racing').isVisible()))
        break
      if (now === 'lobby' || now === 'pause') {
        await press(pad, '#ready[aria-pressed=false]:not([hidden])')
        await wait(400)
        if (now === 'pause') await press(tv, '#options .primary:enabled')
        // Between two races, Ready on the phone is enough.
        else if (n === 1) await press(tv, '#start:enabled')
      } else await press(pad, '#camera[aria-pressed=false]:not([hidden])')
      await wait(1500)
    }
    views.push(await hash(tv))
    await wait(1200)
    await shoot(pad, 'phone-race-' + n)
    assert.equal(await finish(tv), true)
    await pad.locator('#cupCard:not([hidden])').waitFor()
    assert.match(
      await pad.locator('#resultTitle').innerText(),
      new RegExp(`Race ${n} of 3`, 'i'),
    )
    await wait(700)
    await shoot(pad, 'phone-standing-' + n)
    if (n === 2) break
    await tv.locator('#tour .tour-actions .primary').click()
    await tv.locator('.tour-crew .waiting').waitFor()
    await pad.locator('#status', { hasText: 'Next:' }).waitFor()
    await wait(1500)
    await shoot(pad, 'phone-next')
  }
  assert.notEqual(views[0], views[1])
  await pad.close()
  await tv.close()
  console.log('Phone through two courses of a cup passed')
}

try {
  for (const [name, run] of Object.entries({ cup, trial, phones }))
    if (!only || only === name) await run()
  assert.deepEqual(errors, [])
  console.log('Grand Prix modes rehearsal passed. Screenshots in ' + out)
} finally {
  box.done()
  await browser.close()
  server.kill()
}
