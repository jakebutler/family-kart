// Somebody presses start before the room under the tree is built. The race
// does not wait for it, and the party after the race still has its room.
//
//   node tests/room-live.mjs [webkit]
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync } from 'node:fs'
import { chromium, webkit } from 'playwright'
import { takeTurn } from '../tools/turn.mjs'

const port = Number(process.env.E2E_PORT ?? 3268)
const out = 'test-results/room'
assert(existsSync('dist/server.mjs'), 'Run npm run build first')
mkdirSync(out, { recursive: true })
await takeTurn()
const executablePath =
  process.env.CHROMIUM_PATH ||
  [
    '/opt/pw-browsers/chromium',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find(existsSync)
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  await once(server.stdout, 'data')
  browser = process.argv.includes('webkit')
    ? await webkit.launch()
    : await chromium.launch({
        executablePath,
        args: ['--enable-unsafe-swiftshader', '--disable-gpu-compositing'],
      })
  const tv = await browser.newPage({ viewport: { width: 640, height: 360 } })
  tv.setDefaultTimeout(60000 * Number(process.env.E2E_PATIENCE ?? 1))
  const errors = []
  tv.on('pageerror', (e) => errors.push(e.message))
  const from = Date.now()
  const say = (what) =>
    console.log(((Date.now() - from) / 1000).toFixed(1).padStart(6), what)
  // With a quality in the address the room is built without a graphics chip.
  await tv.goto(`http://127.0.0.1:${port}/host/?fly=0&course=falls&quality=low`)
  await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
  await tv.click('#demo')
  const lit = () =>
    tv.evaluate(() => document.getElementById('room').matches('.lit'))
  say('start pressed, room built: ' + (await lit()))
  let party = false
  for (let race = 1; race <= 2 && !party; race++) {
    await tv
      .locator('body:is([data-phase=countdown], [data-phase=race])')
      .waitFor({ state: 'attached' })
    say(`race ${race}`)
    await tv.locator('body[data-phase=race]').waitFor({ state: 'attached' })
    assert.equal(await tv.evaluate(() => familyKart.finish()), true)
    await tv.locator('body[data-phase=results]').waitFor({ state: 'attached' })
    say('results')
    party = await tv
      .locator('body.party #room.lit')
      .waitFor({ state: 'attached' })
      .then(
        () => true,
        () => false,
      )
    say(party ? 'party in the room' : 'no party yet')
    await tv.waitForTimeout(3000)
    await tv.screenshot({ path: `${out}/results-${race}.png` })
    if (!party) await tv.click('#options .primary')
  }
  assert(party, 'the drivers meet in the room after the second race at last')
  await tv.click('#options button:has-text("race again"), #options .ghost')
  await tv
    .locator('body:is([data-phase=countdown], [data-phase=lobby])')
    .waitFor({ state: 'attached' })
  await tv.waitForTimeout(5000)
  await tv.screenshot({ path: `${out}/again.png` })
  say('and on it goes')
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server.kill()
}
