// Short words share a slot of the sign atlas, two or three to a sheet.
import type { Painter, SignLook } from '../../signs'
import type { Site, Stage } from '../../stage'
import { words } from './pictures'

const BLUE: SignLook = { back: '#2352b8', edge: '#ffc531', ink: '#ffffff' }
const WOOD: SignLook = { back: '#8a5733', edge: '#f0d2a0', ink: '#fff0cf' }
const CARD: SignLook = { back: '#ffffff', edge: '#1d2b57', ink: '#e5382f' }
const look = (back: string, ink: string, edge = '#ffffff'): SignLook => ({
  back,
  ink,
  edge,
})

const SHEETS: [text: string, look: SignLook][][] = [
  [
    ['FIRST BASE', BLUE],
    ['SECOND BASE', BLUE],
  ],
  [
    ['THIRD BASE', BLUE],
    ['(ASK JED)', WOOD],
  ],
  [
    ['PATH', look('#2fa05a', '#ffffff')],
    ['SPLASH!', look('#1f8bd6', '#ffffff')],
  ],
  [
    ['EMERSON', look('#1f8bd6', '#ffffff')],
    ['ELIZA', look('#e0508f', '#ffffff')],
    ['EVERLYN', look('#8d5bd0', '#ffffff')],
  ],
  [
    ['10', CARD],
    ['9.9', CARD],
    ['ADVICE FREE', WOOD],
  ],
  // The three who run this place, and what they have to say about it.
  [
    ["EMERSON'S SKY RAMP", look('#1f8bd6', '#ffffff')],
    ["ELIZA'S PITCHES", look('#e0508f', '#ffffff')],
    ["EVERLYN'S DUCK", look('#8d5bd0', '#ffffff')],
  ],
  [
    ['HELMET: YES. BRAKES: NO.', look('#ffc531', '#1d2b57', '#1d2b57')],
    ["TODAY'S PITCH: EXTRA SPICY", look('#ffc531', '#1d2b57', '#1d2b57')],
    ['THIS DUCK DOES NOT SHARE', look('#ffc531', '#1d2b57', '#1d2b57')],
  ],
  [
    ['LIGHTS BY JED. LEVEL BY NOBODY.', WOOD],
    ['GARAGE SALE. KIDS NOT INCLUDED.', look('#e5532d', '#fff8ec')],
    ['KOI WITH RIGHT OF WAY', look('#2fa05a', '#ffffff')],
  ],
  // Adverts for the wall of the ballpark. None of these firms exist.
  [
    ['NAPS. NOW IN 3 SIZES', look('#ffc531', '#1d2b57', '#1d2b57')],
    ['BROCCOLI. IT IS FINE.', look('#2fa05a', '#ffffff')],
  ],
  [
    ['ONE LEFT SOCK: ALWAYS OPEN', look('#e5532d', '#fff8ec')],
    ['BIG SPOON SOUP CO.', look('#fff8ec', '#c2347a', '#c2347a')],
  ],
  [
    ['MOSTLY MELON', look('#ff7f9c', '#ffffff', '#2fa05a')],
    ['HATS FOR DUCKS', look('#5fc4e8', '#1d2b57', '#ffffff')],
  ],
]
export const ADVERTS = SHEETS.slice(8).flatMap((s) => s.map(([text]) => text))

const painter =
  (sheet: [string, SignLook][]): Painter =>
  (ctx, w, h) => {
    const cell = w / sheet.length
    sheet.forEach(([text, o], i) => {
      ctx.fillStyle = o.back
      ctx.fillRect(i * cell, 0, cell, h)
      ctx.strokeStyle = o.edge
      ctx.lineWidth = 6
      ctx.strokeRect(i * cell + 6, 6, cell - 12, h - 12)
      // Long slogans take two lines, or three in a narrow cell.
      const n = text.length <= 12 ? 1 : cell < 200 && text.length > 16 ? 3 : 2
      const lines = split(text, n)
      const high = [0.62, 0.4, 0.29][n - 1]
      lines.forEach((line, k) =>
        words(
          ctx,
          line,
          (i + 0.5) * cell,
          h * (0.52 + (k - (n - 1) / 2) * [0, 0.4, 0.29][n - 1] + 0.02),
          h * high,
          o.ink,
          cell - 30,
        ),
      )
    })
  }

/** Breaks a slogan into lines of about the same length. */
function split(text: string, n: number): string[] {
  if (n < 2) return [text]
  const goal = text.length / n
  let best = 0
  for (let i = 0; i < text.length; i++)
    if (text[i] === ' ' && Math.abs(i - goal) < Math.abs(best - goal)) best = i
  if (!best) return [text]
  return [text.slice(0, best), ...split(text.slice(best + 1), n - 1)]
}

/** Like `stage.letter`, for the words above. */
export function tag(
  stage: Stage,
  at: Site,
  text: string,
  up: number,
  out: number,
  w: number,
  h: number,
  along = 0,
  back = false,
) {
  const n = SHEETS.findIndex((s) => s.some(([t]) => t === text))
  const sheet = SHEETS[n]
  const i = sheet.findIndex(([t]) => t === text)
  const sin = Math.sin(at.yaw)
  const cos = Math.cos(at.yaw)
  stage.signs.picture(
    `tags${n}`,
    1,
    painter(sheet),
    at.x - sin * out + cos * along,
    at.y + up,
    at.z + cos * out + sin * along,
    at.yaw,
    w,
    h,
    { back, lit: true, part: [i / sheet.length, (i + 1) / sheet.length] },
  )
}
