// Run after a build. Real Chromium touch events go through the Joinstick
// transport. A scripted host keeps the controls test independent of WebGL.
import { chromium } from 'playwright'
import { host } from 'joinstick/host'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'

const port = Number(process.env.E2E_PORT || 3448)
const base = 'http://127.0.0.1:' + port
const out = 'test-results/pad-steering'
await mkdir(out, { recursive: true })
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let room, browser
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Build first and check E2E_PORT')
    }),
  ])
  room = await host({ server: base, slots: 4 })
  const messages = [],
    errors = []
  const state = {
    t: 'status',
    mode: 'race',
    course: 'Jetstream Junction',
    party: true,
    gen: 'a'.repeat(32),
    epoch: 1,
    seat: 0,
    phase: 'lobby',
    ready: false,
    finished: false,
    text: 'Try the arrows',
  }
  room.on('message', ({ slot, data }) => {
    if (data.t === 'hello') room.send(slot, state)
    if (data.t === 'controls') messages.push(data)
  })
  function set(patch) {
    Object.assign(state, patch)
    room.send(1, state)
  }
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      [
        '/usr/bin/chromium',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      ].find(existsSync),
  })
  const p = await browser.newPage({
    viewport: { width: 568, height: 252 },
    hasTouch: true,
    isMobile: true,
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(7000)
  await p.goto(base + '/pad/?room=' + room.code)
  const shot = async (name) => p.screenshot({ path: out + '/' + name + '.png' })
  const session = await p.context().newCDPSession(p)
  const touch = (type, ...touchPoints) =>
    session.send('Input.dispatchTouchEvent', {
      type: 'touch' + type,
      touchPoints,
    })
  async function key(id, number = 1) {
    const box = await p.locator('#' + id).boundingBox()
    assert(box && box.width >= 56 && box.height >= 56, id + ' too small')
    return { id: number, x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  let cursor = 0
  async function expectInput(steer, brake = false) {
    const matches = (m) =>
      m.epoch === state.epoch && m.steer === steer && m.brake === brake
    for (let n = 0; n < 80; n++) {
      const found = messages.findIndex((m, i) => i >= cursor && matches(m))
      if (found !== -1) {
        cursor = found + 1
        return
      }
      await wait(15)
    }
    assert.fail(
      'Expected steer=' +
        steer +
        ' brake=' +
        brake +
        ' received ' +
        JSON.stringify(messages.slice(-3)),
    )
  }
  await p.locator('#mirror').waitFor()
  assert.equal(await p.locator('#trackName').innerText(), 'Jetstream Junction')
  await shot('garage')
  for (const [w, h] of [
    [568, 252],
    [390, 664],
    [844, 390],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    await p.waitForFunction(
      (width) => document.querySelector('#controller').clientWidth === width,
      Math.max(w, h),
    )
    const left = await key('left'),
      right = await key('right'),
      brake = await key('brake', 2)
    const at = (f) => ({
      id: 1,
      x: left.x + (right.x - left.x) * f,
      y: left.y + (right.y - left.y) * f,
    })
    await touch('Start', left)
    await expectInput(-1)
    await touch('Move', at(0.25))
    await expectInput(-10 / 24)
    await touch('Start', at(0.25), brake)
    await expectInput(-10 / 24, true)
    await touch('Move', at(0.5), brake)
    await expectInput(0, true)
    await touch('Move', right, brake)
    await expectInput(1, true)
    await touch('Cancel')
    await expectInput(0)
    await touch('Start', left)
    await expectInput(-1)
    await touch('Start', left, { ...right, id: 2 })
    await expectInput(0)
    await touch('End')
    await p.locator('#mirror').tap()
    const swapped = await key('left')
    const pedal = await key('brake')
    assert(
      w > h ? swapped.x > pedal.x : swapped.y > pedal.y,
      'steering must swap sides',
    )
    await touch('Start', swapped)
    await expectInput(-1)
    await touch('End')
    await expectInput(0)
    await p.locator('#mirror').tap()
  }
  await p.locator('#mirror').tap()
  await p.reload()
  await p.locator('#controller.mirrored #ready').waitFor()
  await shot('mirrored')
  await p.locator('#mirror').tap()
  await touch('Start', await key('right'))
  await expectInput(1)
  set({ phase: 'countdown', epoch: 2, countdown: 3 })
  await p.locator('#status', { hasText: '3' }).waitFor()
  await expectInput(0)
  assert.equal(await p.locator('.held').count(), 0)
  await touch('End')
  await shot('countdown')
  const driving = { position: 2, percent: 68, charge: 20, burst: 0, ms: 90389 }
  set({ phase: 'race', epoch: 3, held: 'Swap', driving })
  await p.locator('#drift[data-armed=true]').waitFor()
  assert.equal(await p.locator('#position').textContent(), '2nd')
  assert.equal(await p.locator('#progress').textContent(), '68%')
  assert(await p.locator('#distanceBar').isVisible())
  await p.keyboard.down('ArrowLeft')
  await expectInput(-1)
  await shot('charged')
  set({ driving: { ...driving, burst: 40, charge: 0 } })
  await p.locator('#driftLabel', { hasText: 'Boost!' }).waitFor()
  assert.equal(await p.locator('#left').getAttribute('aria-pressed'), 'true')
  await p.keyboard.up('ArrowLeft')
  await expectInput(0)
  await touch('Start', await key('brake'))
  await expectInput(0, true)
  await p.locator('#extra', { hasText: 'Let go of brake' }).waitFor()
  await shot('braking')
  set({ phase: 'pause', epoch: 4, driving: undefined })
  await expectInput(0)
  await touch('End')
  await p.locator('#ready').waitFor()
  assert.equal(await p.locator('.held').count(), 0)
  assert(await p.locator('#drift').isHidden())
  assert(await p.locator('#distanceBar').isHidden())
  assert.deepEqual(errors, [])
  console.log(
    'Tap, analog slide, center, brake chord, rotation lock, swap, reload, drift HUD, countdown and pause passed',
  )
} finally {
  room?.close()
  await browser?.close()
  server.kill()
}
