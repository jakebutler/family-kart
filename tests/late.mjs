// Nothing may be built for the graphics chip once somebody drives: a shader
// that is made in the middle of a race holds up the picture just when a pop or
// an item appears for the first time. Computer drivers play each arena to the
// end. After the countdown no new shader may turn up, no new form of one (see
// tools/forms.mjs) and no new shape.
//   node tests/late.mjs [park fort mantel falls ...] [--tier high] [--seed 1]
// Nothing is really drawn, so it needs neither a graphics card nor a turn.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { blind } from '../tools/blind.mjs'
import { forms } from '../tools/forms.mjs'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const tiers = option('tier', 'high,low').split(',')
const seeds = option('seed', '1').split(',').map(Number)
const every = Number(option('every', '3'))
const places = args.length ? args : ['park', 'fort', 'mantel']

/** As many people as play, and mostly four. */
const PANES = [[0, 1, 2, 3], [0], [0, 1, 2, 3], [1, 2]]

const bundle = await build({
  entryPoints: ['tools/gp-late.ts'],
  bundle: true,
  format: 'iife',
  write: false,
  loader: { '.css': 'empty' },
})
const chrome = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const all = []
try {
  for (const tier of tiers) {
    const page = await browser.newPage({
      viewport: { width: 640, height: 360 },
    })
    page.setDefaultTimeout(600_000)
    page.on('pageerror', (e) => all.push(`${tier}: ${e.message}`))
    await page.addInitScript(blind)
    // Three still asks for every shader, but the shortest one will do: a
    // machine without a graphics card needs minutes for the real ones. Large
    // maps are emptied and made smaller a lot, and nobody looks at them.
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype
      const { createShader, shaderSource } = gl
      const kinds = new WeakMap()
      gl.createShader = function (kind) {
        const shader = createShader.call(this, kind)
        kinds.set(shader, kind)
        return shader
      }
      gl.shaderSource = function (shader) {
        const flat = kinds.get(shader) === this.FRAGMENT_SHADER
        shaderSource.call(
          this,
          shader,
          flat
            ? '#version 300 es\nprecision highp float;\nout vec4 c;\nvoid main() { c = vec4(1.0); }'
            : '#version 300 es\nvoid main() { gl_Position = vec4(0.0); }',
        )
      }
      for (const name of Object.getOwnPropertyNames(gl))
        if (/^(clear(Buffer.*)?|blitFramebuffer|generateMipmap)$/.test(name))
          gl[name] = () => {}
    })
    await page.addInitScript(forms)
    await page.route('http://lab/**', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><body><canvas style="width:640px;height:360px"></canvas></body>',
      }),
    )
    await page.goto(`http://lab/?quality=${tier}`)
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    for (const place of places)
      for (const seed of seeds) {
        const from = Date.now()
        const ready = await page.evaluate(
          ([k, s]) => window.late.open(k, s),
          [place, seed],
        )
        const opened = Date.now()
        let at = { done: false, tick: 0 }
        for (let i = 0; !at.done && i < 200; i++) {
          // The governor takes a step down and up again now and then.
          if (tier === 'high')
            await page.evaluate((n) => window.late.rung(n), (i * 5) % 6)
          at = await page.evaluate(
            ([every, seats, view]) => window.late.play(300, every, seats, view),
            [every, PANES[i % PANES.length], i % 8 === 7 ? 'director' : null],
          )
        }
        const late = await page.evaluate(() => window.late.late())
        console.log(
          `${place} ${tier} seed ${seed}: ${ready} shaders ready after ${opened - from} ms, ${late.length} things came late in ${at.tick} ticks (${Date.now() - opened} ms)`,
        )
        for (const { what, when, why } of late) {
          console.log(`  ${what}\n    ${when}\n    ${why}`)
          all.push(`${place} ${tier}: ${what}`)
        }
      }
    await page.close()
  }
} finally {
  await browser.close()
}
assert.deepEqual(all, [])
console.log('Nothing is built while somebody drives')
