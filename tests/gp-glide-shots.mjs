import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const folder = 'test-results/gp-glide'
await mkdir(folder, { recursive: true })
const html = resolve('test-results/gp-glide/GP-Lab.html')
const built = spawnSync('node', ['tools/gp-lab.mjs', html], {
  stdio: 'inherit',
})
assert.equal(built.status, 0)

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
})

// The stick moves once the frame before it has been taken: level through the
// air, then down into the pool and up again before the mill.
const frames = [
  ['01-launch', (k) => k.mode === 'glide' && k.wrapS >= 658],
  ['02-glide-early', (k) => k.mode === 'glide' && k.wrapS >= 690],
  ['03-glide-falls', (k) => k.mode === 'glide' && k.wrapS >= 760, -1],
  ['04-water-entry', (k) => k.inWater && k.wrapS >= 770],
  ['05-underwater', (k) => k.inWater && k.y < -3 && k.wrapS >= 820],
  ['06-wreck', (k) => k.inWater && k.y < -3 && k.wrapS >= 850, 1],
  ['07-surface', (k) => k.inWater && k.y > -2 && k.wrapS >= 860, null],
  ['08-water-exit', (k) => !k.inWater && k.wrapS >= 970],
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
  const url = pathToFileURL(html).href
  await page.goto(url + '?shot=chase')
  await page.waitForFunction(() => window.gpLab?.ready, null, {
    timeout: 20000,
  })
  await page.evaluate(() => {
    window.gpLab.setShot('chase')
    // Skip the drive up to the ramp.
    window.gpLab.jump(1880)
  })

  let next = 0
  const deadline = Date.now() + 90000
  while (next < frames.length && Date.now() < deadline) {
    const state = await page.evaluate(() => {
      const k = window.gpLab.race().gp.karts[0]
      return {
        wrapS: k.wrapS,
        mode: k.mode,
        inWater: k.inWater,
        y: k.y,
      }
    })
    const [name, pred, stick] = frames[next]
    if (pred(state)) {
      await page.screenshot({ path: `${folder}/${name}.png` })
      console.log('shot', name, JSON.stringify(state))
      if (stick !== undefined)
        await page.evaluate((lift) => window.gpLab.stick(lift), stick)
      next++
    } else {
      await page.waitForTimeout(40)
    }
  }
  assert.equal(next, frames.length, 'missed glide/water frames: ' + next)
  assert.equal(errors.length, 0, errors.join('\n'))
  console.log('GP glide/water sequence in', folder)
} finally {
  await browser.close()
}
