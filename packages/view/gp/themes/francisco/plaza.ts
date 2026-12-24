import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Painter } from '../../signs'
import type { Stage } from '../../stage'
import { bench, crowd } from '../../town'
import { lantern } from './draw'
import { drum, mochiCat, platform, torii } from './festival'
import { cherry } from './flora'
import { kawara, noren, pane, shop } from './houses'
import { JAPANESE, KANJI, NEON, wallLetters } from './letters'
import {
  BRASS,
  COPPER,
  CREAM,
  DEEP,
  DUSK,
  GOLD,
  INK,
  LANTERN,
  PAPER,
  PLUM,
  RED,
} from './palette'

const LAP = JAPANTOWN.lap
/** Stations of the drum stages, and the side that each is on. */
export const TAIKO: readonly (readonly [s: number, lat: number])[] = [
  [24, -17.5],
  [46, -17.5],
  [34, 17.5],
]

/** Neon tubes, music notes and a microphone as tall as a house. */
function karaoke(b: Bag, far: boolean) {
  b.kind = KIND.stucco
  b.box('#4a2a66', 0, 6.5, 0, 22, 14, 10)
  b.kind = KIND.plain
  b.box('#33204c', 0, 13.8, 0, 23, 0.8, 11)
  b.kind = KIND.gloss
  b.box('#1f1836', 0, 1.9, 5.05, 21, 3.8, 0.2)
  b.kind = KIND.glass
  for (let i = 0; i < 6; i++) {
    b.phase = 0.3 + hash(i) * 0.6
    b.box(
      ['#ff9ad0', '#ffd98a', '#9deaff'][i % 3],
      -8.4 + i * 3.35,
      1.9,
      5.2,
      2.7,
      2.7,
      0.12,
    )
  }
  b.phase = 0
  b.kind = KIND.plain
  // Stripes of neon run up the front.
  b.glow = 0.75
  for (let i = 0; i < (far ? 4 : 9); i++) {
    const x = far ? -9 + i * 6 : -10 + i * 2.5
    b.box(
      ['#ff2f8f', '#28c8ff', '#ffb01f'][i % 3],
      x,
      4.1,
      5.2,
      far ? 3 : 1.6,
      0.16,
      0.16,
    )
    b.box(
      ['#28c8ff', '#ffb01f', '#ff2f8f'][i % 3],
      x,
      13.2,
      5.2,
      far ? 3 : 1.6,
      0.16,
      0.16,
    )
  }
  for (const x of [-10.6, 10.6]) b.box('#ff2f8f', x, 8.6, 5.2, 0.18, 9, 0.18)
  b.glow = 0
  if (far) return
  for (const x of [-8.6, 8.8])
    for (const y of [6.2, 9.6])
      pane(b, false, x, y, 5.02, 2.2, 2.2, '#33204c', x + y)
  // Notes that dance off the roof.
  for (const [x, y, c] of [
    [-8, 15.8, '#ffb01f'],
    [-5.2, 17, '#ff2f8f'],
    [-2.6, 15.6, '#28c8ff'],
  ] as const) {
    b.glow = 0.6
    ball(b, c, x, y, 2, 0.62, 0.5, 8, 5)
    b.box(c, x + 0.5, y + 1.3, 2, 0.18, 2.6, 0.18)
    b.box(c, x + 0.95, y + 2.4, 2, 1, 0.3, 0.18, { z: -0.3 })
    b.glow = 0
  }
  // The microphone.
  b.kind = KIND.metal
  b.tube('#3a3f55', 6, 13.6, 1, 0.75, 7.6, 20, 1, 1.05, 10)
  b.tube(GOLD, 7.55, 19.8, 1, 1.3, 7.75, 20.6, 1, 1.4, 10)
  b.kind = KIND.gloss
  ball(b, '#cfd8e4', 8.1, 22, 1, 1.9, 1.9, 12, 8)
  b.kind = KIND.plain
}

/** Tales of the great white rice cake, painted large. */
const poster: Painter = (ctx, w, h) => {
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#24366b')
  sky.addColorStop(0.62, '#ff9a6a')
  sky.addColorStop(0.63, '#1f6f8f')
  sky.addColorStop(1, '#12405f')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#ffd24a'
  ctx.beginPath()
  ctx.arc(w * 0.24, h * 0.4, h * 0.13, 0, 7)
  ctx.fill()
  // The rice cake rises from the waves, with a face.
  ctx.fillStyle = '#fffaf0'
  ctx.beginPath()
  ctx.ellipse(w * 0.6, h * 0.62, w * 0.26, h * 0.27, 0, Math.PI, 0)
  ctx.lineTo(w * 0.86, h * 0.72)
  ctx.lineTo(w * 0.34, h * 0.72)
  ctx.fill()
  ctx.fillStyle = '#2a2030'
  for (const x of [0.53, 0.67]) {
    ctx.beginPath()
    ctx.arc(w * x, h * 0.53, h * 0.022, 0, 7)
    ctx.fill()
  }
  ctx.lineWidth = 6
  ctx.strokeStyle = '#2a2030'
  ctx.beginPath()
  ctx.arc(w * 0.6, h * 0.55, h * 0.045, 0.3, 2.84)
  ctx.stroke()
  ctx.strokeStyle = '#eafcff'
  ctx.lineWidth = 9
  for (let k = 0; k < 3; k++) {
    ctx.beginPath()
    for (let x = 0; x <= 16; x++)
      ctx.lineTo((x * w) / 16, h * (0.72 + k * 0.08) + (x % 2 ? -9 : 9))
    ctx.stroke()
  }
  // A very small boat.
  ctx.fillStyle = '#e2472d'
  ctx.fillRect(w * 0.14, h * 0.67, w * 0.12, h * 0.03)
  ctx.fillStyle = '#fffaf0'
  ctx.beginPath()
  ctx.moveTo(w * 0.2, h * 0.5)
  ctx.lineTo(w * 0.27, h * 0.66)
  ctx.lineTo(w * 0.2, h * 0.66)
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#fffaf0'
  ctx.font = `900 ${h * 0.17}px "Barlow Condensed", Impact, sans-serif`
  ctx.fillText('MOCHI DICK', w / 2, h * 0.17)
  ctx.font = `900 ${h * 0.072}px "Barlow Condensed", Impact, sans-serif`
  ctx.fillText('TALES OF THE GREAT WHITE RICE CAKE', w / 2, h * 0.95)
}
/** Krista sings; the neighbours hold on. */
const singer: Painter = (ctx, w, h) => {
  ctx.fillStyle = '#32134f'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? '#ff5fb8' : '#58d8ff'
    ctx.beginPath()
    ctx.moveTo(w * 0.3, h * 0.55)
    ctx.arc(w * 0.3, h * 0.55, w, (i / 14) * 6.283, ((i + 0.5) / 14) * 6.283)
    ctx.globalAlpha = 0.35
    ctx.fill()
  }
  ctx.globalAlpha = 1
  ctx.fillStyle = '#ffcf4a'
  ctx.beginPath()
  ctx.ellipse(w * 0.3, h * 0.5, h * 0.27, h * 0.31, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#ffe2c4'
  ctx.beginPath()
  ctx.arc(w * 0.3, h * 0.5, h * 0.2, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#2a2030'
  for (const s of [-1, 1])
    ctx.fillRect(w * 0.3 + s * h * 0.09 - 8, h * 0.44, 16, 7)
  ctx.fillStyle = '#c2304a'
  ctx.beginPath()
  ctx.ellipse(w * 0.3, h * 0.59, h * 0.07, h * 0.085, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#cfd8e4'
  ctx.beginPath()
  ctx.arc(w * 0.3 + h * 0.13, h * 0.74, h * 0.07, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#fff8e8'
  ctx.textAlign = 'center'
  ctx.font = `900 ${h * 0.24}px "Barlow Condensed", Impact, sans-serif`
  ctx.fillText('LA', w * 0.62, h * 0.38)
  ctx.fillText('LA', w * 0.8, h * 0.62)
  ctx.fillStyle = '#ffcf4a'
  ctx.fillText('LAAA!', w * 0.68, h * 0.88)
}

/** An old theatre: white walls, a curved copper gable and a wide marquee. */
function theatre(b: Bag, far: boolean) {
  b.kind = KIND.stucco
  b.box('#f4ead6', 0, 6, 0, 26, 13, 12)
  b.kind = KIND.plain
  b.box(DUSK, 0, 1, 6.05, 26.2, 3, 0.2)
  for (let i = 0; i < 6; i++) {
    if (i === 2 || i === 3) continue
    b.box(RED, -11 + i * 4.4, 5.6, 6.2, 0.5, 11, 0.5)
  }
  kawara(b, far, '#3a4a78', 12.4, 26, 12, 3.6, 1.3, CREAM)
  // The marquee.
  b.box(DEEP, 0, 4.2, 8, 17, 0.5, 4.2)
  b.box(GOLD, 0, 4.5, 10.05, 17.2, 0.24, 0.2)
  b.box(GOLD, 0, 3.96, 10.05, 17.2, 0.24, 0.2)
  if (!far) {
    b.glow = 0.9
    for (let i = 0; i < 17; i++)
      b.box('#ffce6a', -8 + i, 3.86, 9.8, 0.24, 0.2, 0.24)
    b.glow = 0
  }
  // The curved gable over the doors.
  const n = far ? 4 : 12
  const yAt = (u: number) => 11 + 3.2 * Math.exp(-((u * 2) ** 2)) + 0.9 * u ** 4
  for (let i = 0; i < n; i++) {
    const [u0, u1] = [-1 + (2 * i) / n, -1 + (2 * (i + 1)) / n]
    const [x0, y0, x1, y1] = [u0 * 7.6, yAt(u0), u1 * 7.6, yAt(u1)]
    const len = Math.hypot(x1 - x0, y1 - y0) + 0.1
    const z = Math.atan2(y1 - y0, x1 - x0)
    b.box(COPPER[i % 3], (x0 + x1) / 2, (y0 + y1) / 2, 7, len, 0.45, 4, { z })
    if (!far)
      b.box(GOLD, (x0 + x1) / 2, (y0 + y1) / 2 - 0.05, 9.05, len, 0.6, 0.2, {
        z,
      })
  }
  plate(
    b,
    DEEP,
    Array.from({ length: 9 }, (_, i) => {
      const u = -1 + i / 4
      return [u * 6.8, yAt(u) - 0.4] as const
    }).concat([
      [6.8, 10.4],
      [-6.8, 10.4],
    ]),
    6.2,
    7.6,
  )
  // Doors that glow.
  b.kind = KIND.glass
  b.phase = 0.2
  b.box('#ffcf7a', 0, 2, 6.2, 9, 3, 0.14)
  b.phase = 0
  b.kind = KIND.plain
  if (far) return
  for (let i = -2; i < 3; i++) b.box('#6b3d2a', i * 2.2, 2, 6.3, 0.2, 3.2, 0.16)
  noren(b, 0, 3.7, 6.5, 8, INK, 8, 1.1)
  for (const x of [-10.4, -6.2, 6.2, 10.4])
    lantern(b, far, x, 3.7, 7.4, 0.7, LANTERN[0], 1.4)
}

/** A round pool with a carp of bronze that spits water. */
function fountain(b: Bag, far: boolean) {
  const n = far ? 8 : 16
  b.kind = KIND.rock
  lathe(
    b,
    '#b8bcc4',
    0,
    -0.4,
    0,
    [
      [4.6, 0],
      [4.6, 1.1],
      [4.1, 1.2],
      [4, 0.9],
    ],
    n,
  )
  b.kind = KIND.tile
  lathe(
    b,
    '#4fb6c4',
    0,
    0.35,
    0,
    [
      [4.1, 0],
      [0, 0.02],
    ],
    n,
  )
  b.kind = KIND.gloss
  pipe(
    b,
    BRASS,
    [
      [0, 0.2, 0],
      [0.1, 1.2, 0.5],
      [0, 2.2, 0.1],
      [0, 3, -0.7],
    ],
    (u) => 0.75 - Math.abs(u - 0.4) * 0.7,
    far ? 4 : 8,
  )
  plate(
    b,
    BRASS,
    [
      [-0.9, 3.8],
      [0.9, 3.8],
      [0, 2.8],
    ],
    -0.8,
    -0.95,
  )
  b.kind = KIND.plain
}

export function plantPlaza(stage: Stage) {
  let k = 0
  const tree = (s: number, lat: number, tall: number) => {
    const p = stage.sample(s)
    const at = stage.site(s, lat, p.y + 0.15)
    k++
    const seed = s * 0.7 + lat
    stage.land.cast(at.x, at.z, 3.4, 4, 0.3)
    stage.stand(at, (b, far) => {
      b.kind = KIND.rock
      b.box('#b8bcc4', 0, 0.2, 0, 2.6, 0.6, 2.6)
      b.kind = KIND.plain
      cherry(b, far, tall, seed)
    })
  }
  for (const s of [8, 60, 70]) tree(s, -16.5, 8.4)
  for (const s of [14, 36, 56, 72]) tree(s, -27, 9.4)
  for (const s of [12, 52, 70]) tree(s, 15.6, 7.6)
  void k
}

export function plaza(stage: Stage) {
  const { track } = stage
  // The great gate over the start.
  const p0 = stage.sample(0)
  const half = reach(p0, 1) + 2.2
  stage.stand(stage.onRoad(0), (b, far) => {
    torii(b, far, half, 15.5)
    b.box(DUSK, 0, 8.3, 0, half * 2 - 1, 0.24, 0.24)
  })
  stage.signs.add(
    'START',
    'check',
    p0.x,
    p0.y + 9.2,
    p0.z + 0.2,
    p0.yaw,
    13,
    2.6,
  )
  stage.signs.add(
    '日本町',
    KANJI.gold,
    p0.x,
    p0.y + 12.2,
    p0.z + 0.55,
    p0.yaw,
    3.6,
    1.7,
    false,
  )
  for (const lat of [-half + 1.6, half - 1.6]) {
    stage.stand(stage.onRoad(0, lat), (b, far) =>
      lantern(b, far, 0, 10.4, 0, 1.15, LANTERN[0], 1.5),
    )
    stage.lamp(stage.onRoad(0, lat), '#ff8a4a', 15, 1.2, 8)
  }
  // Drum stages on both sides.
  for (const [s, lat] of TAIKO) {
    const p = stage.sample(s)
    const at = stage.site(s, lat, p.y + 0.15)
    stage.stand(at, (b, far) => {
      platform(b, far, 11)
      drum(b, far, 0, 3.2, -0.6, 1.5)
      for (const x of [-3.6, 3.6]) drum(b, far, x, 2.5, 0.1, 0.95)
    })
    stage.lamp(at, '#ffb45a', 14, 1.3, 5)
    stage.letter(at, '祭', 6.95, 2.95, 4.4, 1.5, KANJI.red)
    crowd(stage, s - 7, lat + Math.sign(lat) * 1, 4)
  }
  crowd(stage, 62, -14, 9)
  crowd(stage, 10, 14.4, 7)
  crowd(stage, 68, 14.4, 8)
  crowd(stage, LAP - 14, 14, 7)

  // The east side: karaoke, the theatre and shops.
  const y = p0.y + 0.15
  const sing = stage.site(14, 32, y)
  stage.stand(sing, karaoke)
  stage.letter(sing, "KRISTA'S KARAOKE", 11.4, 5.3, 16, 2.6, NEON.pink)
  stage.letter(sing, 'SORRY, NEIGHBOURS', 5.2, 5.3, 9, 1.4, NEON.blue)
  const face = (
    at: typeof sing,
    key: string,
    draw: Painter,
    up: number,
    out: number,
    w: number,
    h: number,
    along: number,
  ) =>
    stage.signs.picture(
      key,
      2,
      draw,
      at.x - Math.sin(at.yaw) * out + Math.cos(at.yaw) * along,
      at.y + up,
      at.z + Math.cos(at.yaw) * out + Math.sin(at.yaw) * along,
      at.yaw,
      w,
      h,
      { lit: true },
    )
  face(sing, 'singer', singer, 8.1, 5.25, 9, 4, 0)
  stage.lamp({ ...sing, x: sing.x - 7 }, '#ff4fa3', 19, 1.8, 6)
  const show = stage.site(50, 34, y)
  stage.stand(show, theatre)
  face(show, 'mochi dick', poster, 7.4, 6.3, 10, 5, -7.4)
  face(show, 'mochi dick', poster, 7.4, 6.3, 10, 5, 7.4)
  stage.letter(show, 'NOW SHOWING: MOCHI DICK', 4.95, 10.2, 15, 1.5, NEON.gold)
  stage.letter(show, '大劇場', 9.4, 7.8, 5, 1.7, KANJI.gold)
  stage.lamp({ ...show, x: show.x - 9 }, '#ffb347', 20, 1.6, 4)
  for (const [i, s] of [68, 77].entries()) {
    const at = stage.site(s, 28.5, y)
    stage.stand(at, (b, far) => shop(b, far, i + 3))
    stage.lamp({ ...at, x: at.x - 5 }, '#ffc27a', 12, 1, 3)
    stage.letter(
      at,
      ['抹茶', 'PAPER CRANE BOOKS'][i],
      4.7,
      4.3,
      i ? 7 : 4,
      1.3,
      i ? KANJI.cream : KANJI.ink,
    )
  }
  // The west side stays low: over it rises the tower.
  const pool = stage.site(68, -24, y)
  stage.stand(pool, fountain)
  stage.lamp(pool, '#7fd8ff', 11, 1, 2)
  for (const s of [30, 40, 54])
    stage.close(stage.site(s, -24.5, y), (b) => bench(b, '#a8573a'))
  const cat = stage.site(4, -22, y)
  stage.stand(
    cat,
    (b, far) => {
      b.box(RED, 0, 0.6, 0, 6, 1.4, 5.4)
      b.box(GOLD, 0, 1.24, 0, 6.2, 0.18, 5.6)
      b.place(cat.x, cat.y + 1.3, cat.z, cat.yaw)
      mochiCat(b, far, 2)
    },
    1,
    0,
  )
  wallLetters(stage, cat, '福', [DUSK, GOLD, GOLD], 0.6, 2.82, 2, 1)
  stage.notice(56, -13.2, 'PEACE PLAZA', 5, 1.4, 'street', 3.4)
  void track
  void PAPER
  void PLUM
  void JAPANESE
}
