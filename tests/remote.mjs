// Loopback only. A throwaway HTTPS/WSS reverse proxy exercises production
// origin checks with TLS verification enabled. No public endpoint is touched.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import * as http from 'node:http'
import * as https from 'node:https'
import { WebSocket } from 'ws'
import { renderSVG } from 'uqr'
import { chromium } from 'playwright'
import { knowsDriver } from './known-driver.mjs'

const dir = mkdtempSync(join(tmpdir(), 'kart-https-'))
const backendPort = Number(process.env.E2E_PORT || 3243)
const ip = '127.0.0.1'
const hostKey = randomBytes(32).toString('hex')
let proxy, server, cert, origin, client, driver
const sockets = new Set()
const requests = []
function launchTLS() {
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-keyout',
      'key.pem',
      '-out',
      'cert.pem',
      '-days',
      '1',
      '-subj',
      '/CN=Family Kart local test',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
    ],
    { cwd: dir, stdio: 'ignore' },
  )
  cert = readFileSync(join(dir, 'cert.pem'))
  proxy = https.createServer({ key: readFileSync(join(dir, 'key.pem')), cert })
  function forward(req) {
    requests.push(req.url)
    return http.request({
      host: ip,
      port: backendPort,
      method: req.method,
      path: req.url,
      headers: {
        ...req.headers,
        'x-forwarded-proto': 'https',
        'x-real-ip': ip,
      },
    })
  }
  proxy.on('request', (req, res) => {
    const up = forward(req)
    up.on('response', (r) => {
      res.writeHead(r.statusCode, r.headers)
      r.pipe(res)
    })
    up.on('error', () => res.destroy())
    req.pipe(up)
  })
  proxy.on('upgrade', (req, socket, head) => {
    const up = forward(req)
    socket.on('error', () => up.destroy())
    up.on('error', () => socket.destroy())
    up.on('response', (r) => {
      socket.end(
        'HTTP/1.1 ' + r.statusCode + ' Forbidden\r\nConnection: close\r\n\r\n',
      )
      r.resume()
    })
    up.on('upgrade', (r, peer, pending) => {
      socket.write(
        'HTTP/1.1 101 Switching Protocols\r\n' +
          Object.entries(r.headers)
            .map(([k, v]) => k + ': ' + v + '\r\n')
            .join('') +
          '\r\n',
      )
      peer.on('error', () => socket.destroy())
      socket.on('close', () => peer.destroy())
      peer.on('close', () => socket.destroy())
      peer.write(head)
      socket.write(pending)
      socket.pipe(peer).pipe(socket)
    })
    up.end()
  })
  proxy.listen(0, ip)
}
async function httpCall(
  path,
  { cookie = '', body, from = origin, status = 200, accept = 'identity' } = {},
) {
  const payload = body ? JSON.stringify(body) : null
  const req = https.request(origin + path, {
    ca: cert,
    method: body ? 'POST' : 'GET',
    headers: {
      Cookie: cookie,
      Origin: from,
      'Accept-Encoding': accept,
      ...(payload
        ? {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
          }
        : {}),
    },
  })
  req.end(payload)
  const [res] = await once(req, 'response')
  let raw = ''
  for await (const chunk of res) raw += chunk
  assert.equal(res.statusCode, status, path)
  const set = res.headers['set-cookie']?.[0]
  if (set) {
    for (const flag of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/'])
      assert(set.includes(flag))
    assert(set.startsWith('__Host-'))
  }
  return {
    text: raw,
    headers: res.headers,
    cookie: set?.split(';')[0],
    data: () => JSON.parse(raw),
  }
}
async function open(cookie = '', from = origin, forbidden = false) {
  const socket = new WebSocket(
    origin.replace('https:', 'wss:') + '/joinstick/ws',
    {
      headers: { Cookie: cookie },
      origin: from,
      ca: cert,
      handshakeTimeout: 4000,
    },
  )
  sockets.add(socket)
  socket.on('close', () => sockets.delete(socket))
  socket.on('error', () => {})
  if (forbidden) {
    const [, res] = await once(socket, 'unexpected-response', {
      signal: AbortSignal.timeout(4000),
    })
    assert.equal(res.statusCode, 403)
    res.resume()
    socket.terminate()
    return
  }
  await once(socket, 'open')
  socket.on('message', (data) => {
    if (JSON.parse(data).t === 'ping') socket.send('{"t":"pong"}')
  })
  return socket
}
// Two frames may arrive in one go, so the listener stays until the right one.
function receive(ws, type) {
  return new Promise((resolve, reject) => {
    const finish = (settle, value) => {
      clearTimeout(timer)
      ws.off('message', read)
      settle(value)
    }
    const timer = setTimeout(
      () => finish(reject, Error('No "' + type + '" frame within 4 s')),
      4000,
    )
    const read = (msg) => {
      const obj = JSON.parse(msg)
      if (obj.t === type) finish(resolve, obj)
      else if (obj.t === 'error')
        finish(reject, Error('Unexpected Joinstick error: ' + obj.code))
    }
    ws.on('message', read)
  })
}
async function sendExpect(sender, frame, recipient, type) {
  const pending = receive(recipient, type)
  sender.send(JSON.stringify(frame))
  return pending
}
async function rejectCommand(cookie, frame) {
  const ws = await open(cookie)
  const closed = once(ws, 'close', { signal: AbortSignal.timeout(4000) })
  ws.send(JSON.stringify(frame))
  const [code] = await closed
  assert.equal(code, 1008)
}
async function protocol() {
  assert.equal((await httpCall('/health')).data().app, 'Family Kart')
  assert.match((await httpCall('/')).text, /Host a private race/)
  for (const path of ['/config', '/host/', '/studio/'])
    await httpCall(path, { status: 403 })
  for (const path of ['/joinstick/host.js', '/j/BCDF', '/joinstick/qr.svg'])
    await httpCall(path, { status: 404 })
  await httpCall('/session', {
    body: { hostKey },
    from: 'https://elsewhere.invalid',
    status: 403,
  })
  await httpCall('/session', { body: { hostKey: 'invalid' }, status: 403 })
  const host = (await httpCall('/session', { body: { hostKey }, status: 204 }))
    .cookie
  const config = (await httpCall('/config', { cookie: host })).data()
  assert.equal(config.remote, true)
  assert.deepEqual(config.addresses, [])
  assert.equal(config.invitation, '')
  const page = await httpCall('/host/', { cookie: host })
  const asset = page.text.match(/src="(\/assets\/[\w.-]+\.js)"/)?.[1]
  assert(asset)
  await httpCall(asset, { status: 403 })
  await httpCall(asset, { cookie: host })
  const small = await httpCall(asset, { cookie: host, accept: 'br' })
  assert.equal(small.headers['content-encoding'], 'br')
  assert.match(small.headers['cache-control'], /private.*immutable/)
  assert.equal(page.headers['cache-control'], 'no-store')
  await open('', origin, true)
  await open(host, 'https://elsewhere.invalid', true)
  console.log(
    'HTTPS host sign-in, origin restrictions, protected assets and upgrade checks passed.',
  )
  const tv = await open(host)
  const create = { t: 'create', v: 1, slots: 4 }
  const { room, hostToken, joinBase } = await sendExpect(
    tv,
    create,
    tv,
    'created',
  )
  assert.equal(joinBase, origin)
  const cfg = '/config?room=' + room
  const { invitation, expiresAt } = (
    await httpCall(cfg, { cookie: host })
  ).data()
  assert(
    invitation && expiresAt > Date.now() && expiresAt - Date.now() <= 900000,
  )
  const wrong = room === 'BCDF' ? 'DFGH' : 'BCDF'
  const login = { invitation, room }
  assert.match(
    (await httpCall('/pad/?room=' + room)).text,
    /Your race invitation/,
  )
  await httpCall('/session', { body: { room: wrong, invitation }, status: 403 })
  await httpCall('/session', {
    body: { room, invitation: invitation + '1' },
    status: 403,
  })
  const pad = (await httpCall('/session', { body: login, status: 204 })).cookie
  await httpCall('/pad/?room=' + room, { cookie: pad })
  for (const path of [cfg, '/host/', '/studio/'])
    await httpCall(path, { cookie: pad, status: 403 })
  await rejectCommand(pad, create)
  const joinFrame = {
    t: 'join',
    v: 1,
    room,
    token: randomBytes(16).toString('hex'),
  }
  await rejectCommand(pad, { ...joinFrame, room: wrong })
  await rejectCommand(host, joinFrame)
  console.log(
    'Invites checked for room scope and separation of host and driver permissions.',
  )
  const players = []
  for (let i = 1; i <= 4; i++) {
    const ticket = (await httpCall('/session', { body: login, status: 204 }))
      .cookie
    const ws = await open(ticket)
    const frame = { ...joinFrame, token: randomBytes(16).toString('hex') }
    const result = await sendExpect(ws, frame, ws, 'joined')
    assert.equal(result.slot, i)
    const controls = { t: 'controls', steer: i % 2 ? 1 : -1 }
    const echo = await sendExpect(
      ws,
      { t: 'msg', data: controls },
      tv,
      'message',
    )
    assert.equal(echo.slot, i)
    assert.deepEqual(echo.data, controls)
    const view = { t: 'view', epoch: 1, race: { tick: 12 } }
    assert.deepEqual(
      (await sendExpect(tv, { t: 'send', slot: i, data: view }, ws, 'message'))
        .data,
      view,
    )
    players.push({ ws, frame, ticket })
  }
  const extra = await open(pad)
  assert.equal(
    (await sendExpect(extra, joinFrame, extra, 'error')).code,
    'slot-taken',
  )
  const p3 = players[2]
  const lost = receive(tv, 'leave')
  p3.ws.close()
  assert.equal((await lost).slot, 3)
  const returned = await open(p3.ticket)
  assert.equal(
    (await sendExpect(returned, { ...p3.frame, slot: 3 }, returned, 'joined'))
      .slot,
    3,
  )
  tv.close()
  await once(tv, 'close')
  const resumed = await open(host)
  const state = await sendExpect(
    resumed,
    { ...create, hostToken, room },
    resumed,
    'created',
  )
  assert.equal(state.room, room)
  assert.equal(state.slots.filter((s) => s.connected).length, 4)
  await httpCall('/session', { body: login, status: 204 })
  console.log(
    'Four WSS controller sessions, snapshots, fifth refusal, seat recovery and host resume passed.',
  )
  for (const s of sockets) s.close()
}
async function browser() {
  // This optional Linux rehearsal uses a disposable NSS trust database.
  const db = join(dir, '.pki', 'nssdb')
  mkdirSync(db, { recursive: true })
  execFileSync('certutil', ['-N', '-d', 'sql:' + db, '--empty-password'])
  execFileSync('certutil', [
    '-A',
    '-d',
    'sql:' + db,
    '-n',
    'Family Kart local TLS',
    '-t',
    'C,,',
    '-i',
    join(dir, 'cert.pem'),
  ])
  const opts = {
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    env: {
      ...process.env,
      HOME: dir,
      XDG_CONFIG_HOME: join(dir, '.config'),
      EGL_PLATFORM: 'surfaceless',
      LIBGL_ALWAYS_SOFTWARE: '1',
      LP_NUM_THREADS: '2',
    },
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  }
  client = await chromium.launch(opts)
  driver = await chromium.launch(opts)
  const tv = await client.newPage({ viewport: { width: 640, height: 360 } })
  const phone = await driver.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 844, height: 390 },
  })
  await knowsDriver(phone)
  const errors = []
  for (const page of [tv, phone]) {
    page.setDefaultTimeout(60000)
    page.on('pageerror', (e) => errors.push(e.message))
  }
  await tv.goto(origin)
  await tv.fill('#key', hostKey)
  await tv.locator('button').click()
  await tv.locator('#demo:enabled').waitFor()
  await tv.goto(origin + '/host/?course=rosemary')
  await tv.locator('#demo:enabled').waitFor()
  const code = await tv
    .locator('#code', { hasText: /^[A-Z]{4}$/ })
    .textContent()
  await tv.locator('#manual').click()
  // The invitation arrives a moment after the room.
  const href = await tv.locator('#addr', { hasText: '#invite=' }).textContent()
  assert(href.startsWith(origin + '/pad/?room=' + code + '#invite='))
  const qr = renderSVG(href, { border: 2, ecc: 'M' })
  assert(
    await tv.locator('#qr').evaluate((el, text) => {
      const div = document.createElement('div')
      div.innerHTML = text
      return div.firstElementChild.isEqualNode(el.firstElementChild)
    }, qr),
  )
  await tv.locator('#close').click()
  const views = []
  phone.on('websocket', (ws) =>
    ws.on('framereceived', ({ payload }) => {
      if (String(payload).includes('"gpView"')) views.push(payload.length)
    }),
  )
  await phone.goto(href)
  await phone.locator('#ready').waitFor()
  assert.equal(phone.url(), origin + '/pad/?room=' + code)
  const phase = (page, name) =>
    page.waitForFunction((name) => document.body.dataset.phase === name, name, {
      polling: 100,
    })
  const live = (on) =>
    phone.waitForFunction(
      (on) =>
        document.querySelector('#controller').classList.contains('live') === on,
      on,
      { polling: 100 },
    )
  const start = async () => {
    await phone.locator('body[data-phase=lobby] #ready').tap({ force: true })
    await tv.locator('#start:enabled').click()
  }
  await start()

  // The phone reloads during the countdown. The start waits for it.
  await phase(tv, 'countdown')
  await phone.reload()
  await tv.locator('#warn', { hasText: 'Waiting for P1' }).waitFor()
  await Promise.all([phase(tv, 'race'), phase(phone, 'race')])
  assert(await tv.locator('#warn').isHidden())
  console.log('The start waited for a phone that dropped out.')

  // The TV shows one shared picture, so this phone shows its own kart.
  assert(await tv.locator('#broadcast').isVisible())
  await live(true)
  assert(await phone.locator('#chase').isVisible())

  // One long hitch is no reason to stop the race.
  await tv.evaluate(() => {
    const until = performance.now() + 2500
    while (performance.now() < until);
  })
  const tick = await tv.evaluate(() => familyKart.race().tick)
  await tv.waitForFunction((t) => familyKart.race().tick > t + 30, tick, {
    polling: 100,
  })
  assert.equal(await tv.evaluate(() => document.body.dataset.phase), 'race')
  if (process.env.E2E_OUT) {
    await tv.screenshot({ path: process.env.E2E_OUT + '/remote-tv.png' })
    await phone.screenshot({ path: process.env.E2E_OUT + '/remote-phone.png' })
  }

  // Whoever wants the controls alone keeps them in the next race.
  await phone.locator('#camera').tap()
  await live(false)
  await tv.evaluate(() => familyKart.finish())
  await phase(tv, 'results')
  await tv.getByRole('button', { name: 'Lobby', exact: true }).click()
  await start()
  await Promise.all([phase(tv, 'race'), phase(phone, 'race')])
  await phone.waitForTimeout(3000)
  await live(false)
  const mean = views.reduce((sum, n) => sum + n, 0) / views.length
  assert(views.length > 20 && mean < 2500, 'Snapshots must stay small')
  console.log(
    'Validated signed QR and ' +
      views.length +
      ' Grand Prix views of ' +
      Math.round(mean) +
      ' bytes on average.',
  )
  assert.deepEqual(errors, [])
  console.log(
    'Chromium private host login, invitation redemption, TV director and the race view on a phone passed.',
  )
}
try {
  launchTLS()
  await once(proxy, 'listening')
  origin = 'https://' + ip + ':' + proxy.address().port
  server = spawn(
    process.execPath,
    [process.env.KART_TEST_SERVER || 'dist/server.mjs'],
    {
      env: {
        ...process.env,
        PORT: String(backendPort),
        KART_PREVIEW: '0',
        KART_REMOTE_ORIGIN: origin,
        KART_HOST_KEY: hostKey,
      },
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  )
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Cannot start test server. Check E2E_PORT.')
    }),
  ])
  assert.equal(
    (await fetch('http://' + ip + ':' + backendPort + '/health')).status,
    403,
  )
  await protocol()
  if (process.argv.includes('--browser')) await browser()
  assert(
    requests.every((url) => !url.includes('invite') && !url.includes(hostKey)),
  )
  console.log('No secrets in request URLs. Local rehearsal finished.')
} finally {
  await Promise.all([client?.close(), driver?.close()])
  for (const s of sockets) s.terminate()
  server?.kill()
  proxy?.close()
  proxy?.closeAllConnections()
  rmSync(dir, { recursive: true, force: true })
}
