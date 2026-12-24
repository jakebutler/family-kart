// Walks through the game like a family, and takes a picture of every screen
// from the title to the end of a cup. Run npm run build first.
//
//   node tools/show-shoot.mjs --out DIR lobby join setup garage race cup battle
//     flights trial
//
//   --size 1920x1080   --quality low|medium|high   --query 'holiday=0&…'
//   --phones 4         --scale 1 (canvas pixels for each CSS pixel)
//   --course falls     where the race goes
//   --flat 1           no 3D at all: only words and boxes, and no queue
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { takeTurn } from './turn.mjs'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const out = option('out', 'shots')
const [width, height] = option('size', '1920x1080').split('x').map(Number)
const quality = option('quality', 'low')
const scale = option('scale', '1')
const more = option('query', '')
const many = Number(option('phones', '4'))
const team = ['none', 'one', 'two', 'three', 'four'][many]
const port = Number(option('port', String(3300 + (process.pid % 600))))
const dist = option('dist', 'dist')
const place = option('course', 'falls')
const flat = option('flat', '') === '1'
const courses = option(
  'courses',
  'lindsay,francisco,longbeach,segundo,rosemary',
).split(',')
const walks = args.length
  ? args
  : [
      'lobby',
      'join',
      'setup',
      'garage',
      'race',
      'cup',
      'battle',
      'flights',
      'trial',
    ]
mkdirSync(out, { recursive: true })
if (!flat) await takeTurn()
if (!existsSync(`${dist}/server.mjs`)) throw Error('Run npm run build first')

const server = spawn(process.execPath, [`${dist}/server.mjs`], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
await once(server.stdout, 'data')
const chrome = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
  args: [
    '--no-sandbox',
    flat ? '--disable-3d-apis' : '--enable-unsafe-swiftshader',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
  ],
})
const url = `http://127.0.0.1:${port}`
const began = Date.now()
const said = (...words) =>
  console.log(`${((Date.now() - began) / 1000).toFixed(0)}s`, ...words)

async function open(w, h, phone = false) {
  const context = await browser.newContext({
    viewport: { width: w, height: h },
    isMobile: phone,
    hasTouch: phone,
    deviceScaleFactor: phone ? 2 : 1,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(600000)
  // The relay hangs up on a page that does not answer for five seconds.
  await page.addInitScript(() => {
    window.stalls = []
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        if (e.duration > 1000) window.stalls.push(Math.round(e.duration))
    }).observe({ type: 'longtask', buffered: true })
  })
  page.on('pageerror', (e) => said('PAGE ERROR', e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') said('CONSOLE', m.text().slice(0, 300))
  })
  return page
}
const shot = async (page, name) => {
  await page.screenshot({ path: `${out}/${name}.png`, timeout: 240000 })
  said(name)
}
const phase = (page, name) =>
  page.waitForFunction((n) => document.body.dataset.phase === n, name)
const ready = (page) =>
  page.waitForFunction(() => window.familyKart?.idle?.() ?? !!window.familyKart)
const finish = (page, s) =>
  page.evaluate((s) => window.familyKart.finish(s), s ?? undefined)
const host = (query = '') =>
  `${url}/host/?quality=${quality}&scale=${scale}${more ? '&' + more : ''}${query ? '&' + query : ''}`
async function tv(query) {
  const page = await open(width, height)
  await page.goto(host(query))
  await ready(page)
  return page
}
async function pad(code, w = 844, h = 390, look) {
  const page = await open(w, h, true)
  if (look !== undefined)
    await page.addInitScript(
      (l) => localStorage.setItem('kart:look', String(l)),
      look,
    )
  await page.goto(`${url}/pad/?room=${code}&quality=low`)
  return page
}

/** The look round before a race, held still for a picture of every stretch. */
async function flight(
  page,
  name,
  at = [0.5, 1.4, 2.4, 3.3, 4.3, 5.2, 6.2, 7.6],
  skip = false,
) {
  await page.locator('#flyover.on').waitFor()
  // Three stretches of 1.9 seconds, and then the drivers on the grid.
  for (const [n, t] of at.entries()) {
    await page.evaluate((t) => window.familyKart.hold(t), t)
    await drawn(page)
    await shot(page, `${name}-flight-${n}`)
  }
  // In the middle of a trick, as a child would.
  if (skip) return page.keyboard.press('ArrowUp')
  await page.evaluate(() => window.familyKart.hold(null))
}
/** A few pictures later, however slow this computer is. */
const drawn = (page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
  })

/** Whether the table fits on the screen. */
async function fits(page, name) {
  const over = await page.evaluate(() => {
    const p = document.querySelector('dialog[open], #shade .panel')
    return p ? p.scrollHeight - p.clientHeight : 0
  })
  said(name, over > 1 ? `PANEL IS ${over}px TOO TALL` : 'panel fits')
}
/** The drivers come to the steps, once their room shows its first picture. */
async function party(page, steps = false) {
  await page
    .waitForFunction(
      () => document.querySelector('body.party #room.lit'),
      null,
      { timeout: 300000 },
    )
    .catch(() => said('NO PARTY'))
  const seen = await page.evaluate(
    () => getComputedStyle(document.querySelector('#room')).visibility,
  )
  if (seen !== 'visible') said('THE ROOM IS HIDDEN')
  // The winner comes last, and a computer without a graphics chip is slow.
  for (let i = 0; i < 8; i++) {
    await wait(2000)
    if (steps) await shot(page, 'party-' + i)
  }
}

/**
 * The last seconds of a race as a family sees them, at the speed of a clock.
 * What was driven ahead of time leaves no best moment behind.
 */
async function home(page, name) {
  const at = () =>
    page.evaluate(() => {
      const { karts, gp } = window.familyKart.race()
      return {
        lap: Math.max(...gp.karts.map((k) => k.lap)),
        laps: gp.laps,
        done: karts.some(
          (k) =>
            k.finish !== null &&
            !window.familyKart.race().cpu?.includes(k.seat),
        ),
      }
    })
  for (let i = 0; i < 200; i++) {
    const { lap, laps } = await at()
    if (lap >= laps) break
    await finish(page, 2)
  }
  await finish(page, 38)
  await page.evaluate(() => window.familyKart.drive(true))
  for (let i = 0; i < 400 && !(await at()).done; i++) await wait(250)
  await wait(500)
  await shot(page, name + '-finish')
  await wait(2500)
  await shot(page, name + '-following')
  await page.evaluate(() => window.familyKart.drive(false))
}

/** The computer drives, and `hit` takes the last balloon of somebody. */
async function armed(page) {
  await page.evaluate(() => {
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
}

/** The best moment once more, in slow motion. */
async function recap(page, name) {
  const on = page.locator('body.recap')
  await on.waitFor({ state: 'attached', timeout: 40000 }).catch(() => {})
  if (!(await on.count())) return said('no highlight in', name)
  await wait(1800)
  await shot(page, `${name}-highlight`)
  await on.waitFor({ state: 'detached' })
}

/** How long the page did nothing else but count, in milliseconds. */
async function stalls(page, name) {
  const all = await page.evaluate(() => window.stalls.sort((a, b) => b - a))
  said(name, 'was busy for (ms)', all.slice(0, 5).join(' ') || 'under 1000')
}

const walk = {
  /** Do the longest words fit, also in the smallest pane? */
  async words() {
    const page = await tv('mode=battle&arena=park')
    await page.click('#start')
    await phase(page, 'race')
    for (const [w, h] of [
      [1920, 1080],
      [1280, 720],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width: w, height: h })
      for (const text of [
        'Captain Gil GOT THE BALLOON',
        'Clementine GOT THE BALLOON',
        'A SPARE BALLOON! GET IT!',
        'LIGHTS OUT! KEEP MOVING',
        'Captain Gil IS OUT!',
        'Clementine WINS!',
        'Final lap!',
      ]) {
        await page.evaluate((t) => familyKart.say(t, 60000), text)
        await page.waitForFunction(
          (t) => document.querySelector('#gpBanner')?.dataset.mark === t,
          text + w,
        )
        const wide = await page.evaluate(
          () => document.querySelector('#gpBanner').offsetWidth / innerWidth,
        )
        said(`${w}x${h}`, Math.round(wide * 100) + ' %', text)
        if (w === 1920 && text.startsWith('Clementine GOT'))
          await shot(page, 'words')
      }
    }
    await page.setViewportSize({ width: 1920, height: 1080 })
    const lines = await page.evaluate(() => {
      const views = document.querySelector('#views')
      const pane = views.querySelector('.pane')
      views.className = 'players4'
      for (let i = 0; i < 3; i++) views.append(pane.cloneNode(true))
      const last = views.lastElementChild
      return [
        "Captain Gil's balloon held! Try again!",
        'Clementine popped you! Last balloon!',
        'You stole a balloon from Captain Gil!',
        'Phew! Your last balloon held!',
        'Clementine popped you! Last balloon!',
      ].map((text) => {
        const note = last.querySelector('.gp-alerts .gp-note')
        note.className = 'gp-note bad'
        note.hidden = false
        note.lastElementChild.textContent = text
        // Not its rectangle: that one grows while the note pops up.
        const wide = note.offsetWidth / last.clientWidth
        const rows = Math.round(note.offsetHeight / 30)
        return [Math.round(wide * 100) + ' % of a pane,', rows + ' high', text]
      })
    })
    for (const line of lines) said(...line)
    await shot(page, 'words-four')
    await page.close()
  },
  async lobby() {
    const page = await open(width, height)
    await page.goto(host())
    await page.locator('#code').waitFor()
    await wait(700)
    await shot(page, 'lobby-0-loading')
    await ready(page)
    await page.locator('#room.lit').waitFor({ state: 'attached' })
    await wait(2500)
    await shot(page, 'lobby-1-empty')
    await page.close()
  },
  /** A battle with phones: an item in hand, and out before the others. */
  async friends() {
    const page = await tv('mode=battle&arena=park')
    const code = await page.locator('#code').innerText()
    const pads = []
    for (let i = 0; i < many; i++) {
      const p = await pad(code, i % 2 ? 390 : 844, i % 2 ? 844 : 390, i * 10)
      pads.push(p)
      await p.locator('#ready').waitFor({ state: 'visible' })
      await wait(1500)
    }
    for (const p of pads)
      if ((await p.locator('#ready').getAttribute('aria-pressed')) !== 'true')
        await p.locator('#ready').tap({ force: true })
    await phase(page, 'race')
    await finish(page, 6)
    await page.evaluate(() => {
      const { karts } = familyKart.race().gp
      for (const k of karts)
        Object.assign(k, { item: 'mushroom', rouletteTicks: 0 })
    })
    await wait(900)
    await shot(pads[0], team + '-phone-item')
    await shot(pads[1], team + '-phone-item-tall')
    await shot(page, team + '-battle')
    await armed(page)
    await page.evaluate(() => hit(0, 1))
    await wait(6000)
    await shot(pads[0], team + '-phone-out')
    await shot(page, team + '-battle-following')
    for (const i of [2, 3]) await page.evaluate((i) => hit(i, 1), i)
    await phase(page, 'results')
    await party(page)
    await shot(page, team + '-battle-results')
    await fits(page, team + '-battle-results')
    await shot(pads[0], team + '-phone-battle-results')
    for (const p of pads) await p.close()
    await page.close()
  },
  async join() {
    const page = await tv()
    const code = await page.locator('#code').innerText()
    const looks = [0, 40, 91, 62]
    const pads = []
    for (let i = 0; i < many; i++) {
      // The first one is new here and gets the picker.
      const p = await pad(
        code,
        i === 2 ? 390 : 844,
        i === 2 ? 844 : 390,
        i % 2 ? looks[i] : undefined,
      )
      pads.push(p)
      await wait(3500)
      await shot(p, `join-phone-${i}`)
      if (i % 2 === 0) await p.locator('.picker-done').tap()
      await wait(700)
      if (i === 2) await shot(p, 'join-phone-tall-waiting')
      if (i === 1) await shot(page, 'join-2')
    }
    await shot(page, 'join-4')
    await shot(pads[0], 'join-phone-ready')
    for (const p of pads) {
      // While the picker is open, a tap on Ready would choose a driver.
      const picker = p.locator('.picker-done')
      if (await picker.isVisible())
        await picker.tap({ timeout: 9000 }).catch(() => {})
      await picker.waitFor({ state: 'hidden' })
      if ((await p.locator('#ready').getAttribute('aria-pressed')) !== 'true')
        await p.locator('#ready').tap({ force: true })
    }
    await wait(1500)
    await shot(page, 'join-all-ready')
    await phase(page, 'countdown')
    await wait(400)
    await shot(page, `${team}-countdown`)
    await phase(page, 'race')
    await shot(page, `${team}-go`)
    await finish(page, 14)
    await wait(1500)
    await shot(page, `${team}-race`)
    await shot(pads[0], `${team}-phone-race`)
    if (pads[2]) await shot(pads[2], `${team}-phone-race-tall`)
    await finish(page, 60)
    await wait(1500)
    await shot(page, `${team}-race-later`)
    await home(page, team)
    await recap(page, team)
    await party(page)
    await shot(page, `${team}-results`)
    await fits(page, `${team}-results`)
    await shot(pads[0], `${team}-phone-results`)
    if (pads[2]) await shot(pads[2], `${team}-phone-results-tall`)
    for (const p of pads) await p.close()
    await page.close()
  },
  async setup() {
    const page = await tv()
    await page.click('#chooser')
    await wait(900)
    for (const mode of ['race', 'solo', 'cup', 'battle', 'trial']) {
      await page.click('#' + mode)
      await wait(500)
      await shot(page, 'setup-' + mode)
    }
    await page.close()
  },
  async garage() {
    const page = await tv()
    await page.click('#garage')
    await wait(6000)
    await shot(page, 'garage')
    await fits(page, 'garage')
    await page.close()
  },
  async race() {
    const page = await tv('mode=solo&course=' + place)
    await page.click('#start')
    await page.locator('#paper .note').waitFor()
    await wait(900)
    await shot(page, 'race-note')
    await flight(page, 'race')
    await phase(page, 'countdown')
    for (const ms of [200, 1500, 1500]) {
      await wait(ms)
      await shot(page, 'race-countdown-' + ms)
    }
    await phase(page, 'race')
    await finish(page, 12)
    await wait(1200)
    await shot(page, 'race-12')
    await finish(page, 45)
    await wait(1200)
    await shot(page, 'race-57')
    await page.click('#pause')
    await wait(900)
    await shot(page, 'race-pause')
    await fits(page, 'race-pause')
    await page.locator('#options .btn').first().click()
    await phase(page, 'race')
    await home(page, 'race')
    await recap(page, 'race')
    await party(page)
    await shot(page, 'race-results')
    await fits(page, 'race-results')
    await stalls(page, 'race')
    await page.close()
  },
  async cup() {
    const page = await tv('mode=cup&cup=country&fly=0')
    await page.click('#start')
    for (let n = 1; n <= 3; n++) {
      await phase(page, 'race')
      await wait(600)
      await finish(page)
      await page.locator('#tour[data-view=table]').waitFor()
      await wait(1500)
      await shot(page, `cup-${n}-points`)
      await page.locator('#tour .tour-actions .primary').waitFor()
      await wait(900)
      await shot(page, `cup-${n}-table`)
      await page.keyboard.press('Enter')
      if (n === 3) break
      await page.locator('#tour[data-view=next]').waitFor()
      await wait(900)
      await shot(page, `cup-${n}-next`)
      await page.locator('#tourGo:enabled').waitFor()
      await page.keyboard.press('Enter')
    }
    await page.locator('#tour[data-view=podium]').waitFor()
    await wait(2500)
    await shot(page, 'cup-podium-1')
    await page.locator('#tour .tour-actions .primary').waitFor()
    await wait(1500)
    await shot(page, 'cup-podium-2')
    // Slow computers play the ceremony slowly. Last comes everybody at once.
    await wait(25000)
    await shot(page, 'cup-podium-3')
    await page.close()
  },
  async battle() {
    const page = await tv('mode=battle&arena=park')
    await page.click('#start')
    await phase(page, 'race')
    await finish(page, 10)
    await wait(1200)
    await shot(page, 'battle-10')
    // The computer drives, and one after the other loses the last balloon.
    await armed(page)
    await page.evaluate(() => hit(0, 1))
    // It is gone again before a slow computer has taken a picture.
    await page.evaluate(() =>
      familyKart.say('Blaze IS OUT!', 60000, { low: true }),
    )
    await wait(500)
    await shot(page, 'battle-out')
    await page.evaluate(() => familyKart.say('', 0))
    await wait(5000)
    await shot(page, 'battle-following')
    await page.evaluate(() => hit(2, 1))
    await page.evaluate(() => hit(3, 1))
    await page.waitForFunction(() => familyKart.race().gp.flow === 'finish')
    await wait(600)
    await shot(page, 'battle-winner')
    await wait(1600)
    await shot(page, 'battle-winner-2')
    await phase(page, 'results')
    await party(page, true)
    await shot(page, 'battle-results')
    await fits(page, 'battle-results')
    await page.close()
  },
  /** The look round every other course, and the 3 right after it. */
  async flights() {
    for (const key of courses) {
      const page = await tv('mode=solo&course=' + key)
      await page.click('#start')
      await flight(page, key, [0.95, 2.85, 4.75], true)
      await phase(page, 'countdown')
      await wait(900)
      await shot(page, key + '-countdown')
      await stalls(page, key)
      await page.close()
    }
  },
  async trial() {
    const page = await tv('mode=trial&fly=0&course=' + place)
    await page.click('#start')
    await phase(page, 'race')
    await finish(page, 20)
    await wait(1200)
    await shot(page, 'trial-20')
    await finish(page)
    await phase(page, 'results')
    await wait(5000)
    await shot(page, 'trial-results')
    await fits(page, 'trial-results')
    await page.close()
  },
}
let bad = 0
try {
  for (const name of walks) {
    if (!walk[name]) throw Error('No walk called ' + name)
    try {
      await walk[name]()
    } catch (e) {
      bad++
      said('STUCK in', name, e.message.split('\n')[0])
      for (const c of browser.contexts())
        for (const p of c.pages())
          await shot(p, `stuck-${name}`).catch(() => {})
      for (const c of browser.contexts()) await c.close()
    }
  }
} finally {
  await browser.close()
  server.kill()
}
process.exit(bad ? 1 : 0)
