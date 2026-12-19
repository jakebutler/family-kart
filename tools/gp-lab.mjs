import { build } from 'esbuild'
import { writeFile } from 'node:fs/promises'

const result = await build({
  entryPoints: ['tools/gp-lab.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  write: false,
})

const shots = [
  ['start', 'Start / depot'],
  ['hairpin', 'Depot hairpin'],
  ['timber', 'Timber run'],
  ['ramp', 'Log ramp'],
  ['bridge', 'Timber bridge'],
  ['switchback', 'Switchback'],
  ['launch', 'Glider launch'],
  ['falls', 'Mid-glide falls'],
  ['water', 'Underwater'],
  ['mill', 'Mill pond'],
  ['home', 'Home stretch'],
  ['chase', 'Chase seat 0'],
  ['split', '4-way split'],
  ['orbit', 'Orbit overview'],
  ['grid0', 'Grid countdown seat 0'],
  ['grid1', 'Grid countdown seat 1'],
  ['grid2', 'Grid countdown seat 2'],
  ['grid3', 'Grid countdown seat 3'],
  ['pass', 'Close pass'],
]

await writeFile(
  process.argv[2] || 'GP-Lab.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GP Lab · Family Kart</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#071631;color:#fcfdff;font:15px/1.4 system-ui,sans-serif}
header,nav,footer{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px}
h1{font:700 22px/1 system-ui;margin:0}h1 span{color:#ffdb57}
canvas{width:100%;height:calc(100vh - 148px);display:block;background:#11213d}
button,select{cursor:pointer;background:#16355a;border:1px solid #37618e;color:white;font:700 14px system-ui;border-radius:10px;min-height:40px;padding:6px 12px}
#status{color:#72ecff;font-weight:800;letter-spacing:.08em;text-transform:uppercase;font-size:12px}
#readout{color:#bcd7f5;font:13px ui-monospace,monospace}
input[type=range]{flex:1;min-width:180px;accent-color:#6eeefe}
</style>
<header><h1>Family Kart <span>/ GP Lab</span></h1><span id="status">booting</span></header>
<canvas id="screen"></canvas>
<nav>
<button id="play">Pause</button>
<button id="jump">Jump to station</button>
<label>Camera <select id="camera"><option value="0">Seat 0</option><option value="1">Seat 1</option><option value="2">Seat 2</option><option value="3">Seat 3</option></select></label>
<label>Shot <select id="shot"></select></label>
<label>Lap <select id="lap"><option>1</option><option>2</option><option>3</option></select></label>
<label>Quality <select id="quality"><option>high</option><option>medium</option><option>low</option></select></label>
</nav>
<footer><input aria-label="Simulation tick" type="range" id="scrub" min="0" max="12000" step="1"><output id="readout"></output></footer>
<script>${result.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>
</html>`,
)
