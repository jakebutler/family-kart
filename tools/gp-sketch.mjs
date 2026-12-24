// Sketches a course or a model without a browser and without waiting for a
// turn: shapes and plain colours under one sun, no surfaces, shadows, karts or
// moving things. Good for outlines, joints and proportions; judge surfaces and
// light with gp-shoot.
//
//   node tools/gp-sketch.mjs lindsay 60 150 330     What a driver sees there
//   node tools/gp-sketch.mjs falls 398,6,0,3,14,16,8   Any camera, as `look:`
//       of gp-shoot: station, metres back, right and up; then ahead, right and
//       up to look
//   node tools/gp-sketch.mjs town lamp,rock:200:1:2    Models of tools/props:
//       name:turn:level:zoom:pitch
//
//   --out FILE    the sheet (shots/sketch.jpg)
//   --tile 2x     how many side by side
//   --size 960x540     --quality high|medium|low
//   --lap 2 --t 40     also what moves on that lap, so many seconds into it:
//       hazards, whoever stands by them, loose balls (off without --lap)
//   --pick 440,325     says which triangle or stamp shows at that pixel
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { build } from 'esbuild'

const args = process.argv.slice(2)
const option = (name, usual) => {
  const i = args.indexOf(`--${name}`)
  return i < 0 ? usual : args.splice(i, 2)[1]
}
const out = option('out', 'shots/sketch.jpg')
const quality = option('quality', 'high')
const pick = option('pick', '')
const lap = option('lap', '')
const seconds = option('t', '20')
const pixels = option('size', '')
const across = option('tile', '')
const [subject, ...rest] = args
if (!subject || !rest.length) throw Error('Give a course or a set of models.')
const models = /^[a-z]/.test(rest[0])
if (models && !existsSync(`tools/props/${subject}.ts`))
  throw Error(`No tools/props/${subject}.ts`)
const size = pixels || (models ? '480x360' : '960x540')
const tile = across || (models ? '4x' : '2x')
const jobs = models ? rest.join(',').split(',') : rest
mkdirSync(dirname(out), { recursive: true })

const dir = mkdtempSync(join(tmpdir(), 'sketch-'))
try {
  await build({
    stdin: {
      contents: models
        ? `import { PROPS } from './tools/props/${subject}'
import { sketchModels } from './tools/gp-sketch'
sketchModels(PROPS)`
        : `import { sketchCourse } from './tools/gp-sketch-course'
sketchCourse()`,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    // Some models paint a little canvas as they load. Here nobody looks at it.
    banner: {
      js: `const deaf = new Proxy(function () {}, {
  get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : deaf),
  set: () => true,
  apply: () => deaf,
  construct: () => deaf,
})
globalThis.document ??= { createElement: () => deaf }`,
    },
    platform: 'node',
    format: 'cjs',
    outfile: join(dir, 'sketch.cjs'),
    logLevel: 'error',
    // Karts paint small canvases as soon as they are loaded. Nobody sees them.
    banner: {
      js: `{
  const none = () => {}
  const get = (_, k) =>
    String(k).endsWith('Gradient') ? () => ({ addColorStop: none }) : none
  const pen = new Proxy({}, { get, set: () => true })
  globalThis.document ??= { createElement: () => ({ getContext: () => pen }) }
}`,
    },
  })
  execFileSync(
    'node',
    [join(dir, 'sketch.cjs'), dir, size, quality, pick, subject, ...jobs],
    {
      stdio: 'inherit',
      env: { ...process.env, SKETCH_LAP: lap, SKETCH_T: seconds },
    },
  )
  const pictures = jobs.map((_, i) => join(dir, `${i}.ppm`))
  execFileSync('montage', [
    ...pictures,
    '-tile',
    tile,
    '-geometry',
    '+2+2',
    '-quality',
    '90',
    out,
  ])
  console.log('SHEET', out)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
