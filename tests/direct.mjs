// How long a thumb on a phone takes to reach the TV, over a server that is far
// away, and over the direct line that skips it: see apps/shared/direct.ts.
// Then the line breaks, and the server has to do on its own.
//   node tests/direct.mjs        40 ms from here to the server and 40 on
//   E2E_HOP=20 node tests/direct.mjs
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { connect, createServer } from 'node:net'
import { chromium } from 'playwright'
import { knowsDriver } from './known-driver.mjs'

const port = Number(process.env.E2E_PORT ?? 3251)
const hop = Number(process.env.E2E_HOP ?? 40)
const patience = Number(process.env.E2E_PATIENCE ?? 1)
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

/** The way to the server, which takes its time in both directions. */
const far = createServer((near) => {
  const there = connect(port, '127.0.0.1')
  for (const [from, to] of [
    [near, there],
    [there, near],
  ]) {
    from.on('data', (data) =>
      setTimeout(() => to.writable && to.write(data), hop),
    )
    from.on('close', () => setTimeout(() => to.destroy(), hop))
    from.on('error', () => {})
  }
})
far.listen(port + 1, '127.0.0.1')
await once(far, 'listening')
const url = 'http://127.0.0.1:' + (port + 1)

/** Notes when each thing arrives, and by which way. */
const listen = () => {
  const log = (window.came = [])
  const note = (way) => (e) => {
    if (typeof e.data !== 'string') return
    const m = JSON.parse(e.data)
    const said = m.data ?? m
    log.push({
      way,
      at: Date.now(),
      t: said?.t,
      brake: said?.brake,
      tick: said?.race?.tick,
    })
  }
  const Socket = window.WebSocket
  window.WebSocket = class extends Socket {
    constructor(...a) {
      super(...a)
      this.addEventListener('message', note('server'))
    }
  }
  const Peer = window.RTCPeerConnection
  window.peers = []
  window.RTCPeerConnection = class extends Peer {
    constructor(...a) {
      super(...a)
      window.peers.push(this)
      this.addEventListener('datachannel', (e) =>
        e.channel.addEventListener('message', note('direct')),
      )
    }
    createDataChannel(...a) {
      const channel = super.createDataChannel(...a)
      channel.addEventListener('message', note('direct'))
      return channel
    }
  }
}

const executablePath = ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find(
  existsSync,
)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || executablePath,
  args: [
    '--enable-unsafe-swiftshader',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
    // A machine without a network has nobody to ask for a .local name.
    '--disable-features=WebRtcHideLocalIpsWithMdns',
  ],
})
const errors = []
const open = async (options) => {
  const page = await (await browser.newContext(options)).newPage()
  page.setDefaultTimeout(20_000 * patience)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(listen)
  return page
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]

try {
  const tv = await open({ viewport: { width: 320, height: 180 } })
  await tv.goto(url + '/host/?gp=0&tv=director')
  await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
  const code = await tv.locator('#code').innerText()
  const phone = await open({
    viewport: { width: 480, height: 240 },
    isMobile: true,
    hasTouch: true,
  })
  await knowsDriver(phone)
  await phone.goto(url + '/pad/?room=' + code)
  await phone.locator('#ready:not([hidden])').waitFor()
  await phone.waitForFunction(
    () => window.peers.at(-1)?.connectionState === 'connected',
  )
  await phone.locator('#ready').click()
  await tv.locator('#start:enabled').click()
  await tv.locator('body[data-phase=race] #broadcast').waitFor()
  await phone.waitForTimeout(1500)

  /** Presses the brake so many times: milliseconds until each is on the TV. */
  const press = async (many) => {
    const waits = { server: [], direct: [], first: [] }
    for (let i = 0; i < many; i++) {
      const from = await phone.evaluate(() => {
        const brake = document.getElementById('brake')
        const at = Date.now()
        const how = { button: 0, pointerId: 5, bubbles: true, cancelable: true }
        brake.dispatchEvent(new PointerEvent('pointerdown', how))
        setTimeout(
          () => brake.dispatchEvent(new PointerEvent('pointerup', how)),
          150,
        )
        return at
      })
      await phone.waitForTimeout(420)
      const came = await tv.evaluate(
        (from) => window.came.filter((m) => m.at >= from && m.brake),
        from,
      )
      for (const way of ['server', 'direct']) {
        const first = came.find((m) => m.way === way)
        if (first) waits[way].push(first.at - from)
      }
      assert(came.length, 'A press never reached the TV')
      waits.first.push(came[0].at - from)
    }
    return waits
  }
  const views = (way) =>
    phone.evaluate(async (way) => {
      const from = Date.now()
      await new Promise((done) => setTimeout(done, 3000))
      const list = window.came.filter(
        (m) => m.at >= from && m.t === 'view' && m.way === way,
      )
      return list.length / 3
    }, way)

  const both = await press(12)
  assert(both.direct.length >= 10, 'The direct line is silent')
  console.log(
    `A press takes ${middle(both.server)} ms through the server and ${middle(both.direct)} ms directly`,
  )
  assert(middle(both.direct) < middle(both.server) - hop)
  const near = await views('direct')
  console.log(`${near.toFixed(1)} pictures a second on the direct line`)
  assert.equal(await views('server'), 0)

  // The line breaks in the middle of the race.
  await tv.evaluate(() => window.peers.forEach((p) => p.close()))
  await phone.evaluate(() => window.peers.forEach((p) => p.close()))
  const alone = await press(6)
  assert.equal(alone.direct.length, 0)
  const slow = await views('server')
  assert(slow > 3, 'Pictures must come through the server again')
  console.log(
    `Without it: ${middle(alone.first)} ms, ${slow.toFixed(1)} pictures a second`,
  )
  assert.equal(await tv.evaluate(() => document.body.dataset.phase), 'race')
  assert.deepEqual(errors, [])
  console.log('Direct line passed')
} finally {
  await browser.close()
  far.close()
}
process.exit()
