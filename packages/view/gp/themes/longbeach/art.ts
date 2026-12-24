import { hash } from '../../mesh'
import { love } from './kit'

type Ctx = CanvasRenderingContext2D

const COAL = '#2a1f1c'
const FUR = '#6f4d36'
const LIGHT = '#8f6648'
const MILK = '#fff6ea'

/** Jojo's face for posters: a round tabby with a white muzzle. `r` is half of it. */
export function tabby(
  c: Ctx,
  x: number,
  y: number,
  r: number,
  { shades = false, yawn = false, asleep = false } = {},
) {
  const dot = (
    color: string,
    dx: number,
    dy: number,
    rx: number,
    ry = rx,
    turn = 0,
  ) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, turn, 0, 7)
    c.fill()
  }
  const shape = (color: string, pts: readonly [number, number][]) => {
    c.fillStyle = color
    c.beginPath()
    for (const [dx, dy] of pts) c.lineTo(x + dx * r, y + dy * r)
    c.fill()
  }
  const line = (
    pts: readonly [number, number][],
    wide: number,
    color = COAL,
  ) => {
    c.strokeStyle = color
    c.lineWidth = wide * r
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.beginPath()
    for (const [dx, dy] of pts) c.lineTo(x + dx * r, y + dy * r)
    c.stroke()
  }
  for (const s of [-1, 1]) {
    shape(FUR, [
      [s * 0.94, -0.12],
      [s * 0.9, -1.08],
      [s * 0.2, -0.66],
    ])
    shape('#e8a49a', [
      [s * 0.8, -0.34],
      [s * 0.8, -0.86],
      [s * 0.42, -0.62],
    ])
  }
  dot(FUR, 0, 0, 1, 0.86)
  dot(FUR, 0, 0.22, 1.06, 0.68)
  dot(LIGHT, 0, -0.5, 0.42, 0.26)
  // Stripes: an M on her brow, and three on each cheek.
  line(
    [
      [-0.36, -0.4],
      [-0.3, -0.76],
      [-0.1, -0.46],
    ],
    0.08,
  )
  line(
    [
      [0.36, -0.4],
      [0.3, -0.76],
      [0.1, -0.46],
    ],
    0.08,
  )
  line(
    [
      [0, -0.8],
      [0, -0.5],
    ],
    0.08,
  )
  for (const s of [-1, 1])
    for (const k of [0, 1, 2])
      line(
        [
          [s * 0.98, -0.12 + k * 0.24],
          [s * (0.68 - k * 0.02), 0.02 + k * 0.2],
        ],
        0.075,
      )
  dot(MILK, 0, 0.44, 0.52, 0.36)
  dot(MILK, 0, 0.12, 0.13, 0.4)
  for (const s of [-1, 1]) dot(MILK, s * 0.24, 0.36, 0.3, 0.24)
  if (yawn) {
    dot('#5a1c26', 0, 0.56, 0.36, 0.34)
    dot('#ee7f90', 0, 0.72, 0.24, 0.16)
    for (const s of [-1, 1])
      shape('#ffffff', [
        [s * 0.24, 0.3],
        [s * 0.12, 0.28],
        [s * 0.17, 0.46],
      ])
  } else
    for (const s of [-1, 1])
      line(
        [
          [0, 0.32],
          [s * 0.1, 0.44],
          [s * 0.26, 0.42],
        ],
        0.04,
      )
  shape('#e8788a', [
    [-0.13, 0.16],
    [0.13, 0.16],
    [0, 0.3],
  ])
  if (shades) {
    c.fillStyle = '#ff4f8b'
    c.fillRect(x - r * 0.9, y - r * 0.2, r * 1.8, r * 0.1)
    for (const s of [-1, 1]) {
      love(c, '#ff4f8b', x + s * r * 0.44, y - r * 0.08, r * 0.4)
      love(c, '#4a1230', x + s * r * 0.44, y - r * 0.09, r * 0.28)
    }
  } else
    for (const s of [-1, 1]) {
      if (asleep || yawn) {
        line(
          [
            [s * 0.24, -0.1],
            [s * 0.42, -0.02],
            [s * 0.62, -0.12],
          ],
          0.06,
        )
        continue
      }
      dot(COAL, s * 0.42, -0.1, 0.25, 0.2)
      dot('#c9b23c', s * 0.42, -0.1, 0.21, 0.165)
      dot('#120c0a', s * 0.42, -0.1, 0.07, 0.15)
      dot('#ffffff', s * 0.42 + 0.06, -0.16, 0.045)
      // She has seen it all: her lids are half down.
      dot(FUR, s * 0.42, -0.24, 0.27, 0.12)
      line(
        [
          [s * 0.18, -0.14],
          [s * 0.66, -0.17],
        ],
        0.035,
      )
    }
  for (const s of [-1, 1])
    for (const k of [0, 1, 2])
      line(
        [
          [s * 0.42, 0.38 + k * 0.07],
          [s * 1.24, 0.24 + k * 0.16],
        ],
        0.014,
        '#ffffff',
      )
}

export function say(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  wide: number,
  edge = '#2a1a6a',
) {
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.font = `900 ${size}px "Barlow Condensed", Impact, sans-serif`
  c.lineWidth = size * 0.16
  c.lineJoin = 'round'
  c.strokeStyle = edge
  c.strokeText(text, x, y, wide)
  c.fillStyle = color
  c.fillText(text, x, y, wide)
}

/** The glass of the pinball machine: Jojo, champion by sitting on it. */
export function backglass(c: Ctx, wide: number, h: number) {
  const w = wide * 2
  c.scale(0.5, 1)
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#1d1558')
  sky.addColorStop(0.5, '#b32a86')
  sky.addColorStop(1, '#ff8f4e')
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  // Rays from behind the champion.
  for (let i = 0; i < 24; i += 2) {
    const a = (i / 24) * Math.PI * 2
    c.fillStyle = 'rgba(255, 214, 107, 0.28)'
    c.beginPath()
    c.moveTo(w / 2, h * 0.62)
    c.lineTo(w / 2 + Math.cos(a) * w, h * 0.62 + Math.sin(a) * w)
    c.lineTo(w / 2 + Math.cos(a + 0.26) * w, h * 0.62 + Math.sin(a + 0.26) * w)
    c.fill()
  }
  c.fillStyle = '#ffffff'
  for (let i = 0; i < 70; i++) {
    c.beginPath()
    c.arc(hash(i) * w, hash(i * 3) * h * 0.4, 1 + hash(i * 7) * 3, 0, 7)
    c.fill()
  }
  // The wheel and the coaster, far away.
  c.strokeStyle = '#ffd66b'
  c.lineWidth = 5
  for (const r of [86, 60]) {
    c.beginPath()
    c.arc(w * 0.17, h * 0.42, r, 0, 7)
    c.stroke()
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2
    c.beginPath()
    c.moveTo(w * 0.17, h * 0.42)
    c.lineTo(w * 0.17 + Math.cos(a) * 86, h * 0.42 + Math.sin(a) * 86)
    c.stroke()
  }
  c.strokeStyle = '#fff6ea'
  c.lineWidth = 8
  c.beginPath()
  for (let i = 0; i <= 60; i++)
    c.lineTo(
      w * (0.66 + i * 0.0057),
      h * (0.5 + Math.sin(i * 0.34) * 0.1 * (1 - i / 80)),
    )
  c.stroke()
  // The wave.
  c.fillStyle = '#1fa3b4'
  c.beginPath()
  c.moveTo(0, h)
  for (let i = 0; i <= 80; i++)
    c.lineTo((i / 80) * w, h * (0.86 + 0.03 * Math.sin(i * 0.7)))
  c.lineTo(w, h)
  c.fill()
  tabby(c, w / 2, h * 0.62, h * 0.33, { shades: true })
  say(c, 'THE PIKE', w / 2, h * 0.2, 118, '#ffe27a', w * 0.62)
  say(c, 'BEST EVER', w * 0.16, h * 0.76, 50, '#7df3ff', w * 0.24)
  say(c, 'JOJO', w * 0.16, h * 0.93, 92, '#ffffff', w * 0.24)
  say(c, 'BY SITTING', w * 0.84, h * 0.76, 50, '#7df3ff', w * 0.24)
  say(c, 'ON IT', w * 0.84, h * 0.93, 92, '#ffffff', w * 0.24)
}
