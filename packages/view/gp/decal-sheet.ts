import { canvasTex } from './mesh'
import type * as T from 'three'

/** Stickers for karts and their drivers, all drawn on one sheet. */

/** Pixels along the sheet, and along one of its cells. */
const SIDE = 1024
const CELL = 128

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void
type Sticker = {
  at: [col: number, row: number]
  size: [number, number]
  draw: Draw
}

const font = (px: number, face = 'Racing Sans One') =>
  `400 ${px}px "${face}", "Barlow Condensed", Impact, sans-serif`
const text = (
  c: CanvasRenderingContext2D,
  words: string,
  x: number,
  y: number,
  px: number,
  fill: string,
  line?: string,
  wide = 1e4,
) => {
  c.font = font(px)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  if (line) {
    c.strokeStyle = line
    c.lineWidth = px * 0.16
    c.strokeText(words, x, y, wide)
  }
  c.fillStyle = fill
  c.fillText(words, x, y, wide)
}
/** A race number in a white circle. */
const roundel =
  (n: string, ink: string, rim: string, paper = '#fffdf6'): Draw =>
  (c, w, h) => {
    c.fillStyle = rim
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.49, 0, 7)
    c.fill()
    c.fillStyle = paper
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.42, 0, 7)
    c.fill()
    text(
      c,
      n,
      w / 2,
      h * 0.53,
      h * (n.length > 1 ? 0.52 : 0.68),
      ink,
      undefined,
      w * 0.68,
    )
  }
/** A pill with a word on it. */
const patch =
  (words: string, ink: string, paper: string, rim = ink): Draw =>
  (c, w, h) => {
    c.fillStyle = rim
    c.beginPath()
    c.roundRect(2, 2, w - 4, h - 4, h * 0.2)
    c.fill()
    c.fillStyle = paper
    c.beginPath()
    c.roundRect(h * 0.09, h * 0.09, w - h * 0.18, h * 0.82, h * 0.14)
    c.fill()
    text(c, words, w / 2, h * 0.54, h * 0.62, ink, undefined, w * 0.84)
  }

/** The number and the plate of each driver, by seat in the crew. */
const NUMBERS: [string, string, string][] = [
  ['1', '#c81e1e', '#ffc21f'],
  ['7', '#1d5fc4', '#ffffff'],
  ['4', '#5b3a20', '#7ad04a'],
  ['8', '#1f6b3a', '#ffd34d'],
  ['2', '#2f4a2c', '#e7c078'],
  ['3', '#7a4a24', '#ff7ab8'],
  ['6', '#c0231b', '#f1c54a'],
  ['0', '#5a3b28', '#ff6fa8'],
  ['5', '#22406b', '#ff9d2e'],
  ['9', '#17618a', '#ffd34d'],
]
const PLATES = [
  'BLAZE',
  'HOPPER',
  'BIG BEAR',
  'MOSSY',
  'GOODBOY',
  'MOO-VE',
  'LUCKY 8',
  'ZZZZZZZ',
  'MINE MINE',
  'BEEP BEEP',
]

const sheet: Record<string, Sticker> = {}
NUMBERS.forEach(([n, ink, rim], i) => {
  sheet[`no${i}`] = {
    at: [i % 8, Math.floor(i / 8)],
    size: [1, 1],
    draw: roundel(n, ink, rim),
  }
})
PLATES.forEach((words, i) => {
  sheet[`plate${i}`] = {
    at: [(i % 4) * 2, 2 + Math.floor(i / 4) * 0.5],
    size: [2, 0.5],
    draw: patch(words, '#22345c', '#fdf6e4', '#22345c'),
  }
})
const words: [string, string, string, string][] = [
  ['oil', 'SNOT OIL', '#fff', '#1f7a4d'],
  ['cheese', 'GOUDA GRIP', '#6b3d00', '#ffce3a'],
  ['nap', 'NAP MOTOR CO', '#fff', '#7a4fb5'],
  ['wing', 'WING IT AIR', '#fff', '#2464c8'],
  ['hay', 'HAY FEVER', '#33501e', '#ffe48a'],
  ['chomp', 'CHOMP TIRES', '#fff', '#c22a1e'],
  ['fish', 'FISH & QUIPS', '#fff', '#0d7f94'],
  ['log', 'PURE TIMBER', '#fff2d0', '#6b3f1f'],
  ['turbo', 'TURBO-ISH', '#1a1a2a', '#ff9d2e'],
  ['bone', 'BONE DRY', '#28344a', '#f2efe6'],
  ['cake', 'RICE SPEED', '#c0231b', '#fff'],
  ['wow', 'WOW! SUCH FAST', '#fff', '#e2468a'],
]
words.forEach(([name, line, ink, paper], i) => {
  sheet[name] = {
    at: [(i % 4) * 2, 3.5 + Math.floor(i / 4) * 0.5],
    size: [2, 0.5],
    draw: patch(line, ink, paper, ink),
  }
})
sheet.tyre = {
  at: [0, 5],
  size: [8, 0.5],
  // Raised letters round a sidewall.
  draw: (c, w, h) => {
    for (let i = 0; i < 2; i++) {
      text(c, 'CHOMP', w * (0.15 + i * 0.5), h * 0.54, h * 0.98, '#f6f1e2')
      text(c, 'GRAND PRIX', w * (0.36 + i * 0.5), h * 0.54, h * 0.62, '#ffc53a')
    }
  },
}
sheet.dial = {
  at: [2, 1],
  size: [1, 1],
  draw: (c, w, h) => {
    c.fillStyle = '#10131c'
    c.beginPath()
    c.arc(w / 2, h / 2, w * 0.5, 0, 7)
    c.fill()
    c.translate(w / 2, h / 2)
    for (let i = 0; i <= 10; i++) {
      c.save()
      c.rotate(-2.3 + i * 0.46)
      c.fillStyle = i > 7 ? '#ff4b38' : '#f4f1e6'
      c.fillRect(-2, -h * 0.44, 4, i % 2 ? h * 0.08 : h * 0.14)
      c.restore()
    }
    c.rotate(1.1)
    c.fillStyle = '#ff7a2a'
    c.beginPath()
    c.moveTo(-4, 6)
    c.lineTo(0, -h * 0.36)
    c.lineTo(4, 6)
    c.fill()
  },
}
sheet.flag = {
  at: [3, 1],
  size: [2, 1],
  draw: (c, w, h) => {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = (i + j) % 2 ? '#15171f' : '#fbfaf4'
        c.fillRect((i * w) / 8, (j * h) / 4, w / 8 + 1, h / 4 + 1)
      }
  },
}
sheet.star = {
  at: [5, 1],
  size: [1, 1],
  draw: (c, w, h) => {
    c.fillStyle = '#ffd23a'
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = w * (i % 2 ? 0.22 : 0.48)
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2
      c.lineTo(w / 2 + Math.cos(a) * r, h * 0.52 + Math.sin(a) * r)
    }
    c.fill()
  },
}
sheet.paw = {
  at: [6, 1],
  size: [1, 1],
  draw: (c, w, h) => {
    c.fillStyle = '#fff6e6'
    c.beginPath()
    c.ellipse(w / 2, h * 0.66, w * 0.25, h * 0.2, 0, 0, 7)
    for (const [x, y] of [
      [0.2, 0.42],
      [0.39, 0.25],
      [0.61, 0.25],
      [0.8, 0.42],
    ]) {
      c.moveTo(w * x, h * y)
      c.ellipse(w * x, h * y, w * 0.095, h * 0.13, 0, 0, 7)
    }
    c.fill()
  },
}

/** What every box asks. White, with room round it. */
sheet.ask = {
  at: [4, 6],
  size: [2, 2],
  draw: (c, w, h) => {
    c.font = `900 ${h * 0.92}px "Arial Rounded MT Bold", Arial, sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    c.strokeStyle = c.fillStyle = '#ffffff'
    c.lineWidth = w * 0.035
    c.strokeText('?', w / 2, h * 0.55)
    c.fillText('?', w / 2, h * 0.55)
  },
}

/** Shirt numbers with a keyline. */
for (const [i, n] of ['3', '7'].entries())
  sheet['shirt' + n] = {
    at: [i * 2, 6],
    size: [2, 2],
    draw: (c, w, h) =>
      text(c, n, w / 2, h * 0.54, h * 0.98, '#ffffff', undefined, w * 0.9),
  }

export type StickerName = string

/** Where a sticker lies on the sheet: left, bottom, right, top. */
export function placeOf(name: StickerName): [number, number, number, number] {
  const s = sheet[name]
  if (!s) throw Error(`No sticker called ${name}.`)
  const k = CELL / SIDE
  const e = 1 / SIDE
  const [x, y] = [s.at[0] * k, s.at[1] * k]
  return [x + e, 1 - y - s.size[1] * k + e, x + s.size[0] * k - e, 1 - y - e]
}

let tex: T.Texture | null = null
export function stickers() {
  if (tex) return tex
  tex = canvasTex(SIDE, SIDE, (c) => {
    for (const s of Object.values(sheet)) {
      c.save()
      c.translate(s.at[0] * CELL, s.at[1] * CELL)
      c.beginPath()
      c.rect(0, 0, s.size[0] * CELL, s.size[1] * CELL)
      c.clip()
      s.draw(c, s.size[0] * CELL, s.size[1] * CELL)
      c.restore()
    }
  })
  tex.anisotropy = 8
  return tex
}
