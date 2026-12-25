// Built-host rehearsal: a Grand Prix chooses its own quality, keeps to a tier
// that was asked for, and gets its picture back after the graphics context is
// lost. Run npm run build first.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'

const port = Number(process.env.E2E_PORT ?? 3251)
const url = 'http://127.0.0.1:' + port
const out = 'test-results/gp-pace'
const PATIENCE = Number(process.env.E2E_PATIENCE) || 1
await mkdir(out, { recursive: true })
assert(existsSync('dist/server.mjs'), 'Run npm run build first')
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const errors = []
let browser
try {
  await Promise.race([
    once(server.stdout, 'data'),
    wait(10000, null, { ref: false }).then(() => {
      throw Error('Startup timed out')
    }),
  ])
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync('/opt/pw-browsers/chromium')
        ? '/opt/pw-browsers/chromium'
        : undefined),
    args: ['--enable-unsafe-swiftshader', '--disable-gpu-compositing'],
  })

  async function open(query) {
    const context = await browser.newContext({
      viewport: { width: 640, height: 360 },
    })
    const tv = await context.newPage()
    tv.setDefaultTimeout(60000 * PATIENCE)
    tv.on('pageerror', (e) => errors.push(e.message))
    tv.on('console', (m) => {
      // What belonged to the lost picture is thrown away, which hurts nobody.
      if (/: delete\w*: object does not belong to this/.test(m.text())) return
      if (m.type() === 'error' || /GL_INVALID|WebGL: INVALID/.test(m.text()))
        errors.push(m.text())
    })
    await tv.goto(url + '/host/' + query)
    await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
    await tv.click('#single')
    await tv.click('#falls')
    await tv.click('#apply')
    await tv.locator('body[data-phase=race] #game').waitFor()
    return tv
  }
  /** What the test page says that the governor chose. */
  async function choice(tv) {
    await tv.evaluate(() => document.getElementById('stats').click())
    const text = await tv.locator('#scale option').first().textContent()
    assert.equal(await tv.locator('#scale').inputValue(), tv.fixed ?? '0')
    await tv.evaluate(() => document.querySelector('dialog[open]')?.close())
    return text
  }
  /** Spread of brightness over the picture: a black canvas has none. */
  async function spread(tv, name) {
    const shot = await tv.locator('#track').screenshot({
      path: `${out}/${name}.png`,
    })
    return tv.evaluate(
      async (bytes) => {
        const image = await createImageBitmap(new Blob([new Uint8Array(bytes)]))
        const c = new OffscreenCanvas(64, 36).getContext('2d')
        c.drawImage(image, 0, 0, 64, 36)
        const { data } = c.getImageData(0, 0, 64, 36)
        const sums = []
        // The middle, where nothing of the display lies over the picture.
        for (let y = 10; y < 26; y++)
          for (let x = 14; x < 50; x++) {
            const i = (y * 64 + x) * 4
            sums.push(data[i] + data[i + 1] + data[i + 2])
          }
        return Math.max(...sums) - Math.min(...sums)
      },
      [...shot],
    )
  }
  // Resume waits until there is something to see again.
  const resume = async (tv) => {
    await tv
      .getByRole('button', { name: 'Resume' })
      .click({ timeout: 30000 * PATIENCE })
    await tv.locator('body[data-phase=race] #game').waitFor()
    await wait(1500)
  }

  // Software drawing is as slow as it gets, so this must end in a light tier.
  const tv = await open('')
  await wait(2500)
  assert.match(await choice(tv), /Automatic · low/)
  // Its name ends in a number, which changes with the tiers.
  const kept = await tv.evaluate(() => {
    const key = Object.keys(localStorage).find((k) =>
      k.startsWith('family-kart:gp-pace'),
    )
    return key ? localStorage.getItem(key) : ''
  })
  assert.match(kept, /"1,high,/)
  await resume(tv)
  assert((await spread(tv, 'automatic')) > 150)

  // The driver restarts, and gives the context back.
  await tv.evaluate(() => {
    const gl = document.getElementById('track').getContext('webgl2')
    window.lossy = gl.getExtension('WEBGL_lose_context')
    window.lossy.loseContext()
  })
  await tv.locator('body[data-phase=pause]').waitFor({ state: 'attached' })
  await tv.evaluate(() => window.lossy.restoreContext())
  await wait(1500)
  await resume(tv)
  assert((await spread(tv, 'restored')) > 150, 'Black after a restored context')

  // This time it never comes back, and a new canvas takes over.
  await tv.evaluate(() => {
    const canvas = document.getElementById('track')
    window.oldTrack = canvas
    canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
  })
  await tv.locator('body[data-phase=pause]').waitFor({ state: 'attached' })
  await tv.waitForFunction(
    () => document.getElementById('track') !== window.oldTrack,
    null,
    { timeout: 60000 * PATIENCE },
  )
  await resume(tv)
  assert((await spread(tv, 'replaced')) > 150, 'Black on a new canvas')
  await tv.context().close()

  // A tier that was asked for stays, however slow it is.
  const fine = await open('?quality=medium&scale=0.7')
  fine.fixed = '0.7'
  assert.doesNotMatch(await choice(fine), /·/)
  await fine.context().close()

  assert.deepEqual(errors, [])
  console.log('The governor, the tiers and the rescue all work.')
} finally {
  await browser?.close()
  server.kill()
}
