// Plays the real game with four views at its own pace, and says how even the
// frames came. The computer drives all four karts.
//
//   node tools/gp-play.mjs falls segundo --old 86b956e --chip 1
//
//   --old <commit>   plays that version too, in turn with this one
//   --chip 1         in a window of Google Chrome, on the real graphics chip
//   --scale 1        holds the detail; otherwise the game chooses it, as always
//   --seconds 20     of each race that count
//   --size 1920x1080 of the window
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const old = option('old', '')
const chip = option('chip', '') === '1'
const scale = option('scale', '')
const seconds = Number(option('seconds', '20'))
const [width, height] = option('size', '1920x1080').split('x').map(Number)
const patience = Number(process.env.E2E_PATIENCE) || 1
const ALL = 'falls lindsay francisco longbeach segundo rosemary'.split(' ')
const courses = args.flatMap((a) => (a === 'courses' ? ALL : a))
if (!courses.length) throw Error('Name a course, or `courses`.')

/** Notes when each picture was drawn, and how long its code took. */
function watch() {
  window.drawn = []
  let from = 0
  const plain = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) =>
    plain((now) => {
      from = performance.now()
      f(now)
    })
  const { prototype } = WebGL2RenderingContext
  const { fenceSync } = prototype
  prototype.fenceSync = function (...a) {
    const now = performance.now()
    window.drawn.push([now, now - from])
    return fenceSync.apply(this, a)
  }
}

const temporary = mkdtempSync(join(tmpdir(), 'family-kart-play-'))
const versions = [{ name: 'now', folder: resolve('.') }]
const running = []
let browser
try {
  if (old) {
    const folder = join(temporary, 'old')
    execFileSync('git', ['worktree', 'add', '--detach', folder, old], {
      stdio: 'ignore',
    })
    symlinkSync(resolve('node_modules'), join(folder, 'node_modules'))
    versions.unshift({ name: 'before', folder })
  }
  for (const [i, v] of versions.entries()) {
    console.log(`Building ${v.name}`)
    execFileSync('npm', ['run', 'build'], { cwd: v.folder, stdio: 'ignore' })
    const port = 3281 + i
    const server = spawn(process.execPath, ['dist/server.mjs'], {
      cwd: v.folder,
      env: { ...process.env, PORT: String(port), KART_PREVIEW: '0' },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    running.push(server)
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(() => {
        throw Error(`Port ${port} is taken`)
      }),
    ])
    v.url = `http://127.0.0.1:${port}/host/`
  }
  const chrome = '/opt/pw-browsers/chromium'
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
    ...(chip && {
      executablePath: undefined,
      channel: 'chrome',
      headless: false,
      args: [`--window-size=${width},${height + 90}`],
    }),
  })
  for (const v of versions) {
    // One for each, so that it remembers its detail from race to race.
    v.context = await browser.newContext({ viewport: { width, height } })
    await v.context.addInitScript(watch)
  }
  let told = false
  for (const course of courses)
    for (const v of versions) {
      const tv = await v.context.newPage()
      tv.setDefaultTimeout(60000 * patience)
      await tv.bringToFront()
      const query = `fly=0&course=${course}${scale && '&scale=' + scale}`
      await tv.goto(v.url + '?' + query)
      if (!told) {
        const name = await tv.evaluate(() => {
          const gl = document.createElement('canvas').getContext('webgl2')
          const info = gl.getExtension('WEBGL_debug_renderer_info')
          return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : 7937)
        })
        console.log('Graphics:', name)
        told = true
      }
      await tv.locator('body[data-phase=lobby] #demo:enabled').waitFor()
      await tv.click('#demo')
      await tv.waitForFunction(() => document.body.dataset.phase === 'race')
      // This is the key that shows all four.
      await tv.keyboard.press('s')
      await tv.waitForFunction(
        () => window.familyKart.race().views?.length === 4,
      )
      const got = await tv.evaluate(async (seconds) => {
        // Time to settle on its detail.
        await new Promise((r) => setTimeout(r, 6000))
        window.drawn.length = 0
        await new Promise((r) => setTimeout(r, seconds * 1000))
        const { drawn } = window
        const { race } = window.familyKart
        const gaps = drawn.slice(1).map(([t], i) => t - drawn[i][0])
        gaps.sort((a, b) => a - b)
        const at = (q) => gaps[Math.floor((gaps.length - 1) * q)] ?? 0
        const canvas = document.getElementById('track')
        const key = Object.keys(localStorage).find((k) => /gp-pace/.test(k))
        return {
          views: race().views?.length,
          course: race().gp?.course?.key ?? race().key,
          size: `${canvas.width}x${canvas.height}`,
          rate: drawn.length / seconds,
          middle: at(0.5),
          bad: at(0.95),
          worst: at(1),
          code: drawn.reduce((n, d) => n + d[1], 0) / drawn.length,
          gauge: performance
            .getEntriesByName('gauge')
            .flatMap((m) => m.detail.map(Math.round)),
          detail: key ? localStorage.getItem(key) : '',
        }
      }, seconds)
      await tv.close()
      console.log(
        `${course.padEnd(10)}${v.name.padEnd(7)} ${got.views} views ${got.size}` +
          `  ${got.rate.toFixed(1)} pictures a second,` +
          ` ms between: middle ${got.middle.toFixed(1)},` +
          ` 95% ${got.bad.toFixed(1)}, worst ${got.worst.toFixed(0)};` +
          ` code ${got.code.toFixed(1)} ms; ${got.detail}` +
          (got.gauge.length ? ` first frames took ${got.gauge} ms` : ''),
      )
    }
} finally {
  await browser?.close()
  for (const server of running) server.kill()
  if (old)
    try {
      execFileSync('git', [
        'worktree',
        'remove',
        '--force',
        join(temporary, 'old'),
      ])
    } catch {}
  rmSync(temporary, { recursive: true, force: true })
}
