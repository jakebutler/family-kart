// The first seconds on Christmas morning: a laptop that nobody touches again,
// and two phones that have never seen the game. Run after npm run build.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { blackBox } from './black-box.mjs'

const port = Number(process.env.E2E_PORT ?? 3249)
const url = 'http://127.0.0.1:' + port
const out = 'test-results/first-live'
const executablePath =
  process.env.CHROMIUM_PATH ||
  [
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find(existsSync)
await mkdir(out, { recursive: true })
assert(existsSync('dist/server.mjs'), 'Run npm run build first')
const errors = []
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
  page.setDefaultTimeout(30000 * Number(process.env.E2E_PATIENCE ?? 1))
  pages.push(page)
  box.watch(page, (phone ? 'phone ' : 'tv ') + pages.length)
  page.on('pageerror', (e) => errors.push(e.message))
  return page
}
const pages = []
/** Once it has slid in, the paper hides all of the screen and what is there. */
async function covered(page) {
  const found = await page.evaluate(async () => {
    const paper = document.querySelector('#paper')
    const sheet = paper.querySelector('.sheet')
    await Promise.all(sheet.getAnimations().map((a) => a.finished))
    const place = (e) => {
      const { left, top, right, bottom } = e.getBoundingClientRect()
      return { left, top, right, bottom }
    }
    const [w, h] = [innerWidth, innerHeight]
    const bare = []
    for (const x of [2, w * 0.25, w * 0.5, w * 0.75, w - 3])
      for (const y of [2, h * 0.25, h * 0.5, h * 0.75, h - 3])
        if (!document.elementFromPoint(x, y)?.closest('#paper'))
          bare.push([Math.round(x), Math.round(y)])
    return { w, h, paper: place(paper), sheet: place(sheet), bare }
  })
  const { w, h, paper, sheet, bare } = found
  for (const r of [paper, sheet])
    assert(
      r.left <= 0.5 &&
        r.top <= 0.5 &&
        r.right >= w - 0.5 &&
        r.bottom >= h - 0.5,
      'the paper should cover the whole screen: ' + JSON.stringify(found),
    )
  assert.deepEqual(bare, [], 'nothing under the paper can be clicked')
  await page.screenshot({ path: out + '/covered.png' })
}
try {
  const tv = await open(960, 540)
  await tv.goto(url + '/host/?fly=0')
  await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
  const room = url + '/pad/?room=' + (await tv.locator('#code').innerText())
  const start = tv.locator('#start')
  const counting = tv.locator('#start:enabled', { hasText: 'Start now' })

  // One scan and one tap.
  const first = await open(390, 700, true)
  await first.goto(room)
  await first.locator('.picker-done').tap()
  await tv.locator('#seat0.ready').waitFor()
  await counting.waitFor()
  await tv.screenshot({ path: out + '/counting.png' })

  // Nobody is left behind: a phone that joins now stops the clock.
  const second = await open(740, 340, true)
  await second.goto(room)
  await second.locator('.picker-done').waitFor()
  await tv.locator('#start:disabled').waitFor({ state: 'attached' })
  assert.doesNotMatch(await start.innerText(), /Start now/)
  await second.locator('.picker-done').tap()
  await counting.waitFor()
  // Ready can be taken back as well.
  await second.locator('#ready[aria-pressed=true]').tap({ force: true })
  await tv.locator('#start:disabled').waitFor({ state: 'attached' })
  await second.locator('#ready[aria-pressed=false]').tap({ force: true })
  const tapped = Date.now()
  // The wrapping paper hides how long the course takes to build.
  await tv.locator('#paper.sliding').waitFor({ state: 'attached' })
  const waited = (Date.now() - tapped) / 1000
  await covered(tv)
  assert(waited < 16, 'the race starts by itself, not after ' + waited + ' s')
  await tv.locator('body[data-phase=race]').waitFor({ state: 'attached' })
  const built = (Date.now() - tapped) / 1000
  for (const phone of [first, second])
    await phone.locator('body[data-phase=race] #stick').waitFor()
  await first.screenshot({ path: out + '/phone.png' })
  console.log(
    `Two new phones, no press on the laptop. The TV began after ${waited} s, the race after ${built} s`,
  )
  await tv.close()

  // Nobody has a phone at hand: one key, and off you go.
  const alone = await open(960, 540)
  await alone.goto(url + '/host/?fly=0')
  await alone.locator('body[data-phase=lobby] #demo:enabled').waitFor()
  await alone.keyboard.press('Enter')
  await alone.locator('body[data-phase=race]').waitFor({ state: 'attached' })
  assert.deepEqual(errors, [])
  console.log('One key starts a race on the keyboard')
} catch (e) {
  for (const [i, page] of pages.entries())
    if (!page.isClosed())
      await page.screenshot({ path: `${out}/failed-${i}.png` }).catch(() => {})
  throw e
} finally {
  box.done()
  await browser.close()
  server.kill()
}
