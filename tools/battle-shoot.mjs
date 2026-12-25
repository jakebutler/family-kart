// Takes pictures of a balloon battle without a screen, like gp-shoot.mjs.
//
//   node tools/battle-shoot.mjs park play:4,9,15     computer drivers at those
//                                                    seconds, for --seats
//   node tools/battle-shoot.mjs mantel until:portal:6    6 ticks after an event
//   node tools/battle-shoot.mjs fort map             from above
//   node tools/battle-shoot.mjs fort cam:0,12,20,0,0,0,60    any camera: place,
//                                                    then where it looks, fov
//
//   node tools/battle-shoot.mjs park dry play:6 weigh    what it costs to draw
//
//   --seats 0,1,2,3   one pane for each   --size 1920x1080   --out DIR
//   hud               with all that is written on the panes
//   --quality high|medium|low   --seed 1   --skin 1024 (as fine as the game)
import { existsSync, mkdirSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { blind } from './blind.mjs'
import { takeTurn } from './turn.mjs'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const out = option('out', 'shots')
const [width, height] = option('size', '1920x1080').split('x').map(Number)
const quality = option('quality', 'high')
const seed = option('seed', '1')
const skin = option('skin', '512')
const seats = option('seats', '0').split(',').map(Number)
const name = option('name', '')
const [arena, ...jobs] = args.filter((a) => a !== 'dry' && a !== 'hud')
if (!arena || !jobs.length) throw Error('Give an arena and what to shoot.')
mkdirSync(out, { recursive: true })
const bundle = await build({
  entryPoints: ['tools/battle-view.ts'],
  bundle: true,
  format: 'iife',
  loader: { '.css': 'empty' },
  write: false,
})
const hud = args.includes('hud')
const css =
  hud &&
  (await build({
    entryPoints: ['apps/host/style.css'],
    bundle: true,
    write: false,
    loader: { '.woff2': 'dataurl', '.woff': 'empty' },
  }))
// Counting needs no picture, and without one it is quick and needs no turn.
const dry = args.includes('dry')
if (!dry) await takeTurn()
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
if (dry) await page.addInitScript(blind)
await page.route('http://lab/**', (r) =>
  r.fulfill({
    contentType: 'text/html',
    body: `<!doctype html>${hud ? `<style>${css.outputFiles[0].text}</style>` : ''}<body style="margin:0;overflow:hidden"><canvas style="position:fixed;inset:0;width:100vw;height:100vh"></canvas>${hud ? '<div id="game"><div id="views"></div></div>' : ''}</body>`,
  }),
)
await page.goto(
  `http://lab/?arena=${arena}&quality=${quality}&seed=${seed}&skin=${skin}`,
)
const began = Date.now()
await page.addScriptTag({ content: bundle.outputFiles[0].text })
await page.waitForFunction(() => window.battle?.ready, null, {
  timeout: 600000,
})
ready = true
console.log(`${arena} built in ${Date.now() - began} ms`)

const snap = async (label, by, clear) => {
  if (dry) return
  const stats = await page.evaluate(
    ([seats, by, clear]) => window.battle.draw(seats, by, clear),
    [by ? [0] : seats, by, clear],
  )
  if (hud && !by) await page.evaluate((s) => window.battle.settle(s), seats)
  const file = `${out}/${arena}-${name}${label}.png`
  await page.screenshot({ path: file, timeout: 300000 })
  console.log(file, JSON.stringify(stats))
}
for (const job of jobs) {
  const [kind, a = '', b = '0', c = '-1'] = job.split(':')
  if (kind === 'play')
    for (const s of a.split(',').map(Number)) {
      await page.evaluate(
        ([s, seats]) => window.battle.play(s, seats),
        [s, seats],
      )
      await snap(`play-${String(s).padStart(3, '0')}`)
    }
  else if (kind === 'weigh') {
    const { all, sums } = await page.evaluate((seats) => {
      // Settled first: at the start of a view everything is drawn once.
      window.battle.weigh(seats, 12)
      return window.battle.weigh(seats)
    }, seats)
    const k = (n) => `${Math.round(n / 1000)}k`
    const mean = all.reduce((p, q) => p + q) / all.length
    console.log(`\nmean ${k(mean)}, worst ${k(Math.max(...all))}`)
    console.log(`  ${all.map(k).join(' ')}`)
    for (const [to, by] of Object.entries(sums)) {
      const rows = Object.entries(by).sort((p, q) => q[1][0] - p[1][0])
      const sum = rows.reduce((n, r) => n + r[1][0], 0)
      if (sum < 2000) continue
      console.log(`  ${to}: ${k(sum)}`)
      for (const [what, [n, calls]] of rows.slice(0, 14))
        if (n > 1500)
          console.log(
            `    ${k(n).padStart(6)} ${calls.toFixed(1).padStart(5)}  ${what}`,
          )
    }
  } else if (kind === 'jump')
    await page.evaluate((s) => window.battle.jump(s), Number(a))
  else if (kind === 'until')
    for (const more of b.split(',').map(Number)) {
      const e = await page.evaluate(
        ([k, n, seats, who]) => window.battle.until(k, n, seats, who),
        [a, more, seats, Number(c)],
      )
      console.log(JSON.stringify(e))
      await snap(`until-${a}-${more}`)
    }
  else if (kind === 'map') {
    const { hx, hz } = await page.evaluate(() => {
      const r = window.battle.world.def.rooms
      return {
        hx: Math.max(...r.map((o) => Math.abs(o.x) + o.hx)),
        hz: Math.max(...r.map((o) => Math.abs(o.z) + o.hz)),
      }
    })
    await page.evaluate(
      ([s, seats]) => window.battle.play(s, seats),
      [0.1, seats],
    )
    const up =
      Math.max(hz, (hx * height) / width) / Math.tan((25 * Math.PI) / 180)
    await snap('map', [0, up * 1.08, 0.01 + hz * 0.02, 0, 0, 0, 50], 900)
  } else if (kind === 'cam') {
    const by = a.split(',').map(Number)
    await page.evaluate(
      ([s, seats]) => window.battle.play(s, seats),
      [0.1, seats],
    )
    await snap(`cam-${by.slice(0, 3).map(Math.round).join('_')}`, by, 900)
  }
}
await browser.close()
