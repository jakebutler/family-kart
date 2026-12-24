// Photographs drivers and puts the pictures on one sheet:
//   node tools/cast-shoot.mjs sheet.png --looks 0,1,40 --shots race,front:idle
// A shot is a view, then what the driver does, then the level of detail, as in
// race:joy:1. Without --looks it takes everyone's first outfit. --studio takes
// the kart as the picker shows it. Giant models of Jojo have a turntable, with
// degrees around and up and then moods:
//   node tools/cast-shoot.mjs sheet.png --props jojoLoaf:20:12,jojoArm:90:5:swat=1
// --items 0:0.6 shows what karts pick up, near (0) or far (1), turned so much.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'esbuild'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf('--' + name)
  return i < 0 ? fallback : args[i + 1]
}
const out = args[0]
const looks = flag('looks', '0,10,20,30,40,50,60,70,80,90')
  .split(',')
  .map(Number)
const shots = flag('shots', 'race,front:idle,side,face:idle').split(',')
const [w, h] = flag('size', '360x320').split('x').map(Number)
const wide = flag('across', 'shots')
const studio = args.includes('--studio')

const { outputFiles } = await build({
  entryPoints: ['tools/cast-lab.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
  minify: true,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM ?? '/opt/pw-browsers/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
const dir = mkdtempSync(join(tmpdir(), 'cast-'))
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e.message))
  page.on('console', (m) => {
    if (m.type() === 'log') console.log(m.text())
    if (
      (m.type() === 'error' || m.type() === 'warning') &&
      !m.text().includes('ReadPixels')
    )
      console.error(m.text().slice(0, 1500))
  })
  await page.setContent('<!doctype html><title>Cast</title>')
  await page.addScriptTag({ content: outputFiles[0].text })
  const files = []
  const one = async (look, shot) => {
    const [view, act, level = '0', at = '140'] = shot.split(':')
    const url = await page.evaluate(
      (a) => window.castLab.shoot(...a),
      [look, view, act || 'drive', +level, w, h, +at, studio],
    )
    const file = join(dir, `${files.length}.png`)
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
    files.push(file)
  }
  // --gala 70/0/80/60:9:hero,...  these four at the end of a cup, first to last
  const gala = flag('gala', '')
  if (gala) looks.length = 0
  for (const one of gala ? gala.split(',') : []) {
    const [who, t = 9, shot = 'prize'] = one.split(':')
    const url = await page.evaluate(
      (a) => window.castLab.gala(...a),
      [who.split('/').map(Number), +t, shot, w, h],
    )
    const file = join(dir, `${files.length}.png`)
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
    files.push(file)
  }
  const props = flag('props', '')
  const shelf = flag('items', '')
  if (props || shelf) looks.length = 0
  for (const one of shelf ? shelf.split(',') : []) {
    const [level, turn = 0.6] = one.split(':').map(Number)
    const url = await page.evaluate(
      (a) => window.castLab.items(...a),
      [level, turn, w, h],
    )
    const file = join(dir, `${files.length}.png`)
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
    files.push(file)
  }
  for (const prop of props ? props.split(',') : []) {
    const [name, turn = 20, lift = 10, ...rest] = prop.split(':')
    const mood = Object.fromEntries(
      rest.map((m) => m.split('=')).map(([k, v]) => [k, +v]),
    )
    const url = await page.evaluate(
      (a) => window.castLab.prop(...a),
      [name, +turn, +lift, mood.level ?? 0, w, h, mood.at ?? 140, mood],
    )
    const file = join(dir, `${files.length}.png`)
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
    files.push(file)
    if (args.includes('--counts'))
      console.log(
        name,
        await page.evaluate((n) => window.castLab.tris(n), name),
      )
  }
  if (wide === 'shots')
    for (const look of looks) for (const shot of shots) await one(look, shot)
  else for (const shot of shots) for (const look of looks) await one(look, shot)
  const cols = +flag('cols', wide === 'shots' ? shots.length : looks.length)
  execFileSync('montage', [
    ...files,
    '-tile',
    cols + 'x',
    '-geometry',
    '+3+3',
    '-background',
    '#22303a',
    out,
  ])
  if (args.includes('--counts'))
    for (const look of looks) {
      const c = await page.evaluate((l) => window.castLab.counts(l), look)
      console.log(
        look,
        c.tris.join('/'),
        'of',
        c.all.join('/'),
        'fur',
        c.fur.join('/'),
        'joints',
        c.joints,
        c.ms + ' ms',
      )
    }
  if (args.includes('--joints'))
    for (const look of looks)
      for (const level of [0, 1, 2]) {
        const list = await page.evaluate(
          ([l, d]) => window.castLab.joints(l, d),
          [look, level],
        )
        console.log(look, level, list.map((j) => j.join(':')).join('  '))
      }
} finally {
  await browser.close()
  rmSync(dir, { recursive: true, force: true })
}
