// Opens the six courses in turn, twice, as in a tour, and shows what is left of
// each. The second round must not end higher than the first.
//   node tools/gp-leak.mjs [falls lindsay ...] [--tier high] [--rounds 2]
import { build } from 'esbuild'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { scales } from './scales.mjs'
import { takeTurn } from './turn.mjs'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const tier = option('tier', 'high')
const rounds = Number(option('rounds', '2'))
const phone = option('phone', '') === '1'
const courses = args.length
  ? args
  : 'falls lindsay francisco longbeach segundo rosemary'.split(' ')

await takeTurn()
const bundle = await build({
  entryPoints: ['tools/gp-leak.ts'],
  bundle: true,
  format: 'iife',
  write: false,
  loader: { '.css': 'empty' },
})
const chrome = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 320, height: 180 } })
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.error('CONSOLE', m.text().slice(0, 600))
})
await page.addInitScript(scales)
await page.route('http://lab/**', (r) =>
  r.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><body><canvas id="screen" style="width:320px;height:180px"></canvas></body>',
  }),
)
await page.goto(`http://lab/?quality=${tier}`)
await page.addScriptTag({ content: bundle.outputFiles[0].text })
const cdp = await page.context().newCDPSession(page)
const mb = (n) => (n / 1048576).toFixed(0).padStart(4)
async function weigh(name) {
  await cdp.send('HeapProfiler.collectGarbage')
  const heap = await cdp.send('Runtime.getHeapUsage')
  const { sum, count } = await page.evaluate(() => ({
    sum: { ...window.scales },
    count: { ...window.things },
  }))
  const held = Object.entries(count)
    .map(([k, n]) => `${n} ${k}`)
    .join(', ')
  console.log(
    `${name.padEnd(12)} heap ${mb(heap.usedSize)} MB + ${mb(heap.backingStorageSize ?? 0)} arrays, chip ${mb(sum.buffer)} shapes + ${mb(sum.texture)} pictures + ${mb(sum.target)} smoothing; ${held}`,
  )
}
await weigh('empty page')
for (let round = 1; round <= rounds; round++) {
  console.log(`\nround ${round}`)
  for (const key of courses) {
    await page.evaluate(([k, p]) => window.leak.open(k, p), [key, phone])
    await weigh(key)
  }
  await page.evaluate(() => window.leak.close())
  await weigh('all closed')
}
await browser.close()
