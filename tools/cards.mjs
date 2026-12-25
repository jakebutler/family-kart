// Makes the photos of every place to drive, for the menus and the paper before
// a race: apps/host/pictures/<name>.webp. Run it again when a course changes.
//
//   npm run cards                  all of them (some minutes each without a
//                                  graphics chip)
//   npm run cards falls park       only these
//   npm run cards faces            the drivers in all their outfits, with and
//                                  without Christmas: apps/shared/faces/. Run
//                                  it again when a driver changes.
//   npm run cards falls=ride:480   the first lap at 480 m, or any other job of
//                                  tools/gp-shoot.mjs; for an arena any job of
//                                  tools/battle-shoot.mjs. Write a good one into
//                                  BEST below.
//
// A course without an entry in BEST is shown in the middle of its rarest
// stretch, as a driver sees it.
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'

const COURSES = [
  'falls',
  'lindsay',
  'francisco',
  'longbeach',
  'segundo',
  'rosemary',
]
const ARENAS = ['park', 'fort', 'mantel']
/** The most telling picture of a place: a job of the tool that shoots it. */
const BEST = {
  // Through the orange grove: that is what Lindsay looks like.
  lindsay: 'ride:860',
  park: 'play:8',
  fort: 'play:8',
  // The doors need a few pictures before they show what is behind them.
  mantel: 'play:19.4,19.6,19.8,20',
  room: 'title',
}
const [WIDTH, HEIGHT] = [1120, 700]
const HOME = 'apps/host/pictures'
const shots = 'shots/cards'

/** The middle of the stretch that is seen nowhere else, for each course. */
async function rarest() {
  const { outputFiles } = await build({
    stdin: {
      contents: `import { COURSES } from './packages/gp/courses'
import { compileTrack } from './packages/gp/track'
import { reel } from './packages/view/gp/flyover'
export const best = (key) => {
  const [t] = reel(compileTrack(COURSES[key]), 1)
  return Math.round((t.s0 + t.s1) / 2)
}`,
      resolveDir: '.',
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
  })
  const code = Buffer.from(outputFiles[0].contents).toString('base64')
  return (await import('data:text/javascript;base64,' + code)).best
}

const wanted = process.argv.slice(2).map((a) => a.split('='))
const list = wanted.length
  ? wanted
  : ['faces', ...COURSES, ...ARENAS, 'room'].map((name) => [name])
mkdirSync(HOME, { recursive: true })
mkdirSync(shots, { recursive: true })

const chrome = '/opt/pw-browsers/chromium'
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined)

/** Makes a small picture of a big one, in the browser that is here anyway. */
async function shrink(file, to) {
  const browser = await chromium.launch({ executablePath })
  const page = await browser.newPage()
  const url = await page.evaluate(
    async ([png, w, h]) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + png
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const c = canvas.getContext('2d')
      c.imageSmoothingQuality = 'high'
      const k = Math.max(w / image.width, h / image.height)
      const [iw, ih] = [image.width * k, image.height * k]
      c.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih)
      return canvas.toDataURL('image/webp', 0.84)
    },
    [readFileSync(file).toString('base64'), WIDTH * 0.75, HEIGHT * 0.75],
  )
  await browser.close()
  const bytes = Buffer.from(url.split(',')[1], 'base64')
  writeFileSync(to, bytes)
  return bytes.length
}

let failed = 0
let best
for (const [name, asked] of list) {
  if (name === 'faces') {
    console.log('faces')
    try {
      execFileSync(process.execPath, ['tools/faces.mjs'], { stdio: 'inherit' })
    } catch {
      failed++
    }
    continue
  }
  best ??= await rarest()
  const job = asked ?? BEST[name] ?? `ride:${best(name)}`
  const tool = ARENAS.includes(name)
    ? 'battle-shoot'
    : name === 'room'
      ? 'show-lab'
      : 'gp-shoot'
  const out = `${shots}/${name}`
  mkdirSync(out, { recursive: true })
  const started = Date.now()
  const size = name === 'room' ? '1920x1080' : `${WIDTH}x${HEIGHT}`
  const words = [`tools/${tool}.mjs`, ...(name === 'room' ? [] : [name]), job]
  console.log(`${name}: ${job}`)
  try {
    execFileSync(
      process.execPath,
      [
        ...words,
        ...(ARENAS.includes(name) ? ['--seats', '0', '--seed', '2'] : []),
        ...['--size', size, '--skin', '1024', '--out', out],
      ],
      { stdio: ['ignore', 'ignore', 'inherit'] },
    )
    const [file] = readdirSync(out)
      .filter((f) => f.endsWith('.png'))
      .map((f) => `${out}/${f}`)
      .sort((a, b) => stamp(b) - stamp(a))
    if (!file || stamp(file) < started) throw Error('no picture came out')
    const bytes = await shrink(file, `${HOME}/${name}.webp`)
    console.log(`  ${HOME}/${name}.webp, ${Math.round(bytes / 1024)} KB`)
  } catch (e) {
    failed++
    console.error(`  ${name} keeps its old picture: ${e.message}`)
  }
}
process.exit(failed ? 1 : 0)

function stamp(file) {
  return statSync(file).mtimeMs
}
