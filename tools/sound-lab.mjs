// Records a piece of the game and measures it:
//
//   node tools/sound-lab.mjs out/race '{"course":"lindsay","humans":4,"seconds":20}'
//   node tools/sound-lab.mjs out/hit '{"sounds":[["batCrack",0.1]],"seconds":3}'
//
// Writes a WAV file and, where ffmpeg is installed, a picture of its spectrum.
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { takeTurn } from './turn.mjs'

const [out = 'shots/sound', ...scenes] = process.argv.slice(2)
const { outputFiles } = await build({
  entryPoints: ['tools/sound-lab.ts'],
  bundle: true,
  format: 'iife',
  write: false,
  logLevel: 'error',
  define: { 'import.meta.url': '""' },
})
await takeTurn()
const chrome = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH || (existsSync(chrome) ? chrome : undefined),
})
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(String(e)))
  page.on('console', (m) => console.log(m.text()))
  await page.addScriptTag({ content: outputFiles[0].text })
  for (const [i, text] of (scenes.length
    ? scenes
    : ['{"seconds":10}']
  ).entries()) {
    const scene = JSON.parse(text)
    const file = path.resolve(scenes.length > 1 ? `${out}-${i}` : out)
    const { data, rate, ...facts } = await page.evaluate(
      (s) => window.record(s),
      scene,
    )
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file + '.wav', wave(Buffer.from(data, 'base64'), rate))
    console.log(
      path.basename(file),
      JSON.stringify(facts, (_, v) =>
        typeof v === 'number' ? +v.toFixed(2) : v,
      ),
    )
    spawnSync('ffmpeg', [
      ...['-y', '-loglevel', 'error', '-i', file + '.wav'],
      ...[
        '-lavfi',
        'showspectrumpic=s=1400x640:mode=combined:scale=log:fscale=log:drange=90:legend=1',
      ],
      file + '.png',
    ])
  }
} finally {
  await browser.close()
}

/** 16 bits, both channels in turn. The page sends one after the other. */
function wave(raw, rate) {
  const all = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4)
  const n = all.length / 2
  const b = Buffer.alloc(44 + n * 4)
  b.write('RIFF', 0)
  b.writeUInt32LE(36 + n * 4, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(2, 22)
  b.writeUInt32LE(rate, 24)
  b.writeUInt32LE(rate * 4, 28)
  b.writeUInt16LE(4, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(n * 4, 40)
  for (let i = 0; i < n; i++)
    for (let c = 0; c < 2; c++)
      b.writeInt16LE(
        Math.round(Math.max(-1, Math.min(1, all[i + c * n])) * 32767),
        44 + i * 4 + c * 2,
      )
  return b
}
