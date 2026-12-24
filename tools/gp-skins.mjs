// A sheet of every surface in packages/view/gp/skins.ts.
//
//   node tools/gp-skins.mjs out.png              All of them, one tile each.
//   node tools/gp-skins.mjs out.png bark 1.5     One of them, 1.5 m of it.
import { existsSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { takeTurn } from './turn.mjs'

const [out = 'skins.png', only = '', metres = ''] = process.argv.slice(2)
const bundle = await build({
  entryPoints: ['tools/gp-skins.ts'],
  bundle: true,
  format: 'iife',
  write: false,
})
await takeTurn()
const chrome = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  viewport: only
    ? { width: 1000, height: 1000 }
    : { width: 1960, height: 1120 },
})
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.error('CONSOLE', m.text().slice(0, 3000))
})
await page.route('http://lab/**', (r) =>
  r.fulfill({
    contentType: 'text/html',
    body: '<body style="margin:0;background:#222"><canvas id="screen" style="width:100vw;height:100vh"></canvas></body>',
  }),
)
await page.goto(`http://lab/?only=${only}&metres=${metres}`)
await page.addScriptTag({ content: bundle.outputFiles[0].text })
console.log(
  'drawn in',
  await page.evaluate(() => Math.round(window.skinsMs)),
  'ms',
)
await page.screenshot({ path: out })
await browser.close()
