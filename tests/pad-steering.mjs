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
  /** Swap sides lives on the settings page. */
  async function swap() {
    await p.locator('#settings').tap()
    await p.locator('#mirror').tap()
    await p.locator('#settingsDone').tap()
    await p.locator('#settingsPanel').waitFor({ state: 'hidden' })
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
  await p.locator('#settings').waitFor()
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
    await swap()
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
    await swap()
  }
  await swap()
  await p.reload()
  await p.locator('#controller.mirrored #ready').waitFor()
  await shot('mirrored')
  await swap()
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
  // Switch the same phone from classic controls to the GP stick.
  set({
    phase: 'lobby',
    epoch: 5,
    engine: 'gp',
    course: 'Snoqualmie Falls GP',
    held: null,
  })
  await p.locator('#stick').waitFor()
  assert(await p.locator('#autoGasOn').isChecked(), 'auto gas starts on')
  await shot('gp-lobby')
  const gp = {
    lap: 1,
    laps: 3,
    coins: 4,
    item: 'seeker',
    roulette: 0,
    wrongWay: false,
    gliding: true,
  }
  async function packet(matches) {
    for (let n = 0; n < 80; n++) {
      const i = messages.findIndex(
        (m, i) => i >= cursor && m.epoch === state.epoch && matches(m),
      )
      if (i >= 0) {
        cursor = i + 1
        return messages[i]
      }
      await wait(15)
    }
    assert.fail('GP input missing: ' + JSON.stringify(messages.slice(-2)))
  }
  for (const [width, height, mirror] of [
    [740, 360, false],
    [390, 664, false],
    [568, 252, true],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForFunction(
      (w) => document.getElementById('controller').clientWidth === w,
      Math.max(width, height),
    )
    if (mirror) await swap()
    set({ phase: 'race', epoch: state.epoch + 1, driving, gp })
    await p.locator('#gpFlight').waitFor()
    await packet((m) => m.autoGas && !m.steer && !m.pitch && !m.gas)
    const stick = await key('stick')
    assert(await p.locator('#gas').isHidden(), 'auto gas needs no pedal')
    const brake = await key('brake', 2)
    const item = await key('item', 3)
    const itemBox = await p.locator('#item').boundingBox()
    const portrait = width < height
    assert(
      (portrait ? itemBox.height : itemBox.width) >=
        Math.max(width, height) * 0.16,
    )
    // ITEM sits over BRAKE on the side away from the stick.
    assert.equal(portrait ? stick.y > item.y : stick.x > item.x, mirror)
    assert(portrait ? item.x > brake.x : item.y < brake.y)
    const point = (x, y) => ({
      ...stick,
      x: stick.x + (portrait ? y : x),
      y: stick.y + (portrait ? x : -y),
    })
    await touch('Start', stick)
    await touch('Move', point(85, 40))
    await packet((m) => m.steer === 1 && m.pitch === 0)
    await touch('Start', point(85, 40), brake)
    await packet((m) => m.steer === 1 && m.brake)
    await touch('Move', point(78, 78), brake)
    await packet((m) => m.steer === 1 && m.pitch > 0.4 && m.climb && m.brake)
    await touch('Start', point(78, 78), brake, item)
    await packet((m) => m.itemHold && m.brake && m.climb)
    await shot('gp-' + width)
    await touch('Move', point(-60, -60), brake, item)
    await packet(
      (m) => m.steer < -0.5 && m.pitch < -0.4 && m.brake && m.itemHold,
    )
    assert.equal(await p.evaluate(() => window.visualViewport.scale), 1)
    await touch('Cancel')
    await packet((m) => !m.brake && !m.steer && !m.pitch && !m.itemHold)
    // A thumb that lands or slides beside the ring still steers.
    const ring = await p.locator('#stick').boundingBox()
    const wide = portrait ? ring.height : ring.width
    await touch('Start', point(wide * 0.62 * (mirror ? -1 : 1), 0))
    await packet((m) => m.steer === (mirror ? -1 : 1))
    await touch('End')
    await packet((m) => !m.steer)
    set({ phase: 'lobby', epoch: state.epoch + 1, driving: undefined })
    await p.locator('#settings').waitFor()
  }
  // A back swipe during a race keeps the controller, its seat and its page.
  await p.setViewportSize({ width: 740, height: 360 })
  await swap()
  set({ phase: 'race', epoch: state.epoch + 1, driving, gp })
  await p.locator('#gpFlight').waitFor()
  await p.evaluate(() => (window.samePage = true))
  for (let n = 0; n < 5; n++) {
    await p.goBack()
    assert(await p.evaluate(() => window.samePage), 'back must not reload')
    assert(await p.locator('#controller').isVisible())
    // One quick swipe can follow another before the next touch.
    if (n % 2) (await touch('Start', await key('stick')), await touch('End'))
  }
  await touch('Start', await key('stick'))
  await touch('Move', { ...(await key('stick')), x: 0 })
  await packet((m) => m.steer === -1)
  await touch('End')
  const claimed = await p.evaluate(() => {
    const root = document.getElementById('controller')
    return ['touchstart', 'touchmove'].map(
      (type) =>
        !root.dispatchEvent(
          new TouchEvent(type, { bubbles: true, cancelable: true }),
        ),
    )
  })
  assert.deepEqual(claimed, [true, true], 'edge touches belong to the game')
  // If a browser drops the page anyway, the bare address finds the room again.
  await p.goto(base + '/pad/')
  await p.locator('#stick').waitFor()
  console.log('Back swipe, edge touches and automatic rejoin passed')
  console.log(
    'GP steering, climb, dive, auto gas, three-finger controls and cancellation passed',
  )
  assert.deepEqual(errors, [])
  console.log(
    'Tap, analog slide, center, brake chord, rotation lock, swap, reload, drift HUD, countdown and pause passed',
  )
} finally {
  room?.close()
  await browser?.close()
  server.kill()
}
