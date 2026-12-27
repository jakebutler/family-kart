// What one frame of a race costs with four views, and where the time goes.
//   node tools/gp-cost.mjs lindsay falls        or `courses` for all six
//   --size 960x540   the whole canvas      --panes 4   --lap 2
//   --at 200,900     stations              --frames 6  frames at each
//   --quality high   --trim 0|1|2          --fine 0.52  pixels along an edge
//   --split 1        also waits after each step, to time it by itself
//   --parts 1        what a frame costs without each of its parts
//   --only plants    just the parts with this in their names, and the whole
//   --chip 1         in a window of Google Chrome, on the real graphics chip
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
const fine = Number(option('fine', '1'))
const split = option('split', '') === '1'
const dry = option('dry', '') === '1'
const parts = option('parts', '') === '1'
const only = option('only', '')
const chip = option('chip', '') === '1'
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
  // The Chrome of this computer, as people play in it.
  ...(chip && {
    executablePath: undefined,
    channel: 'chrome',
    headless: false,
    args: ['--disable-renderer-backgrounding'],
  }),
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
async function weigh({
  stops,
  many,
  panes,
  split,
  dry,
  parts,
  only,
  fine,
  trim,
}) {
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
  world.fineness = fine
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
  if (parts) {
    const { scenery, clones } = world
    const out = {}
    // An Apple chip does without, and so does this comparison.
    lab.sift(false)
    // Each is left out in turn, and the whole is timed again in between.
    const without = {
      whole: () => () => {},
      'half the pixels': () => {
        world.fineness = fine * Math.SQRT1_2
        return () => (world.fineness = fine)
      },
      'a tenth of the pixels': () => {
        world.fineness = fine * Math.sqrt(0.1)
        return () => (world.fineness = fine)
      },
      ...Object.fromEntries(
        [
          ['no scene', world, 'paint'],
          ['no moving shadows', world.shadows, 'follow'],
          ['no mirrors', world, 'mirror'],
          ['no finish', world.finish, 'end'],
        ].map(([name, o, key]) => [
          name,
          () => {
            const plain = o[key]
            o[key] = () => {}
            return () => (o[key] = plain)
          },
        ]),
      ),
      'no scenery': () => {
        const plain = scenery.view
        scenery.view = function (...a) {
          plain.apply(this, a)
          scenery.mesh.visible = false
        }
        return () => (scenery.view = plain)
      },
      'no plants': () => {
        const plain = clones.view
        clones.view = function (...a) {
          plain.apply(this, a)
          clones.group.visible = false
        }
        return () => {
          clones.view = plain
          clones.group.visible = true
        }
      },
      ...Object.fromEntries(
        Object.entries({
          'fading plants': (c, k) => k.fading.includes(c),
          'whole plants': (c, k) => k.whole.includes(c),
          'near plants': (c, k) =>
            c !== k.whole.at(-1) && !k.fading.includes(c),
          'far plants': (c, k) => c === k.whole.at(-1),
        }).map(([name, test]) => [
          `no ${name}`,
          () => {
            const plain = clones.view
            clones.view = function (...a) {
              plain.apply(this, a)
              for (const k of clones.kinds)
                for (const c of [...k.whole, ...k.fading])
                  if (c && test(c, k)) c.mesh.visible = false
            }
            return () => (clones.view = plain)
          },
        ]),
      ),
      // Each thing in the scene, by the name that the world has for it.
      ...Object.fromEntries(
        [
          world.scene.children.filter((o) => o.isSkinnedMesh),
          ...world.scene.children.filter((o) => !o.isSkinnedMesh && !o.isLight),
        ].map((one, i) => {
          const [child] = [one].flat()
          const fits = (v) =>
            v === child || v?.mesh === child || v?.group === child
          const named = (o) => Object.keys(o).find((k) => fits(o[k]))
          const name =
            named(world) ??
            Object.keys(world).find(
              (k) =>
                k !== 'scene' &&
                world[k] &&
                typeof world[k] === 'object' &&
                named(world[k]),
            ) ??
            (i ? child.name : 'dolls')
          return [
            `thing ${i} ${name} ${child.constructor.name}`,
            () => {
              const plain = world.paint
              world.paint = function (...a) {
                const all = [one].flat()
                const seen = all.map((o) => o.visible)
                for (const o of all) o.visible = false
                plain.apply(this, a)
                all.forEach((o, i) => (o.visible = seen[i]))
              }
              return () => (world.paint = plain)
            },
          ]
        }),
      ),
      // Every corner is worked out, and next to no pixel.
      ...Object.fromEntries(
        [
          ['corners of plants alone', () => clones.group.children],
          ['corners of scenery alone', () => [scenery.mesh]],
        ].map(([name, list]) => [
          name,
          () => {
            const box = [...gl.getParameter(gl.VIEWPORT)]
            const plain = gl.viewport
            gl.viewport = function (...a) {
              box.splice(0, 4, ...a)
              return plain.apply(gl, a)
            }
            const old = list().map((m) => [
              m,
              m.onBeforeRender,
              m.onAfterRender,
            ])
            for (const [m, before, after] of old) {
              m.onBeforeRender = function (...a) {
                before.apply(this, a)
                plain.call(gl, box[0], box[1], 1, 1)
              }
              m.onAfterRender = function (...a) {
                after.apply(this, a)
                plain.apply(gl, box)
              }
            }
            return () => {
              delete gl.viewport
              for (const [m, before, after] of old)
                Object.assign(m, {
                  onBeforeRender: before,
                  onAfterRender: after,
                })
            }
          },
        ]),
      ),
      'three corners a call': () => {
        const all = { drawElements: 1, drawElementsInstanced: 1 }
        for (const [n, at] of Object.entries(all)) {
          const plain = gl[n]
          all[n] = plain
          gl[n] = function (...a) {
            a[at] = Math.min(3, a[at])
            return plain.apply(this, a)
          }
        }
        const multi = lab.renderer.extensions.get('WEBGL_multi_draw')
        const name = 'multiDrawElementsWEBGL'
        const plain = multi?.[name]
        const few = new Int32Array(4096).fill(3)
        if (plain)
          multi[name] = (mode, counts, i, ...rest) =>
            plain.call(multi, mode, few, 0, ...rest)
        return () => {
          for (const n in all) delete gl[n]
          if (plain) multi[name] = plain
        }
      },
      'no uploads': () => {
        const names = ['bufferSubData', 'texSubImage2D']
        for (const n of names) gl[n] = () => {}
        return () => names.forEach((n) => delete gl[n])
      },
      'no smooth edges': () => {
        const { target } = world.finish
        const set = (n) => {
          target.samples = n
          target.dispose()
        }
        const { samples } = target
        set(0)
        return () => set(samples)
      },
      'half as smooth': () => {
        const { target } = world.finish
        const set = (n) => {
          target.samples = n
          target.dispose()
        }
        const { samples } = target
        set(samples / 2)
        return () => set(samples)
      },
      'one sun': () => {
        const { shadows } = world
        const plain = shadows.close
        shadows.close = () => {}
        return () => (shadows.close = plain)
      },
      'less finish': () => {
        lab.trim(2)
        return () => lab.trim(trim)
      },
      'outlines first': () => {
        lab.sift(true)
        return () => lab.sift(false)
      },
    }
    without['whole again'] = without.whole
    for (const k in without)
      if (only && !/whole( again)?$/.test(k) && !k.includes(only))
        delete without[k]
    const sums = {}
    for (const s of list) {
      lab.drive(s)
      await lab.draw(2)
      for (const [name, leave] of Object.entries(without)) {
        const back = leave()
        await lab.draw(2)
        wait()
        const from = performance.now()
        lab.rush(many)
        const code = performance.now() - from
        wait()
        const ms = performance.now() - from
        back()
        sums[name] ??= [0, 0]
        sums[name][0] += ms / many / list.length
        sums[name][1] += code / many / list.length
      }
    }
    for (const k in sums) out[k] = sums[k]
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      chip: String(info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL)),
      parts: out,
    }
  }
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
    parts,
    only,
    fine,
    trim: Number(trim),
  })
  kept[course] = got
  if (parts) {
    console.log(`\n${course} on ${got.chip}: ms a frame, and of code`)
    for (const [k, [ms, code]] of Object.entries(got.parts))
      console.log(`  ${k.padEnd(22)} ${ms.toFixed(2)}  ${code.toFixed(2)}`)
    await page.close()
    continue
  }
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
