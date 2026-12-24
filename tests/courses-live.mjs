// Starts a race on every course in the built game: a course that opens in the
// tools can still fail here, where each one is a download of its own.
// Run after npm run build. Name courses to try only those.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const all = [
  'falls',
  'lindsay',
  'francisco',
  'longbeach',
  'segundo',
  'rosemary',
]
const keys = process.argv.length > 2 ? process.argv.slice(2) : all
const port = Number(process.env.E2E_PORT ?? 3261)
const url = 'http://127.0.0.1:' + port
const out = 'test-results/courses-live'
const executablePath =
  process.env.CHROMIUM_PATH ||
  [
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find(existsSync)
await mkdir(out, { recursive: true })
assert(existsSync('dist/server.mjs'), 'Run npm run build first')
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
process.on('exit', () => server.kill())
await Promise.race([
  once(server.stdout, 'data'),
  once(server, 'exit').then(() => {
    throw Error('Check E2E_PORT')
  }),
])
const browser = await chromium.launch({
  executablePath,
  args: ['--enable-unsafe-swiftshader', '--mute-audio'],
})
try {
  for (const key of keys) {
    const errors = []
    const tv = await browser.newPage({ viewport: { width: 640, height: 360 } })
    tv.setDefaultTimeout(40_000 * Number(process.env.E2E_PATIENCE ?? 1))
    tv.on('pageerror', (error) => errors.push(error.message))
    tv.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await tv.goto(url + '/host/?fly=0')
    await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
    await tv.click('#single')
    await tv.click('#' + key)
    await tv.click('#apply')
    const asked = Date.now()
    await tv
      .locator('body[data-phase=race] #game')
      .waitFor()
      .catch(async (error) => {
        await tv.screenshot({ path: `${out}/${key}-failed.png` })
        throw error
      })
    const took = Math.round((Date.now() - asked) / 1000)
    await tv.waitForTimeout(1500)
    await tv.screenshot({ path: `${out}/${key}.png` })
    assert.deepEqual(errors, [], key)
    await tv.close()
    console.log(`${key} opens and starts, ${took} s after it was chosen`)
  }
} finally {
  await browser.close()
}
process.exit()
