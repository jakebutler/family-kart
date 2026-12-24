// Pictures of the world under the tree, which is behind the title, the lobby
// and every choice.
//
//   node tools/show-lab.mjs title join:0:0 lobby at:9,2,10,0,2,0,40
//
//   title lobby choose       a picture from there
//   join:SEAT:LOOK[:SECONDS] somebody joins, and what it looks like after that
//                            long: 2.5 s if not given, 0 takes no picture
//   prize:70/0/80/60         the end of a cup, won by seat 1; then play:3 prize
//   play:SECONDS             time passes
//   at:x,y,z,tx,ty,tz,fov    a picture with a lens of your own
//
//   --size 1920x1080   --out DIR   --quality high|medium|low   --skin 512
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { takeTurn } from './turn.mjs'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const out = option('out', 'shots')
const [width, height] = option('size', '1920x1080').split('x').map(Number)
const quality = option('quality', 'high')
const skin = option('skin', '512')
const holiday = option('holiday', '1')
mkdirSync(out, { recursive: true })
// It is built when its turn comes, so that it shows the latest state.
await takeTurn()
const bundle = await build({
  entryPoints: ['tools/show-lab-view.ts'],
  bundle: true,
  format: 'iife',
  write: false,
})
const font = readFileSync(
  'apps/shared/fonts/grandstander-latin-900-normal.woff2',
).toString('base64')
const chrome = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width, height } })
let ready = false
page.on('pageerror', (e) => {
  console.error('PAGE ERROR', e.message, e.stack?.split('\n')[1])
  if (!ready) process.exit(1)
})
page.on('console', (m) => {
  if (m.type() === 'error') console.error('CONSOLE', m.text().slice(0, 900))
})
await page.route('http://lab/**', (r) =>
  r.fulfill({
    contentType: 'text/html',
    body: `<!doctype html><style>@font-face{font-family:Grandstander;font-weight:900;src:url(data:font/woff2;base64,${font})}</style><body style="margin:0;overflow:hidden"><canvas style="position:fixed;inset:0;width:100vw;height:100vh"></canvas></body>`,
  }),
)
await page.goto(
  `http://lab/?quality=${quality}&skin=${skin}&holiday=${holiday}`,
)
const began = Date.now()
await page.addScriptTag({ content: bundle.outputFiles[0].text })
await page.waitForFunction(() => window.show?.world, null, { timeout: 600000 })
ready = true
console.log(
  `built in ${Date.now() - began} ms:`,
  await page.evaluate(() => window.show.spent),
)
let n = 0
let from = 'title'
const snap = async (label, shot) => {
  const stats = await page.evaluate((s) => window.show.draw(s), shot)
  const file = `${out}/${String(n++).padStart(2, '0')}-${label}.png`
  await page.screenshot({ path: file, timeout: 300000 })
  console.log(file, JSON.stringify(stats))
}
await page.evaluate(() => window.show.play(1.4))
for (const job of args) {
  const [kind, a = '', b = '0', c = '2.5'] = job.split(':')
  if (kind === 'join') {
    await page.evaluate(
      ([seat, look, s]) => {
        window.show.world.invite(seat, look)
        window.show.play(s)
      },
      [Number(a), Number(b), Number(c)],
    )
    if (Number(c)) await snap(`join-${a}`, from)
  } else if (kind === 'prize' && a)
    // prize:70/0/80/60 with these looks in seats 1 to 4, who came in 1st to 4th
    await page.evaluate((s) => window.show.prize(s.split('/').map(Number)), a)
  else if (kind === 'play')
    await page.evaluate((s) => window.show.play(s), Number(a))
  else if (kind === 'at') {
    const v = a.split(',').map(Number)
    const [fx, fy, fz, tx, ty, tz, fov = 40] = v
    await snap(`at-${v.slice(0, 3).map(Math.round).join('_')}`, {
      from: [fx, fy, fz],
      to: [tx, ty, tz],
      fov,
      focus: Math.hypot(fx - tx, fy - ty, fz - tz),
      soft: 0,
    })
  } else await snap(kind, (from = kind))
}
await browser.close()
