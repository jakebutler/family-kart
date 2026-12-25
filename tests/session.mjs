// Physical tests F1–F6 still need the actual four phones, Wi-Fi and screen.
// This test uses the built app, its LAN QR payload and real browser touch events.
// No simulation hooks, synthetic app state or clock speedups.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { renderSVG } from 'uqr'
import { knowsDriver } from './known-driver.mjs'

const port = Number(process.env.E2E_PORT ?? 3232)
assert(port > 1023 && port <= 65535, 'Use an unoccupied unprivileged E2E_PORT')
const local = 'http://127.0.0.1:' + port
const out = 'test-results/session'
const hostSize = { width: 840, height: 472 }
// Cloud browsers cannot always reach container IPs. Opt in on test laptops.
const useLAN = process.env.E2E_LAN === '1'
const failures = []
const pages = []
const steps = []
const start = Date.now()
// Keep timing diagnostics only. Reconnect tokens and message payloads stay private.
const stalls = []
let browser, padBrowser
const executablePath =
  process.env.CHROMIUM_PATH ||
  [
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find(existsSync)
const log = (description, details = {}) => {
  const seconds = (Date.now() - start) / 1000
  steps.push({ seconds, description, ...details })
  console.log(
    '[' + seconds.toFixed(1) + 's]',
    description,
    Object.keys(details).length ? JSON.stringify(details) : '',
  )
}
await mkdir(out, { recursive: true })
assert(existsSync('dist/server.mjs'), 'Run npm run build first')
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'pipe'],
})
server.stderr.on('data', (chunk) => process.stderr.write(chunk))
async function startServer() {
  // Wait for our own child to bind instead of accidentally testing a different process.
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(([code]) => {
      throw Error('Server exit ' + code + '. Check E2E_PORT.')
    }),
    wait(10000, undefined, { ref: false }).then(() => {
      throw Error('Server did not start')
    }),
  ])
  const health = await (await fetch(local + '/health')).json()
  assert.equal(health.app, 'Family Kart')
  const config = await (await fetch(local + '/config')).json()
  const lan = config.addresses[0]
    ? 'http://' + config.addresses[0] + ':' + port
    : local
  log('K01 • Health endpoint up', {
    build: health.version,
    mode: useLAN ? 'LAN' : 'loopback plus LAN QR validation',
  })
  return lan
}
async function pageFor(name, options, origins) {
  const context = await (name === 'tv' ? browser : padBrowser).newContext({
    acceptDownloads: true,
    ...options,
  })
  // Allow no requests to CDN fonts, cloud APIs, or other external dependencies.
  await context.route(/^https?:/, (route) => {
    if (origins.has(new URL(route.request().url()).origin))
      return route.continue()
    failures.push(name + ' attempted external request')
    return route.abort()
  })
  const page = await context.newPage()
  if (name !== 'tv') await knowsDriver(page)
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => {
    failures.push(name + ': ' + e.message)
    console.error(name, e.message)
  })
  page.on('crash', () => failures.push(name + ' crashed'))
  page.on('websocket', (ws) => {
    if (!origins.has(new URL(ws.url().replace(/^ws/, 'http')).origin))
      failures.push(name + ' opened external socket')
    let last
    ws.on(name === 'tv' ? 'framereceived' : 'framesent', () => {
      const now = Date.now()
      if (last && now - last >= 250)
        stalls.push({ name, ms: now - start, gapMs: now - last })
      last = now
    })
  })
  pages.push({ name, page })
  return page
}
async function phase(page, current, timeout = 12000) {
  await page
    .locator('body[data-phase="' + current + '"]')
    .waitFor({ state: 'attached', timeout: timeout * PATIENCE })
}
async function fullSeats(tv, n) {
  await tv.waitForFunction(
    // Seats that the computer fills look taken as well. Count the phones.
    (total) => document.querySelector('#count').textContent === total + ' / 4',
    n,
  )
}
async function point(page, id, i) {
  const control = page.locator('#' + id)
  await control.waitFor({ state: 'visible' })
  const box = await control.boundingBox()
  assert(box && box.width >= 56 && box.height >= 56, id + ' target too small')
  return { id: i + 1, x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
// A slow machine draws the TV once a second or so.
const PATIENCE = Number(process.env.E2E_PATIENCE ?? 1)
async function touch(page, ...ids) {
  const session = await page.context().newCDPSession(page)
  const pts = await Promise.all(ids.map((id, i) => point(page, id, i)))
  for (let i = 1; i <= pts.length; i++) {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: pts.slice(0, i),
    })
  }
  return async () => {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
    await session.detach()
  }
}
async function indicators(tv, expected) {
  await tv.waitForFunction(
    (exp) => {
      const list = Array.from(
        document.querySelectorAll('#views .indicator'),
        (i) => i.textContent.trim(),
      )
      return JSON.stringify(list) === JSON.stringify(exp)
    },
    expected,
    { polling: 50, timeout: 4000 * PATIENCE },
  )
}
async function dismissFifth(page, pattern) {
  await page.locator('#error').waitFor({ state: 'visible' })
  assert.match(await page.locator('#error').innerText(), pattern)
}
async function allReady(tv, pads) {
  await Promise.all(
    pads.map(async (p, i) => {
      await phase(p, 'lobby')
      await p.locator('body[data-ready="false"]').waitFor({ state: 'attached' })
      await p.locator('#ready').tap({ force: true })
      await tv.locator('#seat' + i + '.ready').waitFor()
    }),
  )
  assert(await tv.locator('#start').isEnabled(), 'Start race should be enabled')
}
async function startRound(tv, pads, round) {
  await allReady(tv, pads)
  await tv.locator('#start').click()
  await phase(tv, 'countdown')
  assert.equal(await tv.locator('#views .pane').count(), 4)
  for (const label of await tv.locator('.pane .distance').allTextContents())
    assert.match(label, /^0\s*\//, 'Stale distance after restart')
  for (const label of await tv.locator('.pane .over').allTextContents())
    assert.equal(label.trim(), '', 'Stale finish after restart')
  await phase(tv, 'race')
  await Promise.all(pads.map((p) => phase(p, 'race')))
  log('All four joined and ready, countdown completed, new race state', {
    round,
  })
}
async function finishRound(tv, round) {
  await tv.waitForFunction(() => document.body.dataset.phase !== 'race', null, {
    timeout: 105000 * PATIENCE,
    polling: 250,
  })
  assert.equal(
    await tv.locator('body').getAttribute('data-phase'),
    'results',
    'Race unexpectedly interrupted',
  )
  const rows = await tv.locator('#body .line').allInnerTexts()
  assert.equal(rows.length, 4)
  assert(!rows.some((x) => x.includes('DNF')), 'Every test driver must finish')
  for (let seat = 1; seat <= 4; seat++)
    assert.equal(
      rows.filter((x) => x.toLowerCase().includes('player ' + seat)).length,
      1,
    )
  const times = rows.map((row) => {
    const match = /(\d+):(\d{2})\.(\d{3})/.exec(row)
    assert(match, 'Missing finish time for ' + row)
    return Number(match[1]) * 60000 + Number(match[2]) * 1000 + Number(match[3])
  })
  assert.deepEqual(
    times,
    [...times].sort((a, b) => a - b),
    'Finishers listed out of order',
  )
  log('Four finish times recorded', { round, rows })
}
async function run() {
  const lan = await startServer()
  const origins = new Set([local, lan])
  // Headless Linux CI can render through Mesa more efficiently than SwiftShader.
  const mesa =
    process.platform === 'linux' &&
    !existsSync('/dev/dri') &&
    process.env.E2E_NATIVE !== '1'
  browser = await chromium.launch({
    env: mesa
      ? {
          ...process.env,
          EGL_PLATFORM: 'surfaceless',
          LIBGL_ALWAYS_SOFTWARE: '1',
          LP_NUM_THREADS: '2',
        }
      : process.env,
    executablePath,
    args: [
      ...(mesa
        ? ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist']
        : []),
      '--enable-unsafe-swiftshader',
      '--disable-gpu-compositing',
      '--disable-renderer-backgrounding',
      '--disable-background-timer-throttling',
    ],
  })
  // Keep phone background rendering independent from the host GPU process.
  padBrowser = await chromium.launch({
    executablePath,
    args: [
      '--disable-gpu',
      '--disable-renderer-backgrounding',
      '--disable-background-timer-throttling',
    ],
  })
  const tv = await pageFor('tv', { viewport: hostSize }, origins)
  // The short circuit, so that three whole races fit in one rehearsal.
  await tv.goto(local + '/host/?course=snow&quality=low')
  await phase(tv, 'lobby')
  await tv.waitForSelector('#qr svg')
  await tv.locator('#demo:enabled').waitFor()

  await tv.evaluate(() => {
    window.testTransitions = []
    window.testLongFrames = []
    let last = performance.now()
    function measure(now) {
      if (now - last >= 200)
        window.testLongFrames.push([Math.round(now), Math.round(now - last)])
      last = now
      requestAnimationFrame(measure)
    }
    requestAnimationFrame(measure)
    new MutationObserver(() =>
      window.testTransitions.push([
        performance.now().toFixed(1),
        document.body.dataset.phase,
      ]),
    ).observe(document.body, {
      attributes: true,
      attributeFilter: ['data-phase'],
    })
  })
  const room = await tv.locator('#code').innerText()
  assert.match(room, /^[A-Z]{4}$/)
  const phoneOrigin = useLAN ? lan : local
  const link = phoneOrigin + '/pad/?room=' + room
  const qr = renderSVG(lan + '/pad/?room=' + room, { border: 2, ecc: 'M' })
  assert(
    await tv.locator('#qr').evaluate((el, expected) => {
      const holder = document.createElement('div')
      holder.innerHTML = expected
      return el.firstElementChild.isEqualNode(holder.firstElementChild)
    }, qr),
    'QR code differs from local phone URL',
  )
  await tv.locator('#manual').click()
  assert.equal(await tv.locator('#addr').innerText(), lan + '/pad/')
  await tv.locator('#close').click()
  if (process.env.E2E_NATIVE !== '1') {
    await tv.locator('#stats').click()
    await tv.locator('#scale').selectOption({ label: '70%' })
    await tv.locator('#close').click()
  }
  const renderer = await tv.locator('#track').evaluate((canvas) => {
    const gl = canvas.getContext('webgl2')
    const debug = gl?.getExtension('WEBGL_debug_renderer_info')
    return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'WebGL2'
  })
  log('Host browser', {
    renderer,
    viewport: hostSize,
    scale: process.env.E2E_NATIVE === '1' ? 'native' : '70%',
  })
  const pads = []
  for (let i = 0; i < 5; i++) {
    const viewport =
      i === 1 ? { width: 390, height: 844 } : { width: 844, height: 390 }
    const p = await pageFor(
      'pad' + (i + 1),
      { hasTouch: true, isMobile: true, viewport },
      origins,
    )
    if (i === 3) {
      await p.goto(phoneOrigin + '/pad/')
      await p.locator('#room').fill(room)
      await p.locator('#join').tap()
    } else await p.goto(link)
    if (i < 4) {
      await phase(p, 'lobby')
      await fullSeats(tv, i + 1)
    }
    pads.push(p)
  }
  const challenger = pads.pop()
  await dismissFifth(challenger, /full/i)
  assert(await tv.locator('#start').isDisabled())
  await fullSeats(tv, 4)
  await pads[1].screenshot({ path: out + '/rotation-lock.png' })
  log(
    'K04 • Three room links and one manual entry, four isolated storage contexts. Extra player rejected.',
  )
  await startRound(tv, pads, 1)
  const ids = await Promise.all(
    pads.map((p) => p.locator('#seat').textContent()),
  )
  assert.equal(new Set(ids).size, 4)
  const up1 = await touch(pads[0], 'right')
  const up2 = await touch(pads[1], 'left')
  const up3 = await touch(pads[2], 'right', 'brake')
  await indicators(tv, ['▶', '◀', 'BRAKE', ''])
  await Promise.all([up1(), up2(), up3()])
  await indicators(tv, ['', '', '', ''])
  log(
    'K04 • Independent simultaneous steering, two-thumb brake precedence and release',
  )
  await touch(pads[2], 'left')
  await indicators(tv, ['', '', '◀', ''])
  await pads[2].goto('about:blank')
  await phase(tv, 'pause', 4000)
  const frozen = await tv.locator('.pane .distance').allInnerTexts()
  const resume = tv.getByRole('button', { name: 'Resume', exact: true })
  await challenger.goto(link)
  await dismissFifth(challenger, /others are driving|reserved|full/i)
  assert(await resume.isDisabled(), 'Cannot resume with original driver absent')
  assert.deepEqual(await tv.locator('.pane .distance').allInnerTexts(), frozen)
  await pads[2].goto(link)
  await phase(pads[2], 'pause')
  assert.equal(
    await pads[2].locator('#seat').textContent(),
    ids[2],
    'Original driver should recover the same kart',
  )
  await pads[2].locator('#ready').tap({ force: true })
  await resume.click()
  await phase(tv, 'race')
  await phase(pads[2], 'race')
  await indicators(tv, ['', '', '', ''])
  log(
    'K04 • Drop while steering froze the race. Intruder rejected. Original driver resumed same seat with neutral controls.',
  )
  const release = await touch(pads[3], 'brake')
  await indicators(tv, ['', '', '', 'BRAKE'])
  await tv.waitForFunction(
    () => {
      const d = Array.from(
        document.querySelectorAll('.pane .distance'),
        (node) => parseInt(node.textContent, 10),
      )
      return d.length === 4 && d[1] - d[3] >= 160
    },
    null,
    { timeout: 35000 * PATIENCE, polling: 100 },
  )
  const distances = await tv.locator('.pane .distance').allInnerTexts()
  const panels = await tv.locator('.pane').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect()
      return [r.left < innerWidth / 2, r.top < innerHeight / 2]
    }),
  )
  assert.deepEqual(
    panels,
    [
      [true, true],
      [false, true],
      [true, false],
      [false, false],
    ],
    'All four seats must keep separate quadrants',
  )
  await tv.screenshot({ path: out + '/half-lap.png' })
  await release()
  log(
    'K03 • Held one kart half a lap behind. Four distinct viewports retained.',
    { distances },
  )
  await finishRound(tv, 1)
  for (const round of [2, 3]) {
    const time = Date.now()
    await tv.getByRole('button', { name: 'Race again', exact: true }).click()
    await startRound(tv, pads, round)
    assert(Date.now() - time < 30000, 'Rematch took more than 30 seconds')
    assert.deepEqual(
      await Promise.all(pads.map((p) => p.locator('#seat').textContent())),
      ids,
    )
    await finishRound(tv, round)
  }
  await tv.screenshot({ path: out + '/finish.png' })
  await tv.getByRole('button', { name: 'Lobby', exact: true }).click()
  await phase(tv, 'lobby')
  await tv.locator('#stats').click()
  const download = tv.waitForEvent('download')
  await tv.locator('#save').click()
  const file = out + '/metrics.json'
  await (await download).saveAs(file)
  const metrics = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(metrics.races, 3)
  assert.equal(metrics.drops, 1, 'Only the deliberate loss is expected')
  assert(metrics.frames > 0 && metrics.intervals.length === metrics.frames)
  assert(metrics.events.some((e) => e.event === 'pause'))
  assert.deepEqual(failures, [])
  log('K05 • Browser rehearsal complete. Physical F1–F6 remain unmeasured.', {
    rounds: metrics.races,
    drops: metrics.drops,
    frames: metrics.frames,
    activeSeconds: metrics.activeSeconds,
    p95ms: metrics.p95ms,
  })
}
try {
  await run()
} catch (error) {
  failures.push(error.message)
  console.error(
    'Recent gaps in browser socket traffic over 250ms',
    stalls.slice(-10),
  )
  for (const { page, name } of pages) {
    try {
      if (name === 'tv') {
        console.error(
          'Transitions before failure',
          await page.evaluate(() => ({
            transitions: window.testTransitions,
            lastLongFrames: window.testLongFrames.slice(-10),
          })),
        )
      }
      await page.screenshot({
        path: out + '/' + name + '-failure.png',
        timeout: 4000 * PATIENCE,
      })
      console.error(
        name,
        (await page.locator('body').innerText({ timeout: 2000 })).slice(0, 600),
      )
    } catch {}
  }
  throw error
} finally {
  await writeFile(
    out + '/summary.json',
    JSON.stringify(
      {
        test: 'Headless Chromium browser rehearsal. Physical F1–F6 not run.',
        steps,
        stalls,
        failures,
      },
      null,
      2,
    ),
  )
  await Promise.all([browser?.close(), padBrowser?.close()])
  server.kill()
}
