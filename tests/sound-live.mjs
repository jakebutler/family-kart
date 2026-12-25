// Listens to the built game: is there sound soon after the first tap and in
// every phase, silence when there should be, and never a hole or a click?
// Everything that reaches the loudspeaker is recorded.
//
//   node tests/sound-live.mjs [falls|fort|...] [phones=4] [webkit] [out=dir]
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium, webkit } from 'playwright'
import { takeTurn } from '../tools/turn.mjs'
import { knowsDriver } from './known-driver.mjs'

const args = process.argv.slice(2)
const option = (name) =>
  args.find((a) => a.startsWith(name + '='))?.slice(name.length + 1)
const place = args.find((a) => !/=|webkit/.test(a)) ?? 'falls'
const phones = Number(option('phones') ?? 0)
const out = option('out')
const battle = ['park', 'fort', 'mantel'].includes(place)
const port = Number(process.env.E2E_PORT ?? 3263)
// E2E_PATIENCE=4 waits four times as long, for a computer with much to do.
const patience = Number(process.env.E2E_PATIENCE ?? 1)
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
const open = () =>
  args.includes('webkit')
    ? webkit.launch()
    : chromium.launch({
        executablePath,
        args: [
          '--enable-unsafe-swiftshader',
          '--disable-gpu-compositing',
          '--disable-renderer-backgrounding',
          '--disable-background-timer-throttling',
        ],
      })

/** In the page: a tape that runs along between the desk and the loudspeaker. */
function listen() {
  const connect = AudioNode.prototype.connect
  const tape = {
    left: [],
    right: [],
    rate: 0,
    slow: 0,
    robbed: 0,
    frames: [],
    stood: [],
    scripts: [],
  }
  window.tape = tape
  const code = `registerProcessor('tape', class extends AudioWorkletProcessor {
    constructor() { super(); this.a = new Float32Array(4096)
      this.b = new Float32Array(4096); this.n = 0 }
    process([[l, r]]) {
      const quiet = new Float32Array(128)
      this.a.set(l ?? quiet, this.n); this.b.set(r ?? l ?? quiet, this.n)
      this.n += 128
      if (this.n === 4096) { this.port.postMessage([this.a, this.b]); this.n = 0 }
      return true
    }
  })`
  let running = false
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode && !running) {
      running = true
      const { context } = this
      tape.rate = context.sampleRate
      tape.context = context
      const file = new Blob([code], { type: 'text/javascript' })
      context.audioWorklet.addModule(URL.createObjectURL(file)).then(() => {
        const node = new AudioWorkletNode(context, 'tape')
        node.port.onmessage = ({ data: [a, b] }) => {
          tape.left.push(a)
          tape.right.push(b)
        }
        connect.call(this, node)
        connect.call(node, context.destination)
      })
    }
    return connect.call(this, to, ...rest)
  }
  // A sound that has to make room is stopped without a time.
  const stop = AudioBufferSourceNode.prototype.stop
  AudioBufferSourceNode.prototype.stop = function (...when) {
    if (!when.length) tape.robbed++
    return stop.apply(this, when)
  }
  // As in a browser at home: nothing sounds before the first tap. A browser
  // without a window does not ask for one.
  window.AudioContext = class extends AudioContext {
    constructor(...o) {
      super(...o)
      if (!tape.tapped) void super.suspend()
    }
    resume() {
      return tape.tapped ? super.resume() : new Promise(() => {})
    }
  }
  // When the finger came down, and when the game had dealt with it.
  const tapped = (e) => (tape.tapped ??= e.timeStamp)
  window.addEventListener('pointerdown', tapped, true)
  window.addEventListener('pointerdown', () => {
    tape.dealt ??= performance.now()
  })
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (...o) {
    const late = Math.max(0, (o[0] ?? 0) - this.context.currentTime)
    tape.first ??= performance.now() + late * 1000
    return start.apply(this, o)
  }
  let last = 0
  const frame = (now) => {
    if (last) tape.frames.push(now - last)
    // What happened just before the picture stood still?
    const race = window.familyKart?.race()
    if (race?.gp && last && now - last > 1000)
      tape.stood.push({
        for: Math.round(now - last),
        tick: race.tick,
        before: tape.recent,
      })
    tape.recent = race?.gp?.events
      ?.slice(-12)
      .map((e) => [e.kind, e.seat, e.tick, e.a, e.b].join(' '))
    last = now
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        tape.slow = Math.max(tape.slow, e.duration)
    }).observe({ type: 'longtask' })
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        if (e.duration > 1000)
          tape.scripts.push({
            at: Math.round(e.startTime),
            for: Math.round(e.duration),
            drawn: Math.round(e.startTime + e.duration - e.renderStart),
            by: e.scripts.map(
              (x) =>
                `${x.invoker} ${x.sourceFunctionName} ${Math.round(x.duration)} ms`,
            ),
          })
    }).observe({ type: 'long-animation-frame' })
  } catch {}
}

const db = (v) => Math.round(200 * Math.log10(v + 1e-9)) / 10
let browser
const pads = []
try {
  await once(server.stdout, 'data')
  browser = await open()
  const context = await browser.newContext({
    viewport: { width: 640, height: 360 },
    bypassCSP: true,
  })
  const tv = await context.newPage()
  tv.setDefaultTimeout(60000 * patience)
  const errors = []
  tv.on('pageerror', (error) => errors.push(error.message))
  await tv.addInitScript(listen)

  /** What was heard in the seconds that follow. */
  const heard = async (name, seconds) => {
    await tv.evaluate(() => {
      tape.left.length = tape.right.length = tape.frames.length = 0
      tape.robbed = 0
    })
    await wait(seconds * 1000)
    const m = await tv.evaluate(() => {
      const join = (list) => {
        let text = ''
        for (const part of list) {
          const x = new Int16Array(part.length)
          part.forEach((v, i) => (x[i] = Math.max(-1, Math.min(1, v)) * 32767))
          text += String.fromCharCode(...new Uint8Array(x.buffer))
        }
        return btoa(text)
      }
      const frames = tape.frames.slice().sort((a, b) => a - b)
      return {
        left: join(tape.left),
        right: join(tape.right),
        rate: tape.rate,
        robbed: tape.robbed,
        frame: Math.round(frames[frames.length >> 1] ?? 0),
        worst: Math.round(frames.at(-1) ?? 0),
      }
    })
    const [left, right] = [m.left, m.right].map((text) => {
      const bytes = Buffer.from(text, 'base64')
      return new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2)
    })
    let [peak, sum, hole, longest, clicks] = [0, 0, 0, 0, 0]
    for (let i = 0; i < left.length; i++) {
      const v = Math.max(Math.abs(left[i]), Math.abs(right[i]))
      peak = Math.max(peak, v)
      sum += (left[i] ** 2 + right[i] ** 2) / 2
      hole = v < 12 ? hole + 1 : 0
      longest = Math.max(longest, hole)
      // From one sample to the next no recording of ours leaps like this.
      if (i > 1 && Math.abs(left[i] - 2 * left[i - 1] + left[i - 2]) > 26000)
        clicks++
    }
    const row = {
      rms: db(Math.sqrt(sum / (left.length || 1)) / 32767),
      peak: db(peak / 32767),
      seconds: Math.round((left.length / m.rate) * 10) / 10,
      hole: Math.round((longest / m.rate) * 1000),
      clicks,
      robbed: m.robbed,
      frame: m.frame,
      worst: m.worst,
    }
    console.log(name.padEnd(10), JSON.stringify(row))
    if (out) {
      mkdirSync(out, { recursive: true })
      const n = left.length
      const wav = Buffer.alloc(44 + n * 4)
      wav.write('RIFF', 0)
      wav.writeUInt32LE(36 + n * 4, 4)
      wav.write('WAVEfmt ', 8)
      wav.writeUInt32LE(16, 16)
      wav.writeUInt16LE(1, 20)
      wav.writeUInt16LE(2, 22)
      wav.writeUInt32LE(m.rate, 24)
      wav.writeUInt32LE(m.rate * 4, 28)
      wav.writeUInt16LE(4, 32)
      wav.writeUInt16LE(16, 34)
      wav.write('data', 36)
      wav.writeUInt32LE(n * 4, 40)
      for (let i = 0; i < n; i++) {
        wav.writeInt16LE(left[i], 44 + i * 4)
        wav.writeInt16LE(right[i], 46 + i * 4)
      }
      writeFileSync(`${out}/${place}-${phones}-${name}.wav`, wav)
    }
    return row
  }

  const want = battle ? `&mode=battle&arena=${place}` : `&course=${place}`
  await tv.goto(url + '/host/?fly=0' + (phones ? want : ''))
  await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
  // Somebody has to find the mouse first.
  await wait(3000)
  await tv.click(phones ? '#chooser' : '#single')
  await tv.locator('#race').waitFor()
  await tv.waitForFunction(() => tape.first)
  const [first, dealt] = await tv.evaluate(() =>
    [tape.first, tape.dealt].map((t) => Math.round(t - tape.tapped)),
  )
  console.log('first sound after', first, 'ms; the tap took', dealt, 'ms')
  const rows = { menu: await heard('menu', 8) }
  if (phones) {
    await tv.keyboard.press('Escape')
    const code = await tv.locator('#code').innerText()
    for (let i = 0; i < phones; i++) {
      // Each with a memory of its own, as they are different phones.
      const phone = await browser.newPage({
        viewport: { width: 480, height: 220 },
        isMobile: !args.includes('webkit'),
        hasTouch: true,
      })
      phone.setDefaultTimeout(60000 * patience)
      await knowsDriver(phone)
      await phone.goto(url + '/pad/?room=' + code)
      await phone.locator('body[data-phase=lobby] #ready').waitFor()
      pads.push(phone)
    }
    for (const phone of pads) await phone.tap('#ready', { force: true })
    // It starts by itself as well, when all are ready.
    const start = tv.locator('#start:enabled', { hasText: 'Start now' })
    await start.click({ timeout: 9000 }).catch(() => {})
  } else {
    if (battle) await tv.click('#battle')
    await tv.locator(battle ? `[data-arena=${place}]` : '#' + place).click()
    await tv.click('#apply')
  }
  // Where frames take long, the countdown can be over before one sees it.
  await tv
    .locator('body:is([data-phase=countdown], [data-phase=race]) #game')
    .waitFor()
  await heard('countdown', 2)
  await tv.locator('body[data-phase=race] #game').waitFor()
  await tv.keyboard.down('ArrowUp')
  rows.race = await heard('race', Number(option('seconds') ?? 25))
  await tv.keyboard.up('ArrowUp')
  await tv.click('#sound')
  await wait(500 * patience)
  const off = await heard('off', 2)
  await tv.click('#sound')
  await wait(500 * patience)
  rows.on = await heard('on', 4)
  console.log('longest task', await tv.evaluate(() => tape.slow), 'ms')
  const { stood, scripts } = await tv.evaluate(() => ({
    stood: tape.stood,
    scripts: tape.scripts,
  }))
  for (const s of stood) console.log('stood still', JSON.stringify(s))
  for (const s of scripts) console.log('long frame', JSON.stringify(s))
  for (const [name, m] of Object.entries(rows)) {
    assert(m.rms > -45, name + ': there should be sound')
    assert(m.peak < -0.5, name + ': too loud')
    assert.equal(m.clicks, 0, name + ': clicks')
  }
  assert(off.rms < -60, 'there should be silence')
  assert(first < 1000 * patience, 'the first touch should be answered sooner')
  assert.deepEqual(errors, [])
} catch (error) {
  // What was on the television when it went wrong?
  for (const [i, page] of (browser?.contexts()[0]?.pages() ?? []).entries()) {
    console.log(await page.evaluate(() => ({ ...document.body.dataset })))
    if (out) await page.screenshot({ path: `${out}/failed-${i}.png` })
  }
  throw error
} finally {
  await browser?.close()
  server.kill()
}
