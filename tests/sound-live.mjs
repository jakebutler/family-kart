// Listens to the built game: is there sound soon after the first tap, in every
// phase, and silence when there should be? Nothing may reach full scale.
//
//   node tests/sound-live.mjs [falls|fort|...] [webkit]
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium, webkit } from 'playwright'
import { takeTurn } from '../tools/turn.mjs'

const [place = 'falls', engine] = process.argv.slice(2)
const battle = ['park', 'fort', 'mantel'].includes(place)
const port = Number(process.env.E2E_PORT ?? 3263)
const url = 'http://127.0.0.1:' + port
assert(existsSync('dist/server.mjs'), 'Run npm run build first')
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
  browser =
    engine === 'webkit'
      ? await webkit.launch()
      : await chromium.launch({
          executablePath,
          args: ['--enable-unsafe-swiftshader', '--disable-gpu-compositing'],
        })
  const tv = await browser.newPage({ viewport: { width: 640, height: 360 } })
  tv.setDefaultTimeout(60000)
  const errors = []
  tv.on('pageerror', (error) => errors.push(error.message))
  // A meter between the desk and the loudspeaker.
  await tv.addInitScript(() => {
    const connect = AudioNode.prototype.connect
    const meter = { peak: 0, sum: 0, n: 0, slow: 0, started: 0 }
    window.meter = meter
    let probe
    AudioNode.prototype.connect = function (to, ...rest) {
      if (to instanceof AudioDestinationNode && !probe) {
        probe = this.context.createAnalyser()
        probe.fftSize = 8192
        connect.call(this, probe)
        const data = new Float32Array(8192)
        setInterval(() => {
          probe.getFloatTimeDomainData(data)
          for (const v of data) {
            meter.peak = Math.max(meter.peak, Math.abs(v))
            meter.sum += v * v
          }
          meter.n += data.length
          if (!meter.started && meter.peak > 0.02)
            meter.started = performance.now()
        }, 150)
      }
      return connect.call(this, to, ...rest)
    }
    window.addEventListener('pointerdown', () => {
      meter.tapped ??= performance.now()
    })
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          meter.slow = Math.max(meter.slow, e.duration)
      }).observe({ type: 'longtask' })
    } catch {}
  })
  const heard = async (name, seconds) => {
    await tv.evaluate(() => Object.assign(meter, { peak: 0, sum: 0, n: 0 }))
    await wait(seconds * 1000)
    const m = await tv.evaluate(() => ({ ...meter }))
    const db = (v) => Math.round(200 * Math.log10(v + 1e-9)) / 10
    const row = { rms: db(Math.sqrt(m.sum / (m.n || 1))), peak: db(m.peak) }
    console.log(name.padEnd(10), JSON.stringify(row))
    return row
  }
  await tv.goto(url + '/host/')
  await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
  await tv.click('#single')
  if (battle) await tv.click('#battle')
  const card = tv.locator(battle ? `[data-arena=${place}]` : '#' + place)
  await card.waitFor()
  await tv.waitForFunction(() => meter.started, null, { timeout: 30000 })
  const first = await tv.evaluate(() => meter.started - meter.tapped)
  console.log('first sound after', Math.round(first), 'ms')
  const menu = await heard('menu', 6)
  await card.click()
  await tv.click('#apply')
  await tv.locator('body[data-phase=countdown] #game').waitFor()
  await heard('countdown', 2)
  await tv.locator('body[data-phase=race] #game').waitFor()
  await tv.keyboard.down('ArrowUp')
  const race = await heard('race', 12)
  await tv.keyboard.up('ArrowUp')
  await tv.click('#sound')
  await wait(400)
  const off = await heard('off', 2)
  await tv.click('#sound')
  await wait(400)
  const on = await heard('on', 4)
  for (const m of [menu, race, on]) {
    assert(m.rms > -45, 'there should be sound')
    assert(m.peak < -0.5, 'too loud')
  }
  assert(off.rms < -60, 'there should be silence')
  assert.deepEqual(errors, [])
  console.log('longest task', await tv.evaluate(() => meter.slow), 'ms')
} finally {
  await browser?.close()
  server.kill()
}
