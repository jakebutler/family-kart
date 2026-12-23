import { pilot } from '../../packages/contracts/crew'
import { portrait } from '../../packages/contracts/faces'
import { art } from './art'
import { colors, symbols } from '../../packages/contracts'
export const icons = {
  setup:
    '<path d="M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6l-6 6"/>',
  full: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',
  chart: '<path d="M3 20V4m0 16h18M8 15v-5m5 5V4m5 11V8"/>',
  play: '<path d="M6 4l13 8-13 8z" fill="currentColor"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="5"/>',
  keyboard:
    '<rect x="1" y="5" width="22" height="14" rx="2"/><path d="M5 9h.2m4 0h.2m4 0h.2m4 0h.2M5 12h.2m4 0h.2m4 0h.2m4 0h.2M8 15h8"/>',
  wifi: '<path d="M2 8q10-8 20 0M5 12q7-6 14 0m-11 4q4-4 8 0m-4 3v.5"/>',
  group:
    '<circle cx="9" cy="7" r="4"/><path d="M2 20v-2q0-5 7-5t7 5v2m0-16a4 4 0 010 7m2 3q4 1 4 6"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
}
export function icon(n: keyof typeof icons) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]}</svg>`
}
export const controls = `
<div id="lobby">
 <section class="stage">
 ${art()}
 <h1 class="logo" aria-label="Family Kart"><span data-label="FAMILY">FAMILY</span><span data-label="KART">KART</span></h1>
 <button id="trip" disabled><svg viewBox="0 0 42 42" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="3"><path d="m3 11 12-5 12 5 12-5v26l-12 5-12-5-12 5zM15 6v26m12-21v26" fill="#1f5193"/><path d="m8 25 6-7 10 7 9-8" stroke="white"/><circle cx="32" cy="16" r="4" fill="#ff6f56"/></svg><span>Road trip<small id="miles">0 / 6 stamps</small></span></button>
 <div class="join">
   <div class="tag"><i></i> RACE ROOM</div>
   <h2>Scan to join</h2>
   <div id="qr" aria-label="Join QR code"></div>
   <div class="roomline">ROOM CODE <b id="code">····</b></div>
   <p id="hint">Phone on the same Wi-Fi as this laptop</p>
   <button id="manual">Other ways to join</button>
 </div>
 </section>
 <section class="grid">
 <div class="gridhead"><h2>${icon('group')}Starting grid <span id="count">0 / 4</span></h2><p id="tip">Point your phone’s camera at the code</p></div>
 <div class="seats">${colors
   .map(
     (color, i) => `<div id="seat${i}" class="seat" style="--c:${color}">
 <button class="badge" id="driver${i}" title="Choose a driver" aria-label="Choose the driver of player ${i + 1}">${portrait(i)}</button>
 <div><small>${symbols[i]} P${i + 1} · <span id="seatname${i}">${pilot(i).name.toUpperCase()}</span></small><strong id="seatlabel${i}">Open seat</strong></div>
 <button id="drop${i}" class="drop" hidden aria-label="Remove player ${i + 1}">×</button></div>`,
   )
   .join('')}</div>
 <div class="actions"><button id="chooser" class="btn ghost" aria-label="Choose mode, track and TV view">${icon('setup')}<span id="course">Snow Circuit</span></button><button id="garage" class="btn ghost">Garage</button><button id="single" class="btn ghost">Single player</button><button id="demo" class="btn ghost">${icon('keyboard')}Use keyboard</button>
 <button id="start" class="btn primary" disabled>${icon('play')}Start race</button></div>
 </section>
</div>
<section id="game" hidden>
 <canvas id="track"></canvas><div id="views"></div>
 <div id="broadcast" hidden></div><div id="clock"></div>
 <div id="go"></div><div id="coach"></div>
</section>
<p id="soundTip" hidden>${icon('mute')}Press any key for sound</p>
<nav>
 <button id="pause" hidden aria-label="Pause race" title="Pause race">${icon('pause')}</button>
 <button id="setup" title="Switch TV view (V)" aria-label="Switch TV view">${icon('setup')}</button>
 <button id="sound" aria-label="Toggle sound" title="Toggle sound">${icon('sound')}</button>
 <button id="stats" aria-label="Test metrics" title="Test metrics">${icon('chart')}</button>
 <button id="full" aria-label="Fullscreen" title="Fullscreen">${icon('full')}</button>
</nav>
<div id="shade" hidden><section class="panel">
  <div id="eyebrow" class="eyebrow"></div><h2 id="title"></h2>
  <div id="body"></div>
  <div id="options"></div>
</section></div>
<dialog id="info"><button id="close" aria-label="Close">×</button><section id="details"></section></dialog>
<div role="alert" id="warn" hidden></div>`
