// Built-host rehearsal for Snoqualmie Falls GP: keyboard solo, then a phone pad.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium, webkit } from 'playwright'

const port = Number(process.env.E2E_PORT ?? 3241)
assert(port > 1023 && port <= 65535)
const url = 'http://127.0.0.1:' + port
const out = 'test-results/gp-live'
const executablePath =
  process.env.CHROMIUM_PATH ||
  [
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find(existsSync)

await mkdir(out, { recursive: true })
assert(existsSync('dist/server.mjs'), 'Run npm run build first')
const errors = []
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const browsers = []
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
  const browser = await chromium.launch({
    executablePath,
    args: [
      '--enable-unsafe-swiftshader',
      '--disable-gpu-compositing',
      '--disable-renderer-backgrounding',
      '--disable-background-timer-throttling',
    ],
  })
  browsers.push(browser)
  const tv = await browser.newPage({ viewport: { width: 960, height: 540 } })
  tv.setDefaultTimeout(20000)
  tv.on('pageerror', (error) => errors.push(error.message))
  tv.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await tv.goto(url + '/host/')
  await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
  await tv.click('#single')
  await tv.locator('#falls').waitFor()
  await tv.click('#falls')
  await tv.click('#apply')
  await tv.locator('body[data-phase=countdown] #game').waitFor()
  await wait(700)
  await tv.screenshot({ path: out + '/countdown.png' })
  await tv.locator('body[data-phase=race] #game').waitFor({ timeout: 12000 })
  await wait(800)
  const before = await tv.evaluate(() => {
    const race = window.familyKart.race()
    const kart = race.gp?.karts.find((k) => k.seat === 0)
    return {
      s: race.karts.find((k) => k.seat === 0)?.s ?? -4,
      wrapS: kart?.wrapS ?? 0,
      z: kart?.z ?? 0,
    }
  })
  const helped = () =>
    tv.evaluate(() => !!window.familyKart.race().gp.assists?.[0])
  assert.equal(await helped(), false)
  await tv.keyboard.press('h')
  await tv.waitForFunction(() => window.familyKart.race().gp.assists[0])
  await tv.locator('#gpCoach', { hasText: 'Steering help is on' }).waitFor()
  await tv.keyboard.press('h')
  await tv.waitForFunction(() => !window.familyKart.race().gp.assists[0])
  await tv.keyboard.down('ArrowUp')
  await wait(2500)
  await tv.screenshot({ path: out + '/race.png' })
  await tv.keyboard.down('ArrowRight')
  await wait(350)
  await tv.keyboard.up('ArrowRight')
  await tv.keyboard.down('Space')
  await wait(700)
  await tv.keyboard.up('Space')
  let peak = 0
  for (let i = 0; i < 15; i++) {
    await wait(1000)
    peak = Math.max(
      peak,
      await tv.evaluate(() => {
        const kart = window.familyKart
          .race()
          .gp?.karts.find((k) => k.seat === 0)
        return kart ? Math.hypot(kart.vx, kart.vz) : 0
      }),
    )
  }
  const hud = await tv.locator('#pane0').innerText()
  await tv.screenshot({ path: out + '/hud.png' })
  const after = await tv.evaluate(() => {
    const race = window.familyKart.race()
    const kart = race.gp?.karts.find((k) => k.seat === 0)
    return {
      s: race.karts.find((k) => k.seat === 0)?.s ?? -4,
      wrapS: kart?.wrapS ?? 0,
      lap: kart?.lap ?? 0,
      z: kart?.z ?? 0,
      v: kart ? Math.hypot(kart.vx, kart.vz) : 0,
    }
  })
  await tv.keyboard.up('ArrowUp')
  assert(
    after.s > before.s + 8 ||
      after.wrapS > before.wrapS + 8 ||
      after.z > before.z + 8,
    'kart progress should increase: ' + JSON.stringify({ before, after }),
  )
  assert(peak > 2, 'kart should be moving, peak v=' + peak)
  assert.match(hud, /LAP|1st|2nd|3rd|4th/)
  // Use a fixed pickup outcome to exercise the real render + controller loop.
  const giveAcorn = () =>
    tv.evaluate(() => {
      const k = window.familyKart.race().gp.karts.find((k) => k.seat === 0)
      Object.assign(k, {
        item: 'acorn',
        itemCount: 1,
        rouletteTicks: 0,
        coins: 4,
        trail: false,
      })
    })
  await giveAcorn()
  await tv
    .locator('#pane0 .gp-item.held .gp-item-name', { hasText: 'Acorn' })
    .waitFor()
  assert.match(await tv.locator('#pane0 .gp-item-hint').innerText(), /X to use/)
  assert.equal(await tv.locator('#pane0 .gp-coin-n').innerText(), '4')
  await tv.screenshot({ path: out + '/item.png' })
  await tv.keyboard.press('x')
  await tv.waitForFunction(
    () => document.querySelector('#pane0 .gp-coin-n')?.textContent === '6',
  )
  await tv.keyboard.press('t')
  const grip = tv.locator('#gpTune [data-k=gripRoad]')
  await grip.waitFor()
  const gripBefore = await tv.evaluate(
    () => window.familyKart.race().gp.karts[0].stats.grip,
  )
  await grip.click({ position: { x: 5, y: 6 } })
  const value = await grip.inputValue()
  assert.notEqual(
    await tv.evaluate(() => window.familyKart.race().gp.karts[0].stats.grip),
    gripBefore,
  )
  await tv.screenshot({ path: out + '/tune.png' })
  await tv.keyboard.press('t')
  await tv.locator('#gpTune').waitFor({ state: 'detached' })
  await tv.keyboard.press('t')
  assert.equal(await grip.inputValue(), value)
  await tv.click('#gpRestart')
  await tv.locator('body[data-phase=countdown] #game').waitFor()
  assert.equal(
    await tv.evaluate(() => window.familyKart.race().gp.tune.gripRoad),
    Number(value),
  )
  await tv.keyboard.press('Escape')
  await tv.locator('body[data-phase=lobby] #chooser:enabled').waitFor()
  await tv.click('#chooser')
  await tv.locator('#race').click()
  await tv.locator('#falls').click()
  await tv.click('#apply')
  await tv.locator('#course', { hasText: 'Snoqualmie Falls' }).waitFor()
  const code = await tv.locator('#code').innerText()
  const phoneBrowser = process.env.WEBKIT_PAD
    ? await webkit.launch()
    : await chromium.launch({
        executablePath,
        args: ['--enable-unsafe-swiftshader', '--disable-gpu-compositing'],
      })
  browsers.push(phoneBrowser)
  const phone = await phoneBrowser.newPage({
    viewport: { width: 740, height: 360 },
    isMobile: true,
    hasTouch: true,
  })
  const packets = []
  phone.on('websocket', (ws) =>
    ws.on('framesent', ({ payload }) => {
      try {
        const m = JSON.parse(payload).data
        if (m?.t === 'controls') packets.push(m)
      } catch {}
    }),
  )
  phone.on('pageerror', (error) => errors.push('pad ' + error.message))
  await phone.goto(url + '/pad/?room=' + code)
  await phone.locator('#ready').waitFor()
  await phone.locator('#controller.gp').waitFor()
  await phone.locator('#autoGas').waitFor()
  await phone.locator('#steerHelpOn').check()
  await phone.screenshot({ path: out + '/pad-lobby.png' })
  await phone.locator('#ready').tap()
  await tv.locator('#start:enabled').click()
  await tv.locator('body[data-phase=race] #game').waitFor({ timeout: 12000 })
  await phone.locator('#gas').waitFor()
  await phone.locator('#gpDrift').waitFor()
  await phone.screenshot({ path: out + '/pad-race.png' })
  await tv.waitForFunction(() => window.familyKart.race().gp.assists[0])
  await giveAcorn()
  await phone.locator('#gpItemName', { hasText: 'Acorn' }).waitFor()
  assert.equal(await phone.locator('#gpCoinN').innerText(), '4')
  assert.match(await tv.locator('#pane0 .gp-item-hint').innerText(), /ITEM/)
  await phone.screenshot({ path: out + '/pad-item.png' })
  await phone.locator('#item').tap()
  await phone.waitForFunction(
    () => document.getElementById('gpCoinN')?.textContent === '6',
  )
  const stick = await phone.locator('#stick').boundingBox()
  assert(stick)
  for (const y of [0.17, 0.83]) {
    await phone.touchscreen.tap(
      stick.x + stick.width / 2,
      stick.y + stick.height * y,
    )
  }
  await phone.touchscreen.tap(
    stick.x + stick.width * 0.86,
    stick.y + stick.height / 2,
  )
  const gas = phone.locator('#gas')
  const drift = phone.locator('#gpDrift')
  const gasBox = await gas.boundingBox()
  const driftBox = await drift.boundingBox()
  assert(gasBox && driftBox)
  await phone.touchscreen.tap(
    gasBox.x + gasBox.width / 2,
    gasBox.y + gasBox.height / 2,
  )
  await wait(200)
  await phone.dispatchEvent('#gas', 'pointerdown', { button: 0, pointerId: 1 })
  await phone.dispatchEvent('#gpDrift', 'pointerdown', {
    button: 0,
    pointerId: 2,
  })
  await wait(400)
  assert(
    packets.some((m) => m.pitch > 0.4 && m.climb),
    'up should climb',
  )
  assert(
    packets.some((m) => m.pitch < -0.4 && !m.brake),
    'down should dive without braking',
  )
  assert(
    packets.some((m) => m.steer === 1 && !m.pitch),
    'right should steer',
  )
  assert.equal(await phone.evaluate(() => window.visualViewport.scale), 1)
  const sent = packets.filter((m) => m.gas || m.drift)
  assert(sent.length, 'GP pad should send gas/drift')
  assert(
    sent.some((m) => m.drift && m.gas),
    'Drift hold should imply gas',
  )
  assert.deepEqual(errors, [])
  console.log('GP live keyboard + pad rehearsal passed. Screenshots in ' + out)
} catch (error) {
  console.error(errors)
  throw error
} finally {
  await Promise.all(browsers.map((b) => b.close()))
  server.kill()
}
