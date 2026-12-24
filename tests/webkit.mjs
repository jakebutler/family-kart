// A Chromium TV and four mobile WebKit contexts. Linux WebKit is useful
// compatibility coverage, but can't reproduce iPhone system gestures or Wi-Fi.
import { chromium, webkit, devices } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { knowsDriver } from './known-driver.mjs'
async function monitor(page, name) {
  if (!process.env.DEBUG_PHASE) return
  page.on('console', (m) => console.log(name, m.text().slice(0, 140)))
  await page.addInitScript(() => {
    let prev
    let lastFrame = performance.now()
    function frame() {
      const now = performance.now()
      if (now - lastFrame > 225)
        console.log('Frame gap', Math.round(now - lastFrame), Math.round(now))
      lastFrame = now
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
    new MutationObserver(() => {
      const next = document.body?.dataset.phase
      if (next !== prev) {
        prev = next
        console.log(
          'phase',
          next,
          Math.round(performance.now()),
          document.getElementById('why')?.textContent,
        )
      }
    }).observe(document, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-phase'],
    })
  })
}
const port = Number(process.env.E2E_PORT || 3236)
const url = 'http://127.0.0.1:' + port
const out = 'test-results/webkit'
await mkdir(out, { recursive: true })
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, KART_PREVIEW: '0', PORT: String(port) },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let host, pads
const failures = []
// A slow machine may take its time: E2E_PATIENCE=4 waits four times as long.
const PATIENCE = Number(process.env.E2E_PATIENCE ?? 1)
const steps = []
const log = (t) => {
  console.log(t)
  steps.push(t)
}
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('Cannot start test server')
    }),
  ])
  const mesa = process.platform === 'linux' && !existsSync('/dev/dri')
  host = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      [
        '/usr/bin/chromium',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      ].find(existsSync),
    env: mesa
      ? {
          ...process.env,
          EGL_PLATFORM: 'surfaceless',
          LIBGL_ALWAYS_SOFTWARE: '1',
          LP_NUM_THREADS: '2',
        }
      : process.env,
    args: mesa
      ? [
          '--use-gl=angle',
          '--use-angle=gl-egl',
          '--ignore-gpu-blocklist',
          '--enable-unsafe-swiftshader',
          '--disable-renderer-backgrounding',
          '--disable-background-timer-throttling',
          '--disable-dev-shm-usage',
        ]
      : [],
  })
  pads = await webkit.launch({
    env: mesa
      ? {
          ...process.env,
          LP_NUM_THREADS: '1',
          WEBKIT_DISABLE_DMABUF_RENDERER: '1',
        }
      : process.env,
    executablePath: process.env.WEBKIT_PATH,
  })
  const tv = await host.newPage({ viewport: { width: 840, height: 472 } })
  tv.on('pageerror', (e) => failures.push(e.message))
  await monitor(tv, 'tv')
  // The short circuit still has two arrows and a brake to hold.
  await tv.goto(url + '/host/?course=snow&quality=low')
  await tv.locator('#demo:enabled').waitFor()
  await tv.locator('#stats').click()
  await tv.locator('#scale').selectOption({ label: '70%' })
  await tv.locator('#close').click()
  const code = await tv.locator('#code').textContent()
  log('TV ready, WebKit ' + pads.version())
  const phones = []
  for (const [index, model] of [
    'iPhone 13',
    'iPhone SE',
    'iPhone 14 Pro Max',
    'iPhone 12',
  ].entries()) {
    const device = devices[model]
    const { width, height } = device.viewport
    const p = await pads.newPage({
      ...device,
      viewport: index % 2 ? { width: height, height: width } : device.viewport,
      deviceScaleFactor: 1,
    })
    p.on('pageerror', (e) => failures.push(e.message))
    p.setDefaultTimeout(20000 * PATIENCE)
    await knowsDriver(p)
    await monitor(p, 'p' + index)
    if (process.env.DEBUG_PHASE) {
      let last = 0
      p.on('websocket', (ws) =>
        ws.on('framesent', ({ payload }) => {
          const m = JSON.parse(payload)
          if (m.data?.t === 'controls') {
            const now = Date.now()
            if (now - last > 230)
              console.log(index, 'Gap', now - last, m.data.seq, m.data.epoch)
            last = now
          }
        }),
      )
    }
    await p.goto(url + '/pad/?room=' + code)
    await p.locator('#ready').waitFor()
    assert.equal(
      await p.locator('#seat').textContent(),
      'Player ' + (index + 1),
    )
    for (const b of ['left', 'right', 'brake']) {
      const size = await p.locator('#' + b).boundingBox()
      assert(size.width >= 56 && size.height >= 56, 'control too small')
    }
    await p.locator('#ready').tap({ force: true })
    await tv.locator('#seat' + index + '.ready').waitFor()
    await p.screenshot({ path: out + '/pad' + index + '.png' })
    log('P' + (index + 1) + ' ' + model + ' emulated viewport ready')
    phones.push(p)
  }
  // With four phones ready the race starts by itself.
  await tv.locator('body[data-phase=race]').waitFor({ state: 'attached' })
  console.log(
    'Host started',
    await tv.locator('body').getAttribute('data-phase'),
  )
  await Promise.all(
    phones.map((p) => p.locator('body[data-phase=race] #left').waitFor()),
  )
  // Wait until all four phones have acknowledged the new race epoch
  // before testing sustained input. The GO overlay precedes this barrier.
  await tv.waitForFunction(
    () =>
      document.body.dataset.phase === 'race' &&
      Array.from(document.querySelectorAll('#views .distance')).filter(
        (n) => parseInt(n.textContent, 10) > 0,
      ).length === 4,
    null,
    { timeout: 4000 * PATIENCE },
  )
  const press = async (p, selector) => {
    const b = await p.locator('#' + selector).boundingBox()
    if (process.env.DEBUG_PHASE) {
      const target = await p.evaluate(
        ({ x, y, width, height }) =>
          document
            .elementFromPoint(x + width / 2, y + height / 2)
            ?.closest('button')?.id,
        b,
      )
      log(selector + ' targets ' + target)
    }
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
    await p.mouse.down()
  }
  await Promise.all(
    phones.map((p, i) => press(p, ['left', 'brake', 'right', 'left'][i])),
  )
  if (process.env.DEBUG_PHASE) {
    log(
      'Held controls ' +
        (
          await Promise.all(
            phones.map((p) =>
              p
                .locator('.held')
                .evaluateAll((els) => els.map((el) => el.id).join(',')),
            ),
          )
        ).join('/'),
    )
  }
  await tv.waitForFunction(
    () =>
      [...document.querySelectorAll('#views .indicator')]
        .map((n) => n.textContent)
        .join('/') === '◀/BRAKE/▶/◀',
    null,
    { timeout: 3500 * PATIENCE },
  )
  await tv.screenshot({ path: out + '/race.png' })
  log('Four independent simultaneous pointer holds mapped to correct displays')
  await phones[1].reload()
  await tv
    .locator('body[data-phase=pause]')
    .waitFor({ state: 'attached', timeout: 5000 * PATIENCE })
  await Promise.all(phones.map((p) => p.mouse.up()))
  const p2 = phones[1]
  await p2.locator('#ready').waitFor()
  assert.equal(await p2.locator('#seat').textContent(), 'Player 2')
  await p2.locator('#ready').tap({ force: true })
  await tv.getByRole('button', { name: 'Resume' }).click()
  await tv.locator('body[data-phase=race]').waitFor({ state: 'attached' })
  assert.deepEqual(await tv.locator('.indicator').allTextContents(), [
    '',
    '',
    '',
    '',
  ])
  log('WebKit reloaded while braking, returned as P2, neutral on resume')
  await tv
    .locator('body[data-phase=results]')
    .waitFor({ state: 'attached', timeout: 45000 * PATIENCE })
  assert.equal(await tv.locator('#body .line').count(), 4)
  log('Four finishers')
  assert.deepEqual(failures, [])
} catch (e) {
  failures.push(e.message)
  throw e
} finally {
  await writeFile(
    out + '/summary.json',
    JSON.stringify({ steps, failures }, null, 2),
  )
  await Promise.all([pads?.close(), host?.close()])
  server.kill()
}
