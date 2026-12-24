// A keyboard racer acts on the visible HUD. No simulation state access,
// clock changes or shortcuts. Set FULL_TOUR=1 for two full solo laps.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

// A slow machine may take several times as long.
const PATIENCE = Number(process.env.E2E_PATIENCE ?? 1)
const out = 'test-results/roadtrip'
await mkdir(out, { recursive: true })
const port = Number(process.env.E2E_PORT || 3386)
const local = 'http://127.0.0.1:' + port + '/host/'
const full = process.env.FULL_TOUR === '1'
const server = spawn(process.execPath, ['dist/server.mjs'], {
  env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
})
await once(server.stdout, 'data')
const software = process.platform === 'linux' && !existsSync('/dev/dri')
const b = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  env: software
    ? {
        ...process.env,
        EGL_PLATFORM: 'surfaceless',
        LIBGL_ALWAYS_SOFTWARE: '1',
        LP_NUM_THREADS: '2',
      }
    : process.env,
  args: software
    ? [
        '--use-gl=angle',
        '--use-angle=gl-egl',
        '--ignore-gpu-blocklist',
        '--disable-gpu-compositing',
      ]
    : [],
})
const page = await b.newPage({ viewport: { width: 960, height: 540 } })
page.setDefaultTimeout(30000 * PATIENCE)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const grab = async (name) => {
  await page.waitForTimeout(280)
  await page.screenshot({ path: out + '/' + name + '.jpg', quality: 93 })
}
const wait = (phase) =>
  page.locator('body[data-phase=' + phase + ']').waitFor({ state: 'attached' })
try {
  await page.goto(local + '?course=longbeach')
  await page.locator('#demo:enabled').waitFor()
  await grab('lobby')
  await page.click('#trip')
  assert.equal(await page.locator('#journey .destination').count(), 6)
  await grab('empty')
  await page.click('#tripClose')
  if (software) {
    await page.click('#stats')
    await page.locator('#scale').selectOption({ label: '70%' })
    await page.click('#close')
  }
  await page.click('#single')
  await page.click('#soloDriver3')
  await page.click('#easy')
  await grab('picker')
  await page.click('#apply')
  await wait('countdown')
  await grab('grid')
  async function drive(name) {
    await wait('race')
    assert.equal(await page.locator('#views .pane').count(), 1)
    const pane = page.locator('#pane0')
    await pane.waitFor()
    await page.waitForTimeout(2100)
    await page.keyboard.down('ArrowLeft')
    await page.waitForTimeout(320)
    await page.keyboard.up('ArrowLeft')
    await grab(name + '-launch')
    await page.keyboard.press('s')
    assert.equal(await page.locator('#views .pane').count(), 4)
    await page.keyboard.press('s')
    if (!full) return
    let count = 0,
      screenshot = 0,
      last = ''
    const start = Date.now()
    while (Date.now() - start < 380000) {
      const hud = await page.evaluate(() => {
        const pane = document.getElementById('pane0')
        const turn = pane.querySelector('.turnhint')
        return {
          phase: document.body.dataset.phase,
          way: turn.dataset.way,
          state: turn.dataset.state,
          prize: pane.querySelector('.prize').textContent,
          distance: parseInt(pane.querySelector('.distance').textContent),
        }
      })
      if (hud.phase !== 'race') break
      const key =
        hud.state === 'turn'
          ? hud.way === 'left'
            ? 'ArrowLeft'
            : 'ArrowRight'
          : ''
      if (key !== last) {
        if (last) await page.keyboard.up(last)
        if (key) await page.keyboard.down(key)
        last = key
      }
      if (/Dash|Swap|Catch-up/.test(hud.prize)) await page.keyboard.press('x')
      if (hud.distance > screenshot * 300 + 100) {
        console.log(name, hud.distance, hud.prize)
        await grab(name + '-' + screenshot++)
      }
      await page.waitForTimeout(115)
      count++
    }
    if (last) await page.keyboard.up(last)
    await wait('results')
    console.log(
      name,
      'finished',
      count,
      'HUD samples',
      await page.locator('#body').innerText(),
    )
    assert.equal(await page.locator('.line', { hasText: 'CPU' }).count(), 3)
    await grab(name + '-scores')
    await page.click('#tripReview')
    const done = name === 'row' ? 1 : 2
    assert.equal(await page.locator('#journey .visited').count(), done)
    await grab(name + '-stamps')
    const download = page.waitForEvent('download')
    await page.click('#keepsake')
    const file = out + '/' + name + '-souvenir.png'
    await (await download).saveAs(file)
    const png = await readFile(file)
    assert.equal(png.readUInt32BE(16), 1800)
    assert.equal(png.readUInt32BE(20), 1200)
    await page.click('#tripClose')
  }
  await drive('row')
  if (full) {
    await page.getByRole('button', { name: 'Difficulty', exact: true }).click()
    await page.click('#normal')
    await page.click('#snoqualmie')
    await page.click('#apply')
    await drive('woods')
    await page.reload()
    await page.waitForSelector('#trip:enabled')
    assert.match(await page.locator('#miles').innerText(), /2 \/ 6/)
    await page.click('#single')
    assert.equal(
      await page.locator('#normal').getAttribute('aria-pressed'),
      'true',
    )
  } else await page.keyboard.press('Escape')
  assert.deepEqual(errors, [])
  console.log(
    'PASS keyboard solo',
    full
      ? 'two laps, both stamps, postcard downloads and reload'
      : 'start, driver selection, steering and four-view switch',
  )
} catch (e) {
  console.log('page errors', errors)
  await grab('problem')
  throw e
} finally {
  await b.close()
  server.kill()
}
