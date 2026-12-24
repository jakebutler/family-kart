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
  const state = {
    t: 'status',
    phase: 'lobby',
    mode: 'battle',
    remote: true,
    gen: 'a'.repeat(32),
    epoch: 1,
    party: true,
    balloons: 3,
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
  await p.locator('#gift').waitFor()
  for (const [i, item] of ['Bubble', 'Shield', 'Ribbon'].entries()) {
    next({ battleItem: item, balloons: 3 - i })
    await p.locator('#gift[data-item=' + item + ']').waitFor()
    assert.equal(await p.locator('#balloons i:not(.gone)').count(), 3 - i)
    await shot(item)
    await p.locator('#gift').tap()
    for (let n = 0; n < 15 && last.use !== i + 1; n++) await wait(20)
    assert.equal(last.use, i + 1)
  }
  next({ balloons: 0, finished: true, result: 'Out of balloons' })
  await p.locator('#outcome').waitFor()
  assert(await p.locator('#gift').isHidden())
  await p.setViewportSize({ width: 390, height: 664 })
  next({
    phase: 'lobby',
    mode: 'cup',
    heat: 2,
    party: false,
    finished: false,
    ready: false,
    epoch: 3,
  })
  await p.locator('#ready').waitFor()
  assert.match(await p.locator('#event').textContent(), /Race 2 of 3/)
  assert.equal(last.steer, 0)
  await shot('cup')
  next({ phase: 'race', epoch: 4 })
  await p.locator('body[data-phase=race]').waitFor()
  const result = '2nd · 0:23.422 · 5 cup points'
  next({ phase: 'results', epoch: 5, finished: true, result })
  await p.locator('#result').waitFor()
  assert.equal(await p.locator('#result').textContent(), result)
  await shot('result')
  next({
    phase: 'lobby',
    epoch: 6,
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
      ' passed portraits, balloon inventory, item presses, elimination, cup, remote results, Garage seating and reload',
  )
} finally {
  room?.close()
  await wrapper?.close()
  server.kill()
}
