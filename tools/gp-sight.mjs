// Works out what can be seen in the Snoqualmie Grand Prix, so that the game
// draws nothing else. Needs Playwright's Chromium.
//   node tools/gp-sight.mjs course   After changing the course's scenery. Takes
//                                    a few minutes. Writes sights.ts.
//   node tools/gp-sight.mjs karts    After changing a kart's shape. Writes
//                                    kart-shown.ts.
// Both by default. The files are in packages/view/gp.
import { build } from 'esbuild'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { format, resolveConfig } from 'prettier'
import { chromium } from 'playwright'

const what = process.argv[2]
/** Pages that work side by side. */
const PAGES = 3
const STRETCH = 10
const LEVELS = 3
const SEATS = 4

const bundle = await build({
  entryPoints: ['tools/gp-sight.ts'],
  bundle: true,
  format: 'iife',
  write: false,
})
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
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

async function save(name, type, from, rest) {
  const file = `packages/view/gp/${name}.ts`
  const text = `// Made by tools/gp-sight.mjs. Do not edit.
import type { ${type} } from './${from}'

${rest}
`
  const options = { ...(await resolveConfig(file)), filepath: file }
  await writeFile(file, await format(text, options))
  console.log(`Wrote ${file}`)
}

async function course(pages) {
  const info = await pages[0].evaluate(() => ({ ...window.gpSight }))
  console.log(info.triangles, 'triangles')
  const jobs = []
  for (let i = 0; i < info.samples; i += STRETCH)
    jobs.push([i, Math.min(info.samples, i + STRETCH)])
  await share(pages, 'course', jobs, (page, job) =>
    page.evaluate(([a, b]) => window.gpSight.survey(a, b), job),
  )
  const all = await Promise.all(
    pages.map((page) => page.evaluate(() => window.gpSight.report())),
  )
  const sight = await pages[0].evaluate((a) => window.gpSight.finish(a), all)
  await save(
    'sights',
    'CourseSight',
    'sight',
    `export const SIGHTS: Record<string, CourseSight | undefined> = {
      falls: ${JSON.stringify(sight)},
    }`,
  )
}

async function karts(pages) {
  const jobs = []
  for (let level = 0; level < LEVELS; level++)
    for (let seat = 0; seat < SEATS; seat++) jobs.push([seat, level])
  const all = Array.from({ length: SEATS }, () => [])
  await share(pages, 'karts', jobs, async (page, [seat, level]) => {
    all[seat][level] = await page.evaluate(
      ([s, l]) => window.gpSight.kart(s, l),
      [seat, level],
    )
  })
  await save(
    'kart-shown',
    'Shown',
    'shown',
    `/** By seat, then by detail. */
    export const KART_SHOWN: Shown[][] = ${JSON.stringify(all)}`,
  )
}

try {
  const pages = await Promise.all(Array.from({ length: PAGES }, open))
  if (what !== 'course') await karts(pages)
  if (what !== 'karts') await course(pages)
} finally {
  await browser.close()
}
