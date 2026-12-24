// One picture for each new way to move, cut out of paper. The TV and the phone
// show the same one, for a second and a half, the first time it comes up.
import type { HintKind } from '../../packages/gp/hints'
import './stickers.css'

const INK = '#2b1733'
const arrow = (d: string, cls = '') =>
  `<path class="${cls}" d="${d}" fill="none" stroke="#c9243a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`

const PICTURES: Record<HintKind, string> = {
  // A kart in a ball rolls where the stick points.
  ball:
    `<g class="roll"><circle cx="50" cy="50" r="27" fill="#ff9d2e" stroke="${INK}" stroke-width="5"/>` +
    `<path d="M50 24v52M27 37l46 26M73 37 27 63" stroke="#fff3dc" stroke-width="4"/></g>` +
    arrow('M14 38 3 50l11 12', 'left') +
    arrow('M86 38l11 12-11 12', 'right'),
  // Steer through the gold rings.
  cannon:
    `<ellipse cx="50" cy="42" rx="30" ry="32" fill="none" stroke="${INK}" stroke-width="16"/>` +
    `<ellipse cx="50" cy="42" rx="30" ry="32" fill="none" stroke="#ffbf2e" stroke-width="9"/>` +
    `<g class="rise"><path d="M50 40 34 78h32z" fill="#c9243a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M44 80l6 14 6-14" fill="#ffbf2e"/></g>`,
  // From one cable to the next.
  rail:
    `<path d="M22 96 36 40M78 96 64 40" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>` +
    `<path d="M22 96 36 40M78 96 64 40" stroke="#ff7a3c" stroke-width="5" stroke-linecap="round"/>` +
    `<g class="hop">${arrow('M27 34C30 4 70 4 73 30')}${arrow('M60 22l13 11 9-15')}</g>`,
  // Everything is light here.
  gravity:
    `<path d="M6 84q44-22 88 0v12H6z" fill="#b9c6e8" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` +
    `<g class="float"><path d="M50 14l9 19 21 3-15 15 4 21-19-10-19 10 4-21-15-15 21-3z" fill="#ffbf2e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></g>`,
  // Push the ball in.
  goals:
    `<path d="M10 74V22h80v52" fill="none" stroke="${INK}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<path d="M10 74V22h80v52" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<path d="M24 28v36M38 28v36M62 28v36M76 28v36M14 40h72M14 54h72" stroke="#9a86a0" stroke-width="2.4"/>` +
    `<g class="shot"><circle cx="50" cy="76" r="17" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M50 68l8 6-3 9H45l-3-9z" fill="${INK}"/></g>`,
}

export const sticker = (kind: HintKind, words: string) =>
  `<div class="sticker ${kind}"><svg viewBox="0 0 100 100" aria-hidden="true">${PICTURES[kind]}</svg><b>${words}</b></div>`

/** An item that has to wait. */
export const padlock = `<svg class="padlock" viewBox="0 0 40 40" aria-hidden="true"><path d="M12 19v-6a8 8 0 0 1 16 0v6" fill="none" stroke="${INK}" stroke-width="7"/><path d="M12 19v-6a8 8 0 0 1 16 0v6" fill="none" stroke="#fff3dc" stroke-width="3.4"/><rect x="7" y="18" width="26" height="19" rx="5" fill="#ffbf2e" stroke="${INK}" stroke-width="2.6"/><circle cx="20" cy="27" r="3.4" fill="${INK}"/></svg>`
