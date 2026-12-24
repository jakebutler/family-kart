// Takes pictures of a Grand Prix course without a screen. Needs Playwright's
// Chromium, and ImageMagick's `montage` for the sheets.
//
//   node tools/gp-shoot.mjs lindsay map            The course from above, with
//                                                  its stations and sections.
//   node tools/gp-shoot.mjs lindsay ride           What a driver sees, every
//                                                  40 m, on contact sheets.
//   node tools/gp-shoot.mjs lindsay ride:300-520:10   The same for one stretch,
//                                                  and ride:300 for one place.
//   node tools/gp-shoot.mjs lindsay start,barn     Shots from tools/shots.
//   node tools/gp-shoot.mjs lindsay look:320,14,3,5,20,0,2   Any camera:
//       station, metres back, right and up; then ahead, right and up to look.
//
//   --lap 3   that lap's sky      --out DIR   where to put them (shots/)
//   --size 960x540                --quality high|medium|low (low = phone)
//   --holiday 1               with the Christmas decorations
//   --sky noon|sunset|night|frost   that sky on every lap (skies.ts)
//   --looks 40,50,60,70       who drives in seats 1 to 4 (driver, outfit)
//   --trim 0|1|2              what the frame rate governor leaves out
//   --trial lamps|kinds       coloured lamps along the road, or every surface
//   --skin 1024               surfaces as fine as in the game (slower)
//   --times 1                 what took how long to build
//   --patch changes.json      [file, from, to] each: sources changed for these
//                             pictures only, to see one part of a shader
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { takeTurn } from './turn.mjs'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const lap = Number(option('lap', 1))
const out = option('out', 'shots')
const holiday = option('holiday', '0')
const sky = option('sky', '')
const trial = option('trial', '')
const looks = option('looks', '')
const [width, height] = option('size', '960x540').split('x').map(Number)
const quality = option('quality', 'high')
const trim = option('trim', '0')
const patch = option('patch', '')
const times = option('times', '')
const skin = option('skin', '512')
const [course, ...rest] = args
const jobs = rest
  .join(' ')
  .split(/[ ]+|,(?=[a-z])/)
  .filter(Boolean)
if (!course || !jobs.length) throw Error('Give a course and what to shoot.')
mkdirSync(out, { recursive: true })

const patched = (changes) => ({
  name: 'patched',
  setup(b) {
    b.onLoad({ filter: /\.ts$/ }, ({ path }) => {
      const mine = changes.filter(([file]) => path.endsWith(file))
      if (!mine.length) return
      let contents = readFileSync(path, 'utf8')
      for (const [file, from, to] of mine) {
        if (!contents.includes(from)) throw Error(`${file} has no ${from}`)
        contents = contents.replace(from, () => to)
      }
      return { contents, loader: 'ts' }
    })
  },
})
const bundle = await build({
  entryPoints: ['tools/gp-lab.ts'],
  bundle: true,
  format: 'iife',
  write: false,
  plugins: patch
    ? [patched(JSON.parse(readFileSync(patch, 'utf8')))]
    : undefined,
})
await takeTurn()
const chrome = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width, height } })
let ready = false
page.on('pageerror', (e) => {
  console.error('PAGE ERROR', e.message)
  if (!ready) process.exit(1)
})
page.on('console', (m) => {
  const text = m.text()
  // Chromium says how slow reading a picture back is each time.
  if (
    m.type() === 'error' ||
    (/GL_INVALID|WebGL/.test(text) && !/ReadPixels/.test(text))
  )
    console.error('CONSOLE', text.slice(0, 4000))
})
const ids = 'status readout camera shot lap quality scrub play jump'.split(' ')
const tags = ids.map((id) =>
  ['camera', 'shot', 'lap', 'quality'].includes(id)
    ? `<select id="${id}">${id === 'lap' ? '<option>1<option>2<option>3' : id === 'quality' ? '<option>high<option>medium<option>low' : id === 'camera' ? '<option>0<option>1<option>2<option>3' : ''}</select>`
    : id === 'scrub'
      ? '<input id="scrub">'
      : `<b id="${id}"></b>`,
)
const html = `<!doctype html><body style="margin:0;overflow:hidden"><canvas id="screen" style="position:fixed;inset:0;width:100vw;height:100vh"></canvas><div style="display:none">${tags.join('')}</div></body>`
await page.route('http://lab/**', (r) =>
  r.fulfill({ contentType: 'text/html', body: html }),
)
await page.goto(
  `http://lab/?course=${course}&shot=chase&pause=1&lap=${lap}&quality=${quality}&holiday=${holiday}&sky=${sky}&trial=${trial}&trim=${trim}&looks=${looks}&still=1&skin=${skin}`,
)
const began = Date.now()
await page.addScriptTag({ content: bundle.outputFiles[0].text })
await page.waitForFunction(() => window.gpLab?.ready, null, { timeout: 600000 })
ready = true
console.log(`${course} built in ${Date.now() - began} ms`)
if (times)
  for (const [name, ms] of (await page.evaluate(() => gpLab.spent())).slice(
    0,
    30,
  ))
    console.log(`${String(Math.round(ms)).padStart(7)}  ${name}`)

// Two frames: one to pose and catch up, one to look at.
const settle = () => page.evaluate(() => window.gpLab.draw(2))
const snap = async (name) => {
  await settle()
  const file = `${out}/${course}-${name}.png`
  await page.screenshot({ path: file, timeout: 300000 })
  const { calls, tris } = await page.evaluate(() => window.gpLab.stats())
  console.log(`${file}  ${calls} draws, ${tris} triangles`)
  return file
}

for (const job of jobs) {
  if (job === 'map') {
    await page.evaluate(() => window.gpLab.setShot('map'))
    await settle()
    await page.evaluate(() => {
      const box = document.createElement('div')
      box.id = 'labels'
      box.style.cssText = 'position:fixed;inset:0;font:600 11px sans-serif'
      for (const { s, x, y, name } of window.gpLab.labels()) {
        const b = document.createElement('span')
        b.textContent = name ?? s
        b.style.cssText = `position:absolute;left:${x * 100}%;top:${y * 100}%;transform:translate(-50%,-50%);white-space:nowrap;${name ? 'color:#fff;background:#0009;padding:1px 5px;border-radius:4px;margin-top:-14px;font-size:12px' : 'color:#111;background:#ffec8bd0;border-radius:3px;padding:0 2px'}`
        box.append(b)
      }
      document.body.append(box)
    })
    await snap('map')
    await page.evaluate(() => document.getElementById('labels').remove())
  } else if (job.startsWith('ride')) {
    const [, span = '', step = '40'] = job.split(':')
    // One station alone is a stretch of one picture.
    const [from, to = from + 1] = span
      ? span.split('-').map(Number)
      : [0, await page.evaluate(() => window.gpLab.world().track.lapLength)]
    await page.evaluate(() => window.gpLab.setShot('chase'))
    const files = []
    for (let s = from; s < to; s += Number(step)) {
      const where = await page.evaluate((at) => window.gpLab.drive(at), s)
      await settle()
      const file = `${out}/${course}-ride-${String(s).padStart(4, '0')}.png`
      await page.screenshot({ path: file, timeout: 300000 })
      files.push(file)
      console.log(file, where)
    }
    for (let i = 0; i < files.length; i += 9) {
      const sheet = `${out}/${course}-ride-lap${lap}-sheet${i / 9 + 1}${span ? '-' + span : ''}.jpg`
      const some = files.slice(i, i + 9)
      const label = some.flatMap((f) => ['-label', f.match(/ride-(\d+)/)[1], f])
      execFileSync('montage', [
        ...label,
        '-tile',
        '3x',
        '-geometry',
        '640x360+4+4',
        '-quality',
        '88',
        sheet,
      ])
      console.log('SHEET', sheet)
    }
  } else if (job.startsWith('look:')) {
    const [s, back, side, up, ahead = 10, lat = 0, look = 1.4] = job
      .slice(5)
      .split(',')
      .map(Number)
    await page.evaluate(
      ([s, view]) => window.gpLab.look(s, view),
      [s, { back, side, up, ahead, lat, look }],
    )
    await snap(`look-${job.slice(5).replaceAll(',', '_')}`)
    await page.evaluate(() => window.gpLab.look(null))
  } else {
    await page.evaluate((id) => {
      window.gpLab.setShot(id)
      window.gpLab.pause()
    }, job)
    await snap(job)
  }
}
await browser.close()
