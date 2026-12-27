// Built-host rehearsal of the race replay: from the results of one race with a
// phone, and from the table of a cup. The computer drives, and most of each race
// runs at once, so that only its last part is filmed. Run after npm run build.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { knowsDriver } from './known-driver.mjs'

// A slow machine may take several times as long.
const PATIENCE = Number(process.env.E2E_PATIENCE ?? 1)
const port = Number(process.env.E2E_PORT ?? 3251)
const only = process.env.E2E_ONLY
const url = 'http://127.0.0.1:' + port
const out = process.env.E2E_OUT ?? 'test-results/replay-live'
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
async function open(width, height, phone = false) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: phone,
    hasTouch: phone,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(60000 * PATIENCE)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  return page
}
const shoot = (page, name) => page.screenshot({ path: `${out}/${name}.png` })
const phase = (page, name) =>
  page.waitForFunction((n) => document.body.dataset.phase === n, name)
const film = (tv) => tv.locator('#instant-replay')
const place = (tv) =>
  tv.locator('.replay-seek').evaluate((e) => Number(e.value) / Number(e.max))

/** Films the last seconds of a race that the computer drives to its end. */
async function race(tv) {
  await phase(tv, 'race')
  await tv.evaluate(() => {
    const kart = window.familyKart
    kart.drive(true)
    const near = () => {
      const { gp, karts } = kart.race()
      return karts.some((k) => k.s > gp.lapLength * gp.laps * 0.94)
    }
    while (!near()) kart.finish(1)
    kart.drive(true)
  })
  await phase(tv, 'results')
}

async function single() {
  const tv = await open(960, 540)
  await tv.goto(url + '/host/?fly=0&course=falls&difficulty=normal')
  await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
  const phone = await open(740, 360, true)
  await knowsDriver(phone)
  await phone.goto(
    url + '/pad/?room=' + (await tv.locator('#code').innerText()),
  )
  await phone.locator('#ready').tap({ force: true })
  await tv.locator('#start:enabled').click()
  await race(tv)
  const watch = tv.locator('#options button', { hasText: 'Watch replay' })
  await watch.waitFor()
  await wait(2500)
  await shoot(tv, 'results')

  await watch.click()
  await film(tv).waitFor()
  await tv.locator('.replay-label strong', { hasText: /\w/ }).waitFor()
  await wait(1500)
  assert(await tv.locator('#shade').isHidden(), 'the table is out of the way')
  const early = await place(tv)
  await shoot(tv, 'replay')
  await tv.locator('.replay-speed').click()
  assert.match(await tv.locator('.replay-speed').innerText(), /2×/)
  await tv.waitForFunction((p) => {
    const e = document.querySelector('.replay-seek')
    return e.value / e.max > p
  }, early)
  await phone.getByText('End replay').first().waitFor()
  await shoot(phone, 'phone')
  // Back to the start, and out again.
  await tv.locator('.replay-seek').evaluate((e) => {
    e.value = '0'
    e.dispatchEvent(new Event('input'))
  })
  await wait(300)
  assert((await place(tv)) < 0.5)
  await tv.locator('.replay-return').click()
  await film(tv).waitFor({ state: 'detached' })
  assert(await watch.isVisible(), 'the results are back')

  await watch.click()
  await tv.keyboard.press('Escape')
  await film(tv).waitFor({ state: 'detached' })
  assert(await watch.isVisible())

  // A phone ends the replay first, and only then goes on.
  await watch.click()
  await phone.getByText('End replay').first().waitFor()
  await phone.locator('#onward').tap()
  await film(tv).waitFor({ state: 'detached' })
  assert(await watch.isVisible())
  assert.equal(await tv.evaluate(() => document.body.dataset.phase), 'results')

  // Left alone it runs to its end.
  await watch.click()
  await tv.locator('.replay-speed').click()
  await tv.locator('.replay-speed').click()
  await tv.waitForFunction(() => {
    const e = document.querySelector('.replay-seek')
    return !e || e.value / e.max > 0.88
  })
  await shoot(tv, 'ending')
  await film(tv).waitFor({ state: 'detached' })
  assert(await watch.isVisible())
  await shoot(tv, 'back')
  await phone.context().close()
  await tv.context().close()
  console.log('Replay from the results, with a phone, passed')
}

async function cup() {
  const tv = await open(960, 540)
  await tv.goto(url + '/host/?mode=cup&fly=0')
  await tv.locator('body[data-phase=lobby] #start:enabled').waitFor()
  await tv.click('#start')
  await race(tv)
  const watch = tv.locator('#tour button', { hasText: 'Watch replay' })
  await watch.waitFor()
  await watch.click()
  await film(tv).waitFor()
  await wait(1500)
  assert(await tv.locator('#tour').isHidden(), 'the table is out of the way')
  await shoot(tv, 'cup-replay')
  await tv.locator('.replay-return').click()
  await film(tv).waitFor({ state: 'detached' })
  await watch.waitFor()
  await shoot(tv, 'cup-table')
  await tv.locator('#tour .tour-actions .primary').click()
  await tv.locator('#tour[data-view=next]').waitFor()
  await tv.context().close()
  console.log('Replay from the table of a cup passed')
}

try {
  for (const [name, run] of Object.entries({ single, cup }))
    if (!only || only === name) await run()
  assert.deepEqual(errors, [])
  console.log('Replay rehearsal passed. Screenshots in ' + out)
} finally {
  await browser.close()
  server.kill()
}
