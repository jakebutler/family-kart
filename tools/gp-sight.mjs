// Works out what can be seen in a Grand Prix, so that the game draws nothing
// else. Needs Playwright's Chromium.
//   node tools/gp-sight.mjs falls    After changing that course's scenery. Takes
//                                    a few minutes. Writes sights/falls.ts.
//                                    Name several, or `courses` for all six.
//   node tools/gp-sight.mjs karts    After changing a kart's shape. Writes
//                                    kart-shown.ts.
// The files are in packages/view/gp.
import { build } from 'esbuild'
import { existsSync, readdirSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { format, resolveConfig } from 'prettier'
import { chromium } from 'playwright'

const COURSES = [
  'falls',
  'lindsay',
  'francisco',
  'longbeach',
  'segundo',
  'rosemary',
]
const wanted = process.argv
  .slice(2)
  .flatMap((what) => (what === 'courses' ? COURSES : what))
if (!wanted.length) throw Error('Name a course, `courses` or `karts`.')
const TABLES = 'packages/view/gp/sights'
/** Pages that work side by side. */
const PAGES = 3
const STRETCH = 10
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

async function open(key) {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e.message))
  await page.setContent('<!doctype html><body></body>')
  await page.evaluate((k) => (window.gpCourse = k), key)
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

async function course(key, pages) {
  const info = await pages[0].evaluate(() => ({ ...window.gpSight }))
  console.log(key, info.triangles, 'triangles')
  const jobs = []
  for (let i = 0; i < info.samples; i += STRETCH)
    jobs.push([i, Math.min(info.samples, i + STRETCH)])
  await share(pages, key, jobs, (page, job) =>
    page.evaluate(([a, b]) => window.gpSight.survey(a, b), job),
  )
  const all = await Promise.all(
    pages.map((page) => page.evaluate(() => window.gpSight.report())),
  )
  const sight = await pages[0].evaluate((a) => window.gpSight.finish(a), all)
  await save(
    `${TABLES}/${key}.ts`,
    'CourseSight',
    '../sight',
    `export const ${key}: CourseSight = ${JSON.stringify(sight)}`,
  )
  await list()
}

/** Lists the tables there are. */
async function list() {
  const keys = readdirSync(TABLES)
    .map((f) => f.replace('.ts', ''))
    .filter((f) => f !== 'index' && f !== 'all')
  await save(
    `${TABLES}/all.ts`,
    'CourseSight',
    '../sight',
    `${keys.map((k) => `import { ${k} } from './${k}'`).join('\n')}

/** The same without a download. For \`gp/all.ts\`. */
export const ALL_SIGHTS: Record<string, CourseSight> = { ${keys} }`,
  )
  await save(
    `${TABLES}/index.ts`,
    'CourseSight',
    '../sight',
    `/**
 * What can be seen from where, by course. A course without a table, or one
 * that changed since, is drawn in full.
 */
export const SIGHTS: Record<string, () => Promise<CourseSight>> = {
  ${keys.map((k) => `${k}: async () => (await import('./${k}')).${k},`).join('\n')}
}`,
  )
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
  for (const key of wanted) {
    const pages = await Promise.all(
      Array.from({ length: PAGES }, () =>
        open(key === 'karts' ? 'falls' : key),
      ),
    )
    if (key === 'karts') await karts(pages)
    else await course(key, pages)
    for (const page of pages) await page.close()
  }
} finally {
  await browser.close()
}
