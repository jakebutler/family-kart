// What one frame of a race costs with four views, and where the time goes.
//   node tools/gp-cost.mjs lindsay falls        or `courses` for all six
//   --size 960x540   the whole canvas      --panes 4   --lap 2
//   --at 200,900     stations              --frames 6  frames at each
//   --quality high   --trim 0|1|2
//   --split 1        also waits after each step, to time it by itself
//   --dry 1          only what the browser's own code costs: nothing is drawn
//   --more '&sift=0' more for the address of the page: see gp-lab.ts
//   --json out.json  keeps the numbers
// Without a graphics chip the pictures are drawn by the processor. Those times
// say nothing about a real chip, but two of them can be compared.
import { existsSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { blind } from './blind.mjs'
import { takeTurn } from './turn.mjs'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const [width, height] = option('size', '960x540').split('x').map(Number)
const panes = Number(option('panes', '4'))
const lap = option('lap', '2')
const stops = option('at', '')
const many = Number(option('frames', '6'))
const quality = option('quality', 'high')
const trim = option('trim', '0')
const split = option('split', '') === '1'
const dry = option('dry', '') === '1'
const json = option('json', '')
const more = option('more', '')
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
const ids = 'status readout camera shot lap quality scrub play jump'.split(' ')
const html = `<!doctype html><body style="margin:0"><canvas id="screen" style="position:fixed;inset:0;width:100vw;height:100vh"></canvas><div style="display:none">${ids
  .map((id) =>
    ['camera', 'shot', 'lap', 'quality'].includes(id)
      ? `<select id="${id}"><option>high<option>medium<option>low<option>0<option>1<option>2<option>3</select>`
      : `<input id="${id}">`,
  )
  .join('')}</div></body>`

/** Runs in the page. Times each step of so many frames at each station. */
async function weigh({ stops, many, panes, split, dry }) {
  const lab = window.gpLab
  const world = lab.world()
  const gl = lab.renderer.getContext()
  const px = new Uint8Array(4)
  const wait = () => {
    if (dry) return
    // The film has many samples to a pixel, and cannot be read from.
    const from = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from)
  }
  const sums = {}
  let on = false
  const time = (o, name, label = name) => {
    const plain = o?.[name]
    if (!plain) return
    o[name] = function (...a) {
      if (!on) return plain.apply(this, a)
      const from = performance.now()
      const out = plain.apply(this, a)
      if (split) wait()
      sums[label] = (sums[label] ?? 0) + performance.now() - from
      return out
    }
  }
  lab.pane(panes)
  await lab.draw(3)
  time(world, 'update')
  time(world, 'camera')
  time(world, 'mirror')
  time(world, 'shade', 'shadows')
  time(world, 'nearby')
  const film = lab.renderer
  const render = film.render
  film.render = function (scene, cam) {
    if (!on || scene !== world.scene || cam.isOrthographicCamera)
      return render.call(film, scene, cam)
    const from = performance.now()
    render.call(film, scene, cam)
    if (split) wait()
    sums.scene = (sums.scene ?? 0) + performance.now() - from
  }
  time(world.finish, 'end', 'finish')
  const { lapLength } = world.track
  const list = stops.length
    ? stops
    : [0.08, 0.3, 0.55, 0.8].map((k) => Math.round(k * lapLength))
  const all = []
  const places = []
  for (const s of list) {
    lab.drive(s)
    await lab.draw(2)
    document.getElementById('play').click()
    const here = []
    for (let i = 0; i < many; i++) {
      on = true
      const from = performance.now()
      await lab.draw(1)
      here.push(performance.now() - from)
      on = false
    }
    document.getElementById('play').click()
    all.push(...here)
    const { calls, tris } = lab.stats()
    here.sort((a, b) => a - b)
    places.push({ s, ms: here[here.length >> 1], calls, tris })
  }
  const mean = all.reduce((a, b) => a + b, 0) / all.length
  for (const k in sums) sums[k] /= all.length
  return { mean, places, sums }
}

const kept = {}
for (const course of courses) {
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => console.error('PAGE ERROR', e.message))
  if (dry) await page.addInitScript(blind)
  await page.route('http://lab/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: html }),
  )
  await page.goto(
    `http://lab/?course=${course}&shot=chase&pause=1&lap=${lap}&quality=${quality}&trim=${trim}&still=1&skin=256&sharp=0${more}`,
  )
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await page.waitForFunction(() => window.gpLab?.ready, null, {
    timeout: 300000,
  })
  await page.evaluate((lap) => window.gpLab.setLap(lap), Number(lap))
  const got = await page.evaluate(weigh, {
    stops: stops ? stops.split(',').map(Number) : [],
    many,
    panes,
    split,
    dry,
  })
  kept[course] = got
  console.log(`\n${course}: ${got.mean.toFixed(1)} ms a frame`)
  for (const [k, v] of Object.entries(got.sums))
    console.log(`  ${k.padEnd(10)} ${v.toFixed(2)}`)
  for (const p of got.places)
    console.log(
      `  at ${p.s}: ${p.ms.toFixed(1)} ms, ${p.calls} draws, ${Math.round(p.tris / 1000)}k triangles`,
    )
  await page.close()
}
await browser.close()
if (json) writeFileSync(json, JSON.stringify(kept, null, 1))
