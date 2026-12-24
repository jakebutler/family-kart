// Photos of all drivers in all their outfits, with and without Christmas, for
// the menus: apps/shared/faces/<look>[-holiday].webp. `npm run cards` runs it.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { takeTurn } from './turn.mjs'

const to = 'apps/shared/faces'
const { outputFiles } = await build({
  stdin: {
    contents: `import { lookOf } from './packages/contracts/crew'
import { drivers } from './packages/contracts/drivers'
import { season } from './packages/contracts/holiday'
import { portraitOf } from './packages/view/cast/studio'
window.looks = drivers.flatMap((d, i) => d.outfits.map((_, o) => lookOf(i, o)))
window.take = (look, on) => {
  season.on = on
  return portraitOf(look)
}`,
    resolveDir: '.',
    loader: 'ts',
  },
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
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: outputFiles[0].text })
  mkdirSync(to, { recursive: true })
  const looks = await page.evaluate(() => window.looks)
  let sum = 0
  for (const look of looks)
    for (const on of [false, true]) {
      const url = await page.evaluate(([l, h]) => window.take(l, h), [look, on])
      const bytes = Buffer.from(url.split(',')[1], 'base64')
      writeFileSync(`${to}/${look}${on ? '-holiday' : ''}.webp`, bytes)
      sum += bytes.length
    }
  console.log(`  ${looks.length * 2} faces, ${Math.round(sum / 1024)} KB`)
} finally {
  await browser.close()
}
process.exit(0)
