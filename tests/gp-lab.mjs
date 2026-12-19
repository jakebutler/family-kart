import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const folder = 'test-results/gp-lab'
await mkdir(folder, { recursive: true })
const html = resolve('test-results/gp-lab/GP-Lab.html')
const built = spawnSync('node', ['tools/gp-lab.mjs', html], {
  stdio: 'inherit',
})
assert.equal(built.status, 0)

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
})

const shots = [
  ['start', 'Start and depot'],
  ['hairpin', 'Depot hairpin'],
  ['timber', 'Timber run'],
  ['ramp', 'Creek log ramp'],
  ['bridge', 'Timber bridge'],
  ['switchback', 'Falls switchback'],
  ['launch', 'Glider launch'],
  ['falls', 'Mid-glide Snoqualmie Falls'],
  ['water', 'Plunge pool underwater'],
  ['mill', 'Mill pond rise'],
  ['home', 'Home stretch arch'],
  ['orbit', 'Orbit overview'],
  ['grid0', 'Grid countdown seat 0'],
  ['grid1', 'Grid countdown seat 1'],
  ['grid2', 'Grid countdown seat 2'],
  ['grid3', 'Grid countdown seat 3'],
  ['pass', 'Close pass'],
]

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text())
    }
  })
  const url = pathToFileURL(html).href
  await page.goto(url + '?shot=chase&pause=1')
  await page.waitForFunction(() => window.gpLab?.ready, null, {
    timeout: 20000,
  })
  await page.waitForTimeout(400)

  async function blank() {
    return page.evaluate(() => {
      const c = document.getElementById('screen')
      const gl = c.getContext('webgl2') || c.getContext('webgl')
      if (!gl) return true
      const w = Math.min(64, c.width)
      const h = Math.min(64, c.height)
      const buf = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf)
      let lit = 0
      for (let i = 0; i < buf.length; i += 4)
        if (buf[i] + buf[i + 1] + buf[i + 2] > 24) lit++
      return lit < 20
    })
  }

  for (const [id, label] of shots) {
    await page.evaluate((shot) => {
      window.gpLab.setShot(shot)
      window.gpLab.pause()
    }, id)
    await page.waitForTimeout(id === 'pass' ? 500 : 250)
    await page.screenshot({ path: `${folder}/${id}.png` })
    assert.equal(await blank(), false, label + ' canvas is blank')
    console.log('shot', id, label)
  }

  await page.evaluate(() => {
    window.gpLab.setShot('chase')
    window.gpLab.jump(900)
  })
  await page.waitForTimeout(800)
  await page.screenshot({ path: `${folder}/chase-mid.png` })
  assert.equal(await blank(), false, 'chase canvas is blank')

  const frames = await page.evaluate(async () => {
    const samples = []
    let last = performance.now()
    await new Promise((resolve) => {
      const step = (now) => {
        samples.push(now - last)
        last = now
        if (samples.length >= 120) resolve()
        else requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length
    return { avg, stats: window.gpLab.stats() }
  })
  console.log(
    'chase avg frame ms',
    frames.avg.toFixed(2),
    'draws',
    frames.stats.calls,
    'tris',
    frames.stats.tris,
  )

  await page.evaluate(() => {
    window.gpLab.setShot('split')
    window.gpLab.pause()
  })
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${folder}/split.png` })
  assert.equal(await blank(), false, 'split canvas is blank')

  await page.evaluate(() => {
    window.gpLab.setShot('falls')
    window.gpLab.setLap(3)
    window.gpLab.pause()
  })
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${folder}/falls-lap3.png` })
  assert.equal(await blank(), false, 'falls lap 3 canvas is blank')

  assert.equal(errors.length, 0, errors.join('\n'))
} finally {
  await browser.close()
}
