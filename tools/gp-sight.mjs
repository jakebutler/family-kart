// Works out which triangles of the karts are buried in others, so that the game
// leaves them out. Needs Playwright's Chromium.
//   node tools/gp-sight.mjs    After changing a kart's shape. Writes
//                              packages/view/gp/kart-shown.ts.
import { build } from 'esbuild'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { format, resolveConfig } from 'prettier'
import { chromium } from 'playwright'

/** Pages that work side by side. */
const PAGES = 3
const LEVELS = 3

const bundle = await build({
  entryPoints: ['tools/gp-sight.ts'],
  bundle: true,
  format: 'iife',
  write: false,
})
const chrome = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/opt/pw-browsers/chromium',
].find(existsSync)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || chrome,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})

async function open() {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e.message))
  await page.setContent('<!doctype html><body></body>')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  return page
}

/** Shares the jobs out between the pages. */
async function share(pages, name, jobs, work) {
  const start = Date.now()
  let next = 0
  let done = 0
  await Promise.all(
    pages.map(async (page) => {
      while (next < jobs.length) {
        await work(page, jobs[next++])
        const time = Math.round((Date.now() - start) / 1000)
        console.log(`${name} ${++done}/${jobs.length} · ${time} s`)
      }
    }),
  )
}

async function save(file, type, from, rest) {
  const text = `// Made by tools/gp-sight.mjs. Do not edit.
import type { ${type} } from '${from}'

${rest}
`
  const options = { ...(await resolveConfig(file)), filepath: file }
  await writeFile(file, await format(text, options))
  console.log(`Wrote ${file}`)
}

async function karts(pages) {
  const looks = await pages[0].evaluate(() => window.gpSight.looks)
  const jobs = []
  // One driver's outfits stay together: a page remembers what they share.
  for (const look of looks)
    for (let level = 0; level < LEVELS; level++) jobs.push([look, level])
  const all = {}
  await share(pages, 'karts', jobs, async (page, job) => {
    Object.assign(
      all,
      await page.evaluate(([l, d]) => window.gpSight.kart(l, d), job),
    )
  })
  const sorted = Object.fromEntries(Object.entries(all).sort())
  await save(
    'packages/view/gp/kart-shown.ts',
    'ShownJoints',
    './shown',
    `/** By the mark of each joint's shape. */
    export const KART_SHOWN: ShownJoints = ${JSON.stringify(sorted)}`,
  )
}

try {
  await karts(await Promise.all(Array.from({ length: PAGES }, open)))
} finally {
  await browser.close()
}
