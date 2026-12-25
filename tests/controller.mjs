// Browser protocol check against a real Joinstick server and a scripted host.
// This isolates phase and controller behavior from GPU rendering on the TV.
import { webkit, devices } from 'playwright'
import { host } from 'joinstick/host'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'

const port = Number(process.env.E2E_PORT || 3244)
const base = 'http://127.0.0.1:' + port
const out = 'test-results/controller'
await mkdir(out, { recursive: true })
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let room, wrapper
const errors = []
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Check npm run build and E2E_PORT')
    }),
  ])
  room = await host({ server: base, slots: 4 })
  wrapper = await webkit.launch({
    executablePath: process.env.WEBKIT_PATH,
    env: {
      ...process.env,
      LP_NUM_THREADS: '1',
      WEBKIT_DISABLE_DMABUF_RENDERER: '1',
    },
  })
  /** A battle as the host tells it, with its items in `gp`. */
  const battle = (balloons, more = {}) => ({
    balloons,
    place: 1,
    left: balloons ? 4 : 3,
    seconds: 75,
    sudden: false,
    lost: false,
    ...more,
  })
  const holding = (item) => ({
    lap: 1,
    laps: 3,
    coins: 0,
    item,
    roulette: 0,
    wrongWay: false,
  })
  const state = {
    t: 'status',
    phase: 'lobby',
    mode: 'battle',
    remote: true,
    gen: 'a'.repeat(32),
    epoch: 1,
    party: true,
    engine: 'gp',
    battle: battle(3),
    gp: holding(null),
    ready: false,
    finished: false,
    text: 'Try steering',
  }
  let last
  room.on('message', ({ slot, data }) => {
    if (data.t === 'hello') room.send(slot, { ...state, seat: slot - 1 })
    if (data.t === 'controls') {
      last = data
      if (data.ready !== state.ready) {
        state.ready = data.ready
        room.send(slot, { ...state, seat: slot - 1 })
      }
    }
  })
  const p = await wrapper.newPage({
    ...devices['iPhone SE'],
    viewport: { width: 568, height: 252 },
    deviceScaleFactor: 1,
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(8000)
  const next = (patch) => {
    Object.assign(state, patch)
    room.send(1, { ...state, seat: 0 })
  }
  const shot = async (name) => p.screenshot({ path: out + '/' + name + '.png' })
  await p.goto(base + '/pad/?room=' + room.code)
  await p.locator('#ready').waitFor()
  assert.equal(await p.locator('#driverName').textContent(), 'Blaze')
  assert.equal(await p.locator('#portrait svg').count(), 1)
  assert.equal(await p.locator('#balloons i:not(.gone)').count(), 3)
  await shot('lobby')
  await p.locator('#ready').tap({ force: true })
  await p.locator('body[data-ready=true]').waitFor()
  next({ phase: 'race', epoch: 2 })
  await p.locator('#item').waitFor()
  assert(await p.locator('#gift').isHidden())
  const thrown = async (count) => {
    for (let n = 0; n < 50 && last.use !== count; n++) await wait(20)
    assert.equal(last.use, count)
  }
  for (const [i, item] of ['peel', 'bouncer', 'bubble'].entries()) {
    next({ gp: holding(item), battle: battle(3 - i) })
    await p.locator('#itemFace[data-face=' + item + ']').waitFor()
    await p.locator('#item.ready').waitFor()
    assert.equal(await p.locator('#balloons i:not(.gone)').count(), 3 - i)
    // The button says so when somebody is in the sights.
    assert.equal(await p.locator('#item.fire').count(), 0)
    next({ battle: battle(3 - i, { fire: true, shots: 3 - i }) })
    await p.locator('#item.fire #itemFace b', { hasText: 'FIRE!' }).waitFor()
    assert.equal(await p.locator('#itemFace span svg').count(), 3 - i)
    await shot(item)
    await p.locator('#item').tap({ force: true })
    await thrown(i + 1)
  }
  next({ gp: holding(null), battle: battle(1, { lost: true }) })
  await p.locator('#remaining.lost', { hasText: 'GET BACK IN' }).waitFor()
  await shot('outside')
  // Out of balloons: a peel for the others, and somebody else to look at.
  const gone = { finished: true, text: 'Out of balloons' }
  const seen = (watching, prank) => battle(0, { watching, prank })
  next({ ...gone, battle: seen('Bruno · Sky cam', 2) })
  await p.locator('#watching', { hasText: 'Bruno' }).waitFor()
  assert.equal(await p.locator('#balloons i:not(.gone)').count(), 0)
  assert.match(await p.locator('#itemFace').textContent(), /IN 2/)
  assert.equal(await p.locator('#item.ready').count(), 0)
  next({ battle: seen('Bruno · Sky cam', 0) })
  await p.locator('#item.ready', { hasText: 'DROP IT!' }).waitFor()
  await p.locator('#item').tap({ force: true })
  await thrown(4)
  assert.match(await p.locator('#brake').textContent(), /Next driver/i)
  next({ battle: seen('Otto · Low side', 8) })
  await p.locator('#watching', { hasText: 'Otto' }).waitFor()
  await shot('watching')
  next({ phase: 'results', epoch: 3, result: 'Out of balloons' })
  await p.locator('#result').waitFor()
  assert(await p.locator('#item').isHidden())
  await p.setViewportSize({ width: 390, height: 664 })
  next({
    phase: 'lobby',
    mode: 'cup',
    heat: 2,
    engine: 'road',
    battle: undefined,
    gp: undefined,
    finished: false,
    ready: false,
    result: undefined,
    epoch: 4,
  })
  await p.locator('#ready').waitFor()
  assert.match(await p.locator('#event').textContent(), /Race 2 of 3/)
  assert.equal(last.steer, 0)
  await shot('cup')
  next({ phase: 'race', epoch: 5 })
  await p.locator('body[data-phase=race]').waitFor()
  // The circuits of the first edition have presents on the road.
  await p.locator('#gift').waitFor()
  for (const [i, held] of ['Dash', 'Swap', 'Catch-up'].entries()) {
    next({ held })
    await p.locator('#gift[data-item=' + held + ']').waitFor()
    // It springs up as it changes, and a slow machine takes long to see that
    // it stands still again. The count shows that the tap has reached it.
    await p.locator('#gift').tap({ force: true })
    await thrown(5 + i)
  }
  await shot('gift')
  const result = '2nd · 0:23.422 · 5 cup points'
  next({ phase: 'results', epoch: 6, held: null, finished: true, result })
  await p.locator('#result').waitFor()
  assert.equal(await p.locator('#result').textContent(), result)
  await shot('result')
  next({
    phase: 'lobby',
    epoch: 7,
    mode: 'race',
    finished: false,
    result: undefined,
  })
  const garage = base + '/pad/?room=' + room.code + '&driver=4'
  const chosen = await wrapper.newPage({
    ...devices['iPhone 13'],
    deviceScaleFactor: 1,
  })
  await chosen.goto(garage)
  await chosen.locator('#ready').waitFor()
  assert.equal(await chosen.locator('#driverName').textContent(), 'Moss')
  assert.equal(await chosen.locator('#seat').textContent(), 'Player 4')
  // After pairing the driver parameter is removed. Reload must reclaim P4.
  assert.equal(new URL(chosen.url()).searchParams.get('driver'), null)
  await chosen.reload()
  await chosen.locator('#ready').waitFor()
  assert.equal(await chosen.locator('#seat').textContent(), 'Player 4')
  const taken = await wrapper.newPage({
    ...devices['iPhone 13'],
    deviceScaleFactor: 1,
  })
  await taken.goto(garage)
  await taken.locator('#error').waitFor()
  assert.match(
    await taken.locator('#error').textContent(),
    /Player 4 is already taken/,
  )
  assert(!room.connected(2))
  await taken.locator('#join').tap()
  await taken.locator('#ready').waitFor()
  assert.equal(await taken.locator('#seat').textContent(), 'Player 2')
  assert.deepEqual(errors, [])
  console.log(
    'WebKit ' +
      wrapper.version() +
      ' passed portraits, balloons, battle items, the call back into the ring, watching, presents, cup, remote results, Garage seating and reload',
  )
} finally {
  room?.close()
  await wrapper?.close()
  server.kill()
}
