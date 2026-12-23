// Weighs Grand Prix courses: draw calls and triangles round a lap, how long it
// takes to build one, and what it keeps in graphics memory.
//   node tools/gp-weigh.mjs lindsay falls        or `courses` for all six
//   --tier high,medium,low   --laps 1,3   --step 100   --holiday 1
// Counts are exact. Times are of this computer, and memory leaves out what a
// graphics driver adds.
import { build } from 'esbuild'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { takeTurn } from './turn.mjs'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const tiers = option('tier', 'high,medium,low').split(',')
const laps = option('laps', '1,3').split(',').map(Number)
const step = Number(option('step', '100'))
const holiday = option('holiday', '1')
const ALL = 'falls lindsay francisco longbeach segundo rosemary'.split(' ')
const courses = args.flatMap((a) => (a === 'courses' ? ALL : a))
if (!courses.length) throw Error('Name a course, or `courses`.')

await takeTurn()
const bundle = await build({
  entryPoints: ['tools/gp-lab.ts'],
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

/** Notes the size of everything that WebGL is asked to keep. */
function scales() {
  const gl = WebGL2RenderingContext.prototype
  const kept = new Map()
  const bound = new Map()
  const sum = { buffer: 0, texture: 0, target: 0 }
  const keep = (thing, part, kind, bytes) => {
    if (!thing) return
    const parts = kept.get(thing) ?? new Map()
    kept.set(thing, parts)
    sum[kind] += bytes - (parts.get(part)?.[1] ?? 0)
    parts.set(part, [kind, bytes])
  }
  const wrap = (name, after) => {
    const plain = gl[name]
    gl[name] = function (...a) {
      const out = plain.apply(this, a)
      after(this, a, out)
      return out
    }
  }
  wrap('bindBuffer', (_, [at, b]) => bound.set(at, b))
  wrap('bufferData', (_, [at, data]) =>
    keep(
      bound.get(at),
      0,
      'buffer',
      typeof data === 'number' ? data : data.byteLength,
    ),
  )
  let unit = 0
  const units = new Map()
  wrap('activeTexture', (_, [u]) => (unit = u))
  wrap('bindTexture', (_, [at, t]) => units.set(unit + ':' + at, t))
  const wide = (format, type) =>
    ({
      [0x8058]: 4,
      [0x8c43]: 4,
      [0x881a]: 8,
      [0x8814]: 16,
      [0x81a6]: 4,
      [0x81a5]: 2,
      [0x88f0]: 4,
      [0x8cac]: 4,
      [0x8229]: 1,
      [0x822d]: 2,
      [0x822f]: 4,
      [0x822e]: 4,
    })[format] ?? (type === 0x140b ? 8 : 4)
  const face = (at) => (at >= 0x8515 && at <= 0x851a ? 0x8513 : at)
  wrap('texStorage2D', (_, [at, levels, format, w, h]) => {
    let bytes = 0
    for (let i = 0; i < levels; i++)
      bytes += Math.max(1, w >> i) * Math.max(1, h >> i) * wide(format)
    keep(units.get(unit + ':' + at), 0, 'texture', bytes)
  })
  wrap('texImage2D', (_, a) => {
    const [at, level, format] = a
    const thing = units.get(unit + ':' + face(at))
    const [w, h, type] =
      a.length > 6
        ? [a[3], a[4], a[7]]
        : [a[5]?.width ?? 0, a[5]?.height ?? 0, a[4]]
    keep(thing, at + '.' + level, 'texture', w * h * wide(format, type))
  })
  wrap('generateMipmap', (_, [at]) => {
    const thing = units.get(unit + ':' + at)
    const base = kept.get(thing)?.get(at + '.0')
    if (base) keep(thing, 'mips', 'texture', Math.round(base[1] / 3))
  })
  let render = null
  wrap('bindRenderbuffer', (_, [, r]) => (render = r))
  wrap('renderbufferStorage', (_, [, format, w, h]) =>
    keep(render, 0, 'target', w * h * wide(format)),
  )
  wrap('renderbufferStorageMultisample', (_, [, n, format, w, h]) =>
    keep(render, 0, 'target', Math.max(1, n) * w * h * wide(format)),
  )
  const drop = (_, [thing]) => {
    for (const [kind, bytes] of kept.get(thing)?.values() ?? [])
      sum[kind] -= bytes
    kept.delete(thing)
  }
  for (const name of ['deleteBuffer', 'deleteTexture', 'deleteRenderbuffer'])
    wrap(name, drop)
  window.scales = sum
}

const ids = 'status readout camera shot lap quality scrub play jump'.split(' ')
const tags = ids.map((id) =>
  ['camera', 'shot', 'lap', 'quality'].includes(id)
    ? `<select id="${id}"><option>high<option>medium<option>low<option>0<option>1<option>2<option>3</select>`
    : `<input id="${id}">`,
)
const html = `<!doctype html><body style="margin:0"><canvas id="screen" style="position:fixed;inset:0;width:100vw;height:100vh"></canvas><div style="display:none">${tags.join('')}</div></body>`

const mb = (n) => (n / 1048576).toFixed(0)
const rows = []
for (const course of courses)
  for (const tier of tiers) {
    const page = await browser.newPage({
      viewport: { width: 320, height: 180 },
    })
    page.on('pageerror', (e) => console.error('PAGE ERROR', e.message))
    await page.addInitScript(scales)
    await page.route('http://lab/**', (r) =>
      r.fulfill({ contentType: 'text/html', body: html }),
    )
    await page.goto(
      `http://lab/?course=${course}&shot=chase&pause=1&quality=${tier}&holiday=${holiday}`,
    )
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    await page.waitForFunction(() => window.gpLab?.ready, null, {
      timeout: 120000,
    })
    const settle = async () => {
      const n = await page.evaluate(() => window.gpLab.stats().frames)
      await page.waitForFunction(
        (k) => window.gpLab.stats().frames >= k,
        n + 2,
        {
          timeout: 120000,
        },
      )
    }
    const lap = await page.evaluate(() => window.gpLab.world().track.lapLength)
    const row = { course, tier }
    const panes = tier === 'low' ? [1] : [1, 4]
    const most = {}
    const total = {}
    let stops = 0
    for (let s = step / 2; s < lap; s += step) {
      await page.evaluate((at) => window.gpLab.drive(at), s)
      stops++
      for (const l of laps)
        for (const n of panes) {
          await page.evaluate(
            ([l, n]) => {
              window.gpLab.setLap(l)
              window.gpLab.pane(n)
            },
            [l, n],
          )
          await settle()
          const { calls, tris } = await page.evaluate(() =>
            window.gpLab.stats(),
          )
          const key = `lap ${l}, ${n}`
          total[key] = (total[key] ?? 0) + tris
          if (tris > (most[key]?.tris ?? 0)) most[key] = { tris, s }
          most[key].calls = Math.max(most[key].calls ?? 0, calls)
        }
    }
    for (const [key, m] of Object.entries(most))
      row[key] =
        `${m.calls} calls, ${Math.round(m.tris / 1000)}k at ${m.s}, mean ${Math.round(total[key] / stops / 1000)}k`
    const { buffer, texture, target } = await page.evaluate(() => window.scales)
    row.memory = `${mb(buffer + texture)} MB: ${mb(buffer)} shapes, ${mb(texture)} pictures, ${mb(target)} smoothing`
    const { ms, slow, scenery } = await page.evaluate(() =>
      window.gpLab.build(),
    )
    row.scenery = `${Math.round(scenery / 1000)}k triangles`
    row.build = `${ms} ms, longest ${slow.map((b) => `${b.name} ${Math.round(b.ms)}`).join(', ')}`
    rows.push(row)
    console.log(`\n${course}, ${tier}`)
    for (const [key, value] of Object.entries(row).slice(2))
      console.log(`  ${key}: ${value}`)
    await page.close()
  }
await browser.close()
