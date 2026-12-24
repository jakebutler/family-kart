// Walks through the game like a family, and takes a picture of every screen
// from the title to the end of a cup. Run npm run build first.
//
//   node tools/show-shoot.mjs --out DIR lobby join setup garage race cup battle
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
const port = Number(option('port', String(3300 + (process.pid % 600))))
const dist = option('dist', 'dist')
const place = option('course', 'falls')
const flat = option('flat', '') === '1'
const walks = args.length
  ? args
  : ['lobby', 'join', 'setup', 'garage', 'race', 'cup', 'battle']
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

/** The look round before a race, a picture for every stretch. */
async function flight(page, name) {
  const word = page.locator('#flyover.on .word')
  await word.waitFor({ state: 'attached' })
  let last = ' '
  for (let n = 1; ; n++) {
    await page.waitForFunction(
      (was) => {
        const el = document.querySelector('#flyover .word')
        return !el || el.textContent !== was
      },
      last,
      { polling: 50 },
    )
    if (!(await page.locator('#flyover').count())) return
    last = await word.textContent()
    await wait(700)
    if (!(await page.locator('#flyover').count())) return
    await shot(page, `${name}-flight-${n}`)
    if (!last) return
  }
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

const walk = {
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
        i ? looks[i] : undefined,
      )
      pads.push(p)
      await wait(3500)
      await shot(p, `join-phone-${i}`)
      if (!i) await p.locator('.picker-done').tap()
      await wait(700)
      if (i === 1) await shot(page, 'join-2')
    }
    await shot(page, 'join-4')
    await shot(pads[0], 'join-phone-ready')
    for (const p of pads) {
      const picker = p.locator('.picker-done')
      if (await picker.isVisible()) await picker.tap()
      if ((await p.locator('#ready').getAttribute('aria-pressed')) !== 'true')
        await p.locator('#ready').tap({ force: true })
    }
    await wait(1500)
    await shot(page, 'join-all-ready')
    await phase(page, 'countdown')
    await wait(400)
    await shot(page, 'four-countdown')
    await phase(page, 'race')
    await shot(page, 'four-go')
    await finish(page, 14)
    await wait(1500)
    await shot(page, 'four-race')
    await shot(pads[0], 'four-phone-race')
    await shot(pads[2], 'four-phone-race-tall')
    await finish(page, 60)
    await wait(1500)
    await shot(page, 'four-race-later')
    await finish(page)
    await recap(page, 'four')
    await wait(9000)
    await shot(page, 'four-results')
    await shot(pads[0], 'four-phone-results')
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
    await finish(page)
    await recap(page, 'race')
    // The drivers come to the steps one by one, beside the table.
    await wait(7000)
    await shot(page, 'race-results-1')
    await wait(9000)
    await shot(page, 'race-results-2')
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
    await page.close()
  },
  async battle() {
    const page = await tv('mode=battle&arena=park')
    await page.click('#start')
    await phase(page, 'race')
    await finish(page, 10)
    await wait(1200)
    await shot(page, 'battle-10')
    await finish(page)
    await wait(2500)
    await shot(page, 'battle-results')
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
