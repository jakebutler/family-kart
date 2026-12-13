// Build a standalone inspector with no server or network dependency.
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
const result = await build({
  entryPoints: ['tools/impact-lab.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  write: false,
})
const font = await readFile(
  'node_modules/@fontsource/racing-sans-one/files/racing-sans-one-latin-400-normal.woff2',
)
const license = await readFile(
  'node_modules/@fontsource/racing-sans-one/LICENSE',
  'utf8',
)
const three = await readFile('node_modules/three/LICENSE', 'utf8')
await writeFile(
  process.argv[2] || 'Impact-Lab.html',
  `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Impact Lab · Family Kart</title>
<style>
@font-face{font-family:Racing;src:url(data:font/woff2;base64,${font.toString('base64')})}
*{box-sizing:border-box}body{margin:0 auto;background:radial-gradient(ellipse at top,#14396b,transparent 65%),#071631;color:#fcfdff;font:16px/1.4 system-ui,sans-serif;max-width:1180px;padding:clamp(12px,3vw,34px);color-scheme:dark}
header,section,footer,nav{display:flex;align-items:center;gap:10px}header,footer{justify-content:space-between;margin:0 0 16px}h1,h2{font:clamp(26px,4vw,45px)/1 Racing;margin:0}h2{font-size:29px}h1 span{color:#ffdb57}small,#status{color:#72ecff;font-weight:850;font-size:12px;letter-spacing:.14em;text-transform:uppercase}
main{display:grid;grid-template-columns:minmax(0,1fr) 288px;gap:22px}article,aside{min-width:0}
figure{margin:0;position:relative}canvas{width:100%;aspect-ratio:16/9;display:block;border-radius:18px;box-shadow:0 9px 44px #030d22;border:2px solid #517fb0}#status{position:absolute;top:14px;left:15px;background:#09183ce8;padding:7px 11px;border-radius:10px}
button,select{cursor:pointer;background:#16355a;border:1px solid #37618e;color:white;font:700 15px system-ui,sans-serif;border-radius:12px;min-height:44px;padding:8px 14px}button:hover,select:hover{background:#254e82}button:active{transform:translateY(1px)}
#clips{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
#clips button{font-size:14px;padding:6px 2px}button[aria-pressed=true]{background:#96f6ff;color:#092440}#play{background:#ffd751;color:#111936;min-width:95px}#event{font:700 14px system-ui;color:#ffe26f;padding:6px 10px;min-height:34px}
footer{margin:14px 0 6px;color:#b9d2f9;font:14px ui-monospace,monospace;white-space:pre}label{display:block;position:relative;margin:2px 8px 10px}#marker{position:absolute;height:23px;width:3px;background:#ffdc5a;top:5px;pointer-events:none}input{display:block;width:calc(100% + 16px);margin:0 -8px;accent-color:#6eeefe;height:34px;cursor:pointer}nav{flex-wrap:wrap;gap:7px}#speed{margin-left:auto}#info{color:#bcd7f5;margin:10px 0;line-height:1.55}hr{border:none;border-top:1px solid #2a4b70;margin:24px 0 18px}#camera{width:100%;margin-top:14px}
@media(max-width:840px){main{grid-template-columns:1fr;gap:20px}aside{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between}#camera{width:auto;margin:0}#clips{grid-template-columns:repeat(4,1fr);width:100%}#info{width:100%;order:4}hr{display:none}aside small{display:none}h2{font-size:24px}}
@media(max-width:530px){header small{font-size:10px;letter-spacing:.08em}nav button,select{font-size:14px;padding:6px 10px}#play{min-width:64px}#clips button{font-size:12px}#status{font-size:10px;left:9px;top:9px}#info{font-size:15px}footer{font-size:12px}}
</style>
<header><h1>Family Kart <span>/ Impact Lab</span></h1><small>60 ticks / sec</small></header>
<main><article><figure><canvas id="screen"></canvas><span id="status"></span></figure>
<footer><output id="readout"></output><button id="event">Impact</button></footer>
<label><input aria-label="Simulation tick" type="range" id="scrub" min="0" step="1"><i id="marker"></i></label>
<nav><button id="play">Play</button><button id="again" aria-label="Play again">↻</button><button id="back" aria-label="Previous tick">−1</button><button id="forward" aria-label="Next tick">+1</button>
<select id="speed" aria-label="Playback speed"><option value=".125">⅛ speed</option><option value=".25" selected>¼ speed</option><option value=".5">½ speed</option><option value="1">Full speed</option></select></nav></article>
<aside><h2 id="title">Loading arena…</h2><p id="info"></p><select id="camera" aria-label="Driver camera"><option value="0">Driver 1</option><option value="1">Driver 2</option></select><hr><small>Choose a play</small><div id="clips"></div></aside></main>
<script>${result.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>
<!-- ${license} \n ${three} -->
</html>`,
)
