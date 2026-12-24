// Run after npm run build. A phone that joins for the first time must get its
// driver picker, whatever goes wrong with the 3D or with the TV.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { takeTurn } from '../tools/turn.mjs'

const port = Number(process.env.E2E_PORT ?? 3236)
const base = 'http://127.0.0.1:' + port
const out = 'test-results/picker'
await mkdir(out, { recursive: true })
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
await once(server.stdout, 'data')
await takeTurn()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const errors = []

try {
  const tv = await browser.newPage({ viewport: { width: 640, height: 360 } })
  tv.setDefaultTimeout(90000)
  await tv.goto(base + '/host/?fly=0')
  await tv.locator('#garage:enabled').waitFor()
  await tv.locator('#code', { hasText: /^\s*[A-Z]{4}\s*$/ }).waitFor()
  const code = (await tv.locator('#code').textContent()).trim()

  /** A phone that nobody has played on. */
  async function phone(spoil, more = '') {
    const context = await browser.newContext({
      viewport: { width: 667, height: 375 },
      hasTouch: true,
      isMobile: true,
    })
    const page = await context.newPage()
    page.setDefaultTimeout(30000 * Number(process.env.E2E_PATIENCE ?? 1))
    page.on('pageerror', (e) => errors.push(e.message))
    await spoil?.(page)
    await page.goto(base + '/pad/?' + (more || 'room=' + code))
    return page
  }
  /** Ten names and ten faces, and a big one on the stand. */
  async function complete(page) {
    await page.locator('#driverPicker .picker-faces').waitFor()
    assert.equal(await page.locator('.picker-faces b').count(), 10)
    assert.equal(await page.locator('.picker-faces svg.portrait').count(), 10)
  }

  // The TV builds a course and hears nothing for a long while.
  const patient = await phone(undefined, 'waits')
  // A phone gives up after a minute.
  const long = Math.min(40, 20 * Number(process.env.E2E_PATIENCE ?? 1))
  const nap = tv.evaluate((seconds) => {
    const until = performance.now() + seconds * 1000
    while (performance.now() < until);
  }, long)
  await patient.fill('#room', code)
  await patient.press('#room', 'Enter')
  await patient.locator('#join', { hasText: 'Waiting for the TV' }).waitFor()
  await nap
  await complete(patient)
  console.log(`The picker opened after the TV had been busy for ${long} s`)
  await patient.close()

  // No 3D at all.
  const flat = await phone((page) =>
    page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind.startsWith('webgl') ? null : get.call(this, kind, ...rest)
      }
    }),
  )
  await complete(flat)
  await flat.locator('.stand-flat svg.portrait').waitFor()
  await flat.tap('[data-driver="6"]')
  await flat.locator('.stand-flat svg[data-look="60"]').waitFor()
  await flat.screenshot({ path: out + '/no-3d.png' })
  await flat.tap('.picker-done')
  await flat.locator('#ready').waitFor()
  console.log('The picker works without 3D')
  await flat.close()

  // The code for the photos never comes.
  const slow = await phone(
    (page) => page.route(/\/assets\/studio-.*\.js/, () => {}),
    'quality=low&room=' + code,
  )
  await complete(slow)
  await slow.tap('[data-driver="7"]')
  await slow
    .locator('.picker-faces [data-driver="7"][aria-pressed=true]')
    .waitFor()
  await slow.screenshot({ path: out + '/no-photos.png' })
  console.log('The picker works before the photos come')
  await slow.close()

  // And on a good day, the kart turns on its stand.
  // Here the processor draws it. A phone like that would not get any.
  const good = await phone(undefined, 'quality=low&room=' + code)
  await complete(good)
  await good.locator('.stand-flat').waitFor({ state: 'hidden' })
  await good.locator('.picker-faces svg.portrait image').first().waitFor()
  await good.screenshot({ path: out + '/with-3d.png' })
  assert.deepEqual(errors, [])
  console.log('The photos and the turning kart follow')
} catch (e) {
  const pages = browser.contexts().flatMap((c) => c.pages())
  for (const [i, page] of pages.entries())
    await page.screenshot({ path: `${out}/failed-${i}.png` }).catch(() => {})
  throw e
} finally {
  await browser.close()
  server.kill()
}
