import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const folder = 'test-results/gp-glide'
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

const frames = [
  ['01-launch', (k) => k.mode === 'glide' && k.wrapS >= 652],
  ['02-glide-early', (k) => k.mode === 'glide' && k.wrapS >= 680],
  ['03-glide-falls', (k) => k.mode === 'glide' && k.wrapS >= 718],
  ['04-glide-late', (k) => k.mode === 'glide' && k.wrapS >= 748],
  ['05-landing', (k) => k.wrapS >= 762 && k.mode === 'ground'],
  ['06-water-entry', (k) => k.inWater && k.wrapS >= 794],
  ['07-underwater', (k) => k.inWater && k.wrapS >= 848],
  ['08-water-exit', (k) => !k.inWater && k.wrapS >= 928],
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
    const [name, pred] = frames[next]
    if (pred(state)) {
      await page.screenshot({ path: `${folder}/${name}.png` })
      console.log('shot', name, JSON.stringify(state))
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
