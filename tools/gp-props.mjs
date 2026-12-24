// Shows models on their own, from four sides and as they look from afar, on one
// sheet. Quicker than building a whole course.
//
//   node tools/gp-props.mjs town               Everything in tools/props/town.ts
//   node tools/gp-props.mjs lindsay truck,cow  Some of tools/props/lindsay.ts
//
//   --out DIR       where to put the sheets (shots/)
//   --sky night     light it as at noon, sunset, night or frost (skies.ts)
//   --turn 0,35,90,180   the sides to see: 0 looks at the front (+z)
//   --size 340x260       pixels of each picture
//   --levels 0,3         which levels of detail to see from the first side
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { takeTurn } from './turn.mjs'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const out = option('out', 'shots')
const turns = option('turn', '25,90,205').split(',').map(Number)
const sky = option('sky', 'noon')
const [width, height] = option('size', '340x260').split('x').map(Number)
const levels = option('levels', '0,3').split(',').map(Number)
const [set, only] = args
if (!set) throw Error('Give a file of tools/props.')
mkdirSync(out, { recursive: true })
const bundle = await build({
  stdin: {
    contents: `import { PROPS } from './tools/props/${set}'
import { show } from './tools/gp-props'
show(PROPS)`,
    resolveDir: process.cwd(),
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
const page = await browser.newPage({ viewport: { width, height } })
page.on('pageerror', (e) => console.error('PAGE ERROR', e.message))
page.on('console', (m) => {
  if (m.type() === 'error') console.error('CONSOLE', m.text().slice(0, 600))
})
await page.route('http://props/**', (r) =>
  r.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><body style="margin:0"><canvas style="width:100vw;height:100vh;display:block"></canvas>',
  }),
)
await page.goto(`http://props/?sky=${sky}`)
await page.addScriptTag({ content: bundle.outputFiles[0].text })
const names = (await page.evaluate(() => window.gpProps.names)).filter(
  (n) => !only || only.split(',').includes(n),
)
const files = []
for (const name of names) {
  const shots = [
    ...turns.map((t) => [t, levels[0]]),
    ...levels.slice(1).map((l) => [turns[0], l]),
  ]
  for (const [turn, level] of shots) {
    const info = await page.evaluate(
      ([n, t, f]) => window.gpProps.view(n, t, f, true),
      [name, turn, level],
    )
    const file = `${out}/.prop-${process.pid}-${files.length}.png`
    await page.screenshot({ path: file, timeout: 300000 })
    files.push([
      file,
      `${name} ${level === levels[0] ? turn : `level ${level}`} · ${info.tris} tris${turn === turns[0] ? ` · ${info.size.join('×')} m` : ''}`,
    ])
  }
}
await browser.close()
const cols = turns.length + levels.length - 1
const rows = 6
for (let i = 0; i * cols * rows < files.length; i++) {
  const part = files.slice(i * cols * rows, (i + 1) * cols * rows)
  const sheet = `${out}/props-${set}${sky === 'noon' ? '' : `-${sky}`}${only ? `-${only.split(',')[0]}` : ''}-${i + 1}.jpg`
  execFileSync('montage', [
    ...part.flatMap(([f, label]) => ['-label', label, f]),
    ...['-tile', `${cols}x`, '-geometry', '+3+3', '-pointsize', '13'],
    ...['-quality', '88', sheet],
  ])
  console.log(sheet)
}
for (const [f] of files) rmSync(f)
