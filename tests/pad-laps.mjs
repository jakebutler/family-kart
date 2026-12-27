// The phone counts the laps of a whole race, with the race camera and without.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { knowsDriver } from './known-driver.mjs'

// A slow machine may take several times as long.
const PATIENCE = Number(process.env.E2E_PATIENCE ?? 1)
const port = Number(process.env.E2E_PORT ?? 3247)
assert(port > 1023 && port <= 65535)
const url = 'http://127.0.0.1:' + port
const executablePath =
  process.env.CHROMIUM_PATH ||
  [
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find(existsSync)

assert(existsSync('dist/server.mjs'), 'Run npm run build first')
const errors = []
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser

async function race(tvMode) {
  const context = await browser.newContext()
  context.setDefaultTimeout(30000 * PATIENCE)
  const tv = await context.newPage()
  await tv.setViewportSize({ width: 640, height: 360 })
  tv.on('pageerror', (error) => errors.push('tv ' + error.message))
  await tv.goto(url + '/host/?fly=0&difficulty=easy' + tvMode)
  await tv.locator('body[data-phase=lobby] #chooser:enabled').click()
  await tv.locator('#race').click()
  await tv.locator('#falls').click()
  await tv.click('#apply')
  const code = await tv.locator('#code').innerText()

  const phones = await browser.newContext({
    viewport: { width: 740, height: 360 },
    isMobile: true,
    hasTouch: true,
  })
  phones.setDefaultTimeout(30000 * PATIENCE)
  const phone = await phones.newPage()
  phone.on('pageerror', (error) => errors.push('pad ' + error.message))
  await knowsDriver(phone)
  await phone.goto(url + '/pad/?room=' + code)
  await phone.locator('#ready').tap({ force: true })
  await tv.locator('body[data-phase=race] #game').waitFor()
  if (tvMode) await phone.locator('#controller.live').waitFor()

  const lapOf = () =>
    tv.evaluate(() => window.familyKart.race().gp.karts[0].lap)
  for (const lap of [1, 2, 3]) {
    for (let i = 0; i < 40 && (await lapOf()) < lap; i++)
      await tv.evaluate(() => window.familyKart.finish(5))
    assert.equal(await lapOf(), lap)
    // Several camera pictures arrive meanwhile. None may bring back an old lap.
    await wait(1500 * PATIENCE)
    const progress = phone.locator('#progress')
    assert(await progress.isVisible())
    assert.equal(
      await progress.textContent(),
      'Lap ' + lap + '/3',
      tvMode ? 'with the race camera' : 'with the split screen',
    )
  }
  await tv.evaluate(() => window.familyKart.finish())
  await phone.locator('#outcome').waitFor()
  await phones.close()
  await context.close()
}

try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Check E2E_PORT')
    }),
    wait(10000, null, { ref: false }).then(() => {
      throw Error('Startup timed out')
    }),
  ])
  browser = await chromium.launch({
    executablePath,
    args: [
      '--enable-unsafe-swiftshader',
      '--disable-gpu-compositing',
      '--disable-renderer-backgrounding',
      '--disable-background-timer-throttling',
    ],
  })
  await race('')
  await race('&tv=director')
  assert.deepEqual(errors, [])
  console.log('The phone counted every lap, with the race camera and without.')
} catch (error) {
  console.error(errors)
  throw error
} finally {
  await browser?.close()
  server.kill()
}
