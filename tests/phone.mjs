// Run after npm run build. Two WebGL processes can be expensive on software
// renderers, so run this separately from the four-player rehearsal.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'
import { knowsDriver } from './known-driver.mjs'

export async function rehearse(name, query, test) {
  const port = Number(process.env.E2E_PORT ?? 3233)
  assert(port > 1023 && port <= 65535)
  const url = 'http://127.0.0.1:' + port
  const out = 'test-results/' + name
  const executablePath =
    process.env.CHROMIUM_PATH ||
    [
      '/usr/bin/chromium',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ].find(existsSync)
  const browsers = [],
    errors = []
  const pages = []
  const mesa =
    process.platform === 'linux' &&
    !existsSync('/dev/dri') &&
    process.env.E2E_NATIVE !== '1'
  async function open(width, height, isMobile = false) {
    const browser = await chromium.launch({
      executablePath,
      env: mesa
        ? {
            ...process.env,
            EGL_PLATFORM: 'surfaceless',
            LIBGL_ALWAYS_SOFTWARE: '1',
            LP_NUM_THREADS: '2',
          }
        : process.env,
      args: [
        '--enable-unsafe-swiftshader',
        ...(mesa
          ? ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist']
          : []),
        '--disable-gpu-compositing',
        '--disable-renderer-backgrounding',
        '--disable-background-timer-throttling',
      ],
    })
    browsers.push(browser)
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile,
      hasTouch: isMobile,
    })
    if (isMobile) await knowsDriver(page)
    page.setDefaultTimeout(15000 * Number(process.env.E2E_PATIENCE ?? 1))
    page.on('pageerror', (error) => errors.push(error.message))
    pages.push(page)
    return page
  }

  await mkdir(out, { recursive: true })
  assert(existsSync('dist/server.mjs'), 'Run npm run build first')
  const server = spawn(process.execPath, ['dist/server.mjs'], {
    env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  try {
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(() => {
        throw Error('Check E2E_PORT')
      }),
      wait(10000, null, { ref: false }).then(() => {
        throw Error('Startup timed out')
      }),
    ])
    const tv = await open(752, 423)
    // These rehearsals drive the short circuits, which gp=0 brings back.
    await tv.goto(url + '/host/?gp=0&' + query)
    await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
    if (mesa) {
      await tv.locator('#stats').click()
      await tv.locator('#scale').selectOption({ label: '70%' })
      await tv.locator('#close').click()
    }
    const code = await tv.locator('#code').innerText()
    assert.match(code, /^[A-Z]{4}$/)
    const phone = await open(640, 288, true)
    const controls = []
    phone.on('websocket', (ws) =>
      ws.on('framesent', ({ payload }) => {
        const m = JSON.parse(payload).data
        if (m?.t === 'controls') controls.push(m)
      }),
    )
    await phone.goto(url + '/pad/?room=' + code)
    await test({ tv, phone, out, controls })
    assert.deepEqual(errors, [])
    console.log(name + ' rehearsal passed. Screenshots in ' + out)
  } catch (error) {
    for (const page of pages) {
      console.error(
        (await page.locator('body').innerText({ timeout: 2000 })).slice(0, 450),
      )
    }
    if (errors.length) console.error(errors)
    throw error
  } finally {
    await Promise.all(browsers.map((b) => b.close()))
    server.kill()
  }
}
