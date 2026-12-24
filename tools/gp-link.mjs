// Links every shader of a course without drawing anything, and says which do
// not compile and in what line. For after a merge: a shader that is broken
// draws nothing and stops nothing, so it is easily missed.
//
//   node tools/gp-link.mjs                  A small course, on every quality.
//   node tools/gp-link.mjs falls            One with its own sky and water.
//   node tools/gp-link.mjs falls medium     The same on one quality only.
//   node tools/gp-link.mjs mantel           An arena for balloon battles.
//   --holiday 1                             With the Christmas decorations.
import { existsSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const at = args.indexOf('--holiday')
const holiday = at < 0 ? '0' : args.splice(at, 2)[1]
const [course = 'lab2', only] = args
const bundle = await build({
  entryPoints: ['tools/gp-link.ts'],
  bundle: true,
  format: 'iife',
  write: false,
})
const chrome = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
let bad = 0
for (const quality of only ? [only] : ['high', 'medium', 'low']) {
  const page = await browser.newPage({ viewport: { width: 64, height: 64 } })
  page.on('pageerror', (e) => {
    console.error('PAGE ERROR', e.stack)
    process.exit(1)
  })
  await page.route('http://lab/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }),
  )
  await page.goto(
    `http://lab/?course=${course}&quality=${quality}&holiday=${holiday}`,
  )
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const { programs, faults } = await page.evaluate(() => window.link())
  console.log(`${course} ${quality}: ${programs} shaders, ${faults.length} bad`)
  for (const fault of faults) console.error(fault)
  bad += faults.length
  await page.close()
}
await browser.close()
process.exit(bad ? 1 : 0)
