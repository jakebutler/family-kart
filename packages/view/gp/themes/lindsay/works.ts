// The great works of the course: packing house, fruit crate, flume, canal,
// railway. They follow the road, so most are built from its samples.
import { keyed } from '../../../../gp/track'
import type { GpBlock, GpSample } from '../../../../gp/types'
import { beam, median, put, sampleAt } from '../../course'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { folk } from './folk'
import { crate, pane } from './models'
import {
  CREAM,
  FLUME,
  HALL,
  INK,
  LEAF,
  LIP,
  ORANGE,
  PEEL,
  pickOf,
  RAIL,
  RED,
  TIMBER,
  WHITE,
} from './place'

const GREEN = '#3f8f6a'
const STEEL = '#c3ced4'

/**
 * Draws in the road's own frame at `s`: x is metres to the right, y up from the
 * road, and z points back at coming drivers.
 */
function across(stage: Stage, s: number, draw: (b: Bag, far: boolean) => void) {
  const p = stage.sample(s)
  stage.plot.at(p.s).forEach((b, level) => {
    b.place(p.x, p.y, p.z, p.yaw)
    draw(b, level === 1)
    b.home()
    b.kind = KIND.plain
    b.wet = 0
  })
}

/** The same shape, near and far, for something that has its own place. */
function both(stage: Stage, s: number, draw: (b: Bag, far: boolean) => void) {
  stage.plot.at(s).forEach((b, level) => draw(b, level === 1))
}

// ---- Packing house ------------------------------------------------------

const BAY = 10.2

/** One bay of the hall: walls, posts, truss and roof. */
function bay(b: Bag, far: boolean, n: number) {
  const { half, eave, ridge } = HALL
  const d = BAY
  for (const s of [-1, 1]) {
    // White boards outside, green ones along the floor inside.
    b.kind = KIND.wood
    b.foot = 0.92
    b.box('#fff8e8', s * (half + 0.2), eave / 2 - 0.6, 0, 0.3, eave + 1.2, d)
    if (!far) {
      b.box(GREEN, s * (half - 0.02), 1.2, 0, 0.16, 2.4, d)
      b.kind = KIND.plain
      b.box(ORANGE, s * (half - 0.04), 2.5, 0, 0.2, 0.22, d)
      // High windows, open to the sky.
      for (const z of [-2.5, 2.5]) {
        b.box('#e9dcc0', s * half, 8.3, z, 0.7, 2.5, 3.2)
        b.glow = 0.4
        b.box('#cfeeff', s * half, 8.3, z, 0.8, 2.1, 2.8)
        b.glow = 0
        b.box('#e9dcc0', s * half, 8.3, z, 0.84, 0.12, 2.8)
        b.box('#e9dcc0', s * half, 8.3, z, 0.84, 2.1, 0.12)
      }
    }
    b.foot = 0.8
    b.kind = KIND.wood
    b.box('#c98d52', s * (half - 0.45), eave / 2, d / 2, 0.42, eave, 0.42)
    // The roof, in rusty red sheets, up to the open lantern.
    b.kind = KIND.metal
    const run = half + 1.2 - 3
    const rise = ridge - 1.6 - eave
    b.box(
      n % 2 ? '#d5603a' : '#cc5733',
      s * (3 + run / 2),
      eave + rise / 2 - 0.1,
      0,
      Math.hypot(run, rise) + 0.3,
      0.24,
      d + 0.04,
      { z: -s * Math.atan2(rise + 0.4, run) },
    )
    // Its lantern: daylight falls in below a small second roof.
    b.box('#d5603a', s * 2, ridge + 1.1, 0, 4.4, 0.2, d + 0.04, {
      z: -s * 0.24,
    })
    b.kind = KIND.plain
    if (far) continue
    b.box(WHITE, s * 3.2, ridge - 1.2, d / 2, 0.24, 3.2, 0.24)
    b.box(WHITE, s * 3.2, ridge - 1.2, 0, 0.14, 3.2, 0.14)
  }
  if (far) return
  // The truss.
  b.kind = KIND.wood
  const z = d / 2
  b.box('#b97c44', 0, eave - 0.1, z, half * 2, 0.42, 0.3)
  for (const s of [-1, 1]) {
    b.box(
      '#b97c44',
      s * (half / 2 + 0.4),
      eave + 2,
      z,
      half + 0.4,
      0.36,
      0.28,
      { z: -s * Math.atan2(ridge - 1.8 - eave, half - 2.6) },
    )
    for (const [x, h] of [
      [4.6, 3.6],
      [9, 1.8],
    ])
      b.box('#a8703f', s * x, eave + h / 2, z, 0.2, h, 0.2)
    b.box('#a8703f', s * 6.8, eave + 1.5, z, 4.8, 0.2, 0.2, { z: s * 0.5 })
  }
  b.kind = KIND.plain
  // A lamp over the belts.
  const x = n % 2 ? -7 : 1.5
  b.tube(INK, x, eave - 0.2, z, 0.03, x, 9.9, z, 0.03, 3)
  lathe(
    b,
    GREEN,
    x,
    9.2,
    z,
    [
      [0.85, 0],
      [0.3, 0.5],
      [0.12, 0.75],
      [0, 0.8],
    ],
    9,
  )
  b.glow = 1
  ball(b, '#ffe6a0', x, 9.15, z, 0.32, 0.26, 7, 4)
  b.glow = 0
}

/** The end walls: a tall false front with a doorway for a whole race. */
function gate(b: Bag, far: boolean, front: boolean) {
  const { half, eave, ridge } = HALL
  const door = 10.9
  const top = 11.3
  const out = front ? 0.4 : -0.4
  b.kind = KIND.wood
  b.foot = 0.92
  for (const s of [-1, 1])
    b.box(
      '#fff8e8',
      s * ((door + half + 0.7) / 2 + 0.3),
      eave / 2,
      0,
      half + 0.4 - door,
      eave + 2,
      0.5,
    )
  b.foot = 0.8
  // Steps up to a flat top, like a mission front.
  plate(
    b,
    '#fff8e8',
    [
      [-half - 0.7, top],
      [half + 0.7, top],
      [half + 0.7, 14.4],
      [10.4, 14.4],
      [10.4, 16.6],
      [6.8, 16.6],
      [6.8, ridge + 3.4],
      [-6.8, ridge + 3.4],
      [-6.8, 16.6],
      [-10.4, 16.6],
      [-10.4, 14.4],
      [-half - 0.7, 14.4],
    ],
    -0.25,
    0.25,
  )
  b.kind = KIND.plain
  for (const [x, y, w] of [
    [0, ridge + 3.5, 14.2],
    [8.7, 16.7, 4],
    [-8.7, 16.7, 4],
    [12.6, 14.5, 4.4],
    [-12.6, 14.5, 4.4],
  ])
    b.box(ORANGE, x, y, 0, w, 0.34, 0.9)
  // The doorway, striped so that nobody misses it.
  const n = far ? 5 : 14
  for (let i = 0; i < n; i++) {
    const w = (door * 2 + 1) / n
    b.box(
      i % 2 ? CREAM : RED,
      -door - 0.5 + (i + 0.5) * w,
      top,
      out,
      w,
      0.7,
      0.5,
    )
  }
  for (const s of [-1, 1])
    for (let i = 0; i < (far ? 3 : 8); i++) {
      const h = top / (far ? 3 : 8)
      b.box(
        i % 2 ? CREAM : RED,
        s * (door + 0.35),
        (i + 0.5) * h,
        out,
        0.7,
        h,
        0.5,
      )
    }
  if (!front) return
  // Sliding doors, rolled back to either side.
  b.kind = KIND.wood
  for (const s of [-1, 1]) {
    b.box(GREEN, s * 17.6, 5, 0.7, 6, 10, 0.3)
    b.kind = KIND.plain
    if (!far) {
      for (const r of [0.99, -0.99])
        b.box(CREAM, s * 17.6, 5, 0.9, 10.6, 0.5, 0.12, { z: r })
      for (const [x, y, w, h] of [
        [17.6, 0.4, 6, 0.5],
        [17.6, 9.7, 6, 0.5],
        [14.8, 5, 0.5, 10],
        [20.4, 5, 0.5, 10],
      ])
        b.box(CREAM, s * x, y, 0.92, w, h, 0.14)
    }
    b.kind = KIND.wood
  }
  b.kind = KIND.plain
  b.box(INK, 0, 10.6, 0.75, 42, 0.24, 0.2)
  // The mark of the house: half an orange, sliced open.
  slice(b, far, 0, ridge - 1.1, 0.5, 2.7)
}

/** Half an orange, cut open to the front. */
export function slice(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const n = far ? 10 : 20
  const ring = (c: string, r0: number, r1: number, out: number) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2
      const a1 = ((i + 1) / n) * Math.PI * 2
      const at = (a: number, q: number) =>
        b.vert(x + Math.cos(a) * q, y + Math.sin(a) * q, z + out, ink(c))
      const v = [at(a0, r0), at(a1, r0), at(a0, r1), at(a1, r1)]
      if (r0 > 0) b.tri(v[0], v[2], v[1])
      b.tri(v[1], v[2], v[3])
    }
  }
  ring(PEEL, r * 0.9, r, 0)
  ring('#fff1cf', 0, r * 0.92, 0.03)
  const parts = far ? 6 : 9
  for (let i = 0; i < parts; i++) {
    const a0 = ((i + 0.08) / parts) * Math.PI * 2
    const a1 = ((i + 0.92) / parts) * Math.PI * 2
    const am = (a0 + a1) / 2
    const at = (a: number, q: number) =>
      b.vert(
        x + Math.cos(a) * q,
        y + Math.sin(a) * q,
        z + 0.07,
        ink(i % 2 ? '#ff9a2e' : '#ffab3d'),
      )
    const v = [
      at(am, r * 0.12),
      at(a0, r * 0.78),
      at(am, r * 0.84),
      at(a1, r * 0.78),
    ]
    b.tri(v[0], v[1], v[2])
    b.tri(v[0], v[2], v[3])
  }
}

export function packingHouse(stage: Stage) {
  const { s0, s1 } = HALL
  const bays = Math.round((s1 - s0) / BAY)
  for (let n = 0; n < bays; n++) {
    const s = s0 + BAY * (n + 0.5)
    const p = sampleAt(stage.track, s)
    stage.plot.at(s).forEach((b, level) => {
      b.place(p.x, p.y, p.z, p.yaw)
      bay(b, level === 1, n)
      b.home()
      b.kind = KIND.plain
    })
  }
  across(stage, s0, (b, far) => gate(b, far, true))
  across(stage, s1, (b, far) => gate(b, far, false))
  const front = stage.onRoad(s0)
  const sign = (text: string, up: number, w: number, h: number) =>
    stage.letter(front, text, up, 0.75, w, h, {
      back: '#2f7f5e',
      edge: '#ffd98a',
      ink: '#fffaf0',
    })
  sign("BILL'S PACKING HOUSE", 13.1, 17, 2.7)

  // Belts: a fixed bed with rollers at its ends. The moving part is alive.
  for (const [lat, wide, color] of [
    [-8, 4.6, '#c8502f'],
    [0.9, 4, '#2f6a8f'],
  ] as const)
    for (let s = 172; s < 256; s += 14)
      across(stage, s + 7, (b, far) => {
        b.box('#4a525e', lat, 0.02, 0, wide, 0.06, 14)
        for (const e of [-1, 1])
          b.box(color, lat + e * (wide / 2 + 0.05), 0.08, 0, 0.24, 0.14, 14)
        if (far) return
        for (const e of [-1, 1])
          for (let i = 0; i < 7; i++)
            b.box(
              '#ffd24a',
              lat + e * (wide / 2 + 0.05),
              0.16,
              -6 + i * 2,
              0.16,
              0.03,
              0.9,
            )
      })

  // Along the walls: crates to the ceiling, and the people who fill them.
  for (let s = 176; s < 262; s += 5.1) {
    const k = Math.round(s)
    for (const side of [-1, 1]) {
      const seed = k * 1.3 + side
      const lat = side * 12.55
      if (side > 0 && s > 170 && s < 266) {
        // Under the catwalk's outer edge there is only room for a low stack.
        if (hash(seed) < 0.55)
          across(stage, s, (b, far) => {
            const from = b.pos.length
            crate(b, far, 1.1, true, seed)
            b.rework(from, (v) => v.set(v.z + lat, v.y, v.x))
          })
        continue
      }
      across(stage, s, (b, far) => {
        const tall = 1 + Math.floor(hash(seed) * 4)
        if (hash(seed * 3) < 0.3) {
          const from = b.pos.length
          folk(b, far, {
            seed,
            pose: 'cheer',
            hat: hash(seed * 5) < 0.5 ? '#fff6e4' : ORANGE,
            apron: '#fff6e4',
            hop: 0.4,
          })
          b.rework(from, (v) => v.set(-side * v.z + lat, v.y, side * v.x))
          return
        }
        for (let y = 0; y < tall; y++) {
          const from = b.pos.length
          crate(b, far, 1.5, y === tall - 1, seed + y)
          b.rework(from, (v) =>
            v.set(v.z + lat + (hash(seed + y) - 0.5) * 0.2, v.y + y * 1.3, v.x),
          )
        }
      })
    }
  }

  // Posts and beams that the juicers stamp from.
  for (const s of [190, 212, 234])
    across(stage, s, (b, far) => {
      for (const z of [-2, 2]) {
        b.box(ORANGE, -12.2, 5.4, z, 0.6, 10.8, 0.6)
        b.box(ORANGE, -8.4, 10.8, z, 8.2, 0.7, 0.7)
      }
      b.box('#c8502f', -8, 11, 0, 3.4, 1.5, 5)
      b.box('#c8502f', -4.6, 11.4, 0, 0.5, 2, 5)
      if (far) return
      for (const z of [-2, 2])
        for (const y of [1.2, 2.4, 3.6])
          b.box(CREAM, -12.2, y, z, 0.64, 0.5, 0.64)
      // The gauge shows when it will fall.
      lathe(
        b,
        CREAM,
        0,
        0,
        0,
        [
          [0.01, 0],
          [0.01, 0.01],
        ],
        3,
      )
      for (let i = 0; i < 5; i++)
        b.box(
          i % 2 ? '#2a3350' : '#ffd24a',
          -9.4 + i * 0.7,
          10.4,
          2.6,
          0.7,
          0.4,
          0.2,
        )
    })

  // Signs inside. All of them face the race.
  const hang = (
    s: number,
    lat: number,
    up: number,
    text: string,
    w: number,
    h: number,
    back: string,
  ) => {
    const at = stage.onRoad(s, lat)
    stage.letter({ ...at, y: at.p.y }, text, up, 0.1, w, h, {
      back,
      edge: '#fff3dc',
      ink: '#fffaf0',
    })
    across(stage, s, (b) => {
      b.box('#7d5233', lat, up, 0, w + 0.3, h + 0.3, 0.14)
      for (const e of [-1, 1])
        b.tube(
          INK,
          lat + (e * w) / 2.4,
          up + h / 2,
          0,
          0.04,
          lat + (e * w) / 2.4,
          12,
          0,
          0.04,
          3,
        )
    })
  }
  hang(180, -8, 8.1, 'EXPRESS BELT', 6.4, 1.5, '#c8502f')
  hang(180, 0.4, 8.1, 'SNOOZE BELT', 6, 1.5, '#2f6a8f')
  hang(201, 7.4, 10.4, 'SORTING: GOOD / SILLY', 7.4, 1.5, '#3f8f6a')
  hang(246, -4, 9.6, 'SQUEEZED WITH LOVE', 11, 1.9, '#d8632a')
}

// ---- The giant fruit crate ----------------------------------------------

/** Boards of a slatted wall that follows the road. */
function slats(
  stage: Stage,
  s0: number,
  s1: number,
  lat: (p: GpSample) => number,
  rows: readonly [y0: number, y1: number][],
  thick: number,
  step = 4,
  tones: readonly string[] = TIMBER,
) {
  for (let s = s0; s < s1; s += step) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, Math.min(s1, s + step))
    stage.plot.both(s, (b) => {
      b.kind = KIND.wood
      rows.forEach(([y0, y1], i) =>
        beam(
          b,
          p,
          q,
          lat(p),
          lat(q),
          y0,
          y1,
          thick,
          pickOf(tones, s * 0.13 + i * 7),
        ),
      )
      b.kind = KIND.plain
    })
  }
}

export function giantCrate(stage: Stage) {
  const s0 = LIP - 29
  const s1 = LIP - 1
  for (const side of [-1, 1]) {
    slats(
      stage,
      s0,
      s1,
      (p) => side * (reach(p, side) + 0.5),
      [
        [-3.4, -0.4],
        [0, 1.5],
        [1.85, 3.35],
        [3.7, 5.1],
      ],
      0.34,
      7,
    )
    // Heavy corner posts with nails as big as plates.
    for (const s of [s0, (s0 + s1) / 2, s1])
      across(stage, Math.round(s / 2) * 2, (b, far) => {
        const x = side * 10.05
        b.kind = KIND.wood
        b.box('#a8703f', x + side * 0.5, 1, 0, 1.5, 9, 1.5)
        b.kind = KIND.plain
        if (far) return
        for (const y of [0.8, 2.6, 4.4])
          b.tube(
            '#5d6570',
            x - side * 0.1,
            y,
            0.35,
            0.2,
            x - side * 0.4,
            y,
            0.35,
            0.17,
            7,
          )
      })
  }
  // The label over the way in.
  across(stage, s0, (b, far) => {
    b.kind = KIND.wood
    for (const s of [-1, 1]) b.box('#a8703f', s * 10.55, 6, 0, 1.6, 17, 1.6)
    b.box('#c98d52', 0, 13.9, 0, 23.6, 0.9, 1.5)
    b.box('#c98d52', 0, 7.1, 0, 22, 0.7, 1.2)
    b.kind = KIND.plain
    b.box('#8a5a36', 0, 10.5, -0.2, 19.6, 6.2, 0.3)
    // More fruit than it can hold.
    for (let i = 0; i < 9; i++)
      ball(
        b,
        i % 3 ? ORANGE : PEEL,
        -9.6 + i * 2.4,
        15.3 + (i % 2) * 0.5,
        (i % 2) * 0.6,
        1.35,
        undefined,
        far ? 6 : 10,
        far ? 4 : 7,
      )
  })
  const p = stage.onRoad(s0)
  stage.signs.picture(
    'label',
    4,
    label,
    p.x - Math.sin(p.yaw) * 0.1,
    p.y + 10.5,
    p.z + Math.cos(p.yaw) * 0.1,
    p.yaw,
    19,
    5.8,
  )
  // Oranges heaped against the outside, and rolling off down the hill.
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const at = stage.onRoad(516 + i * 4.4, side * (12.3 + (i % 2) * 0.7))
      stage.stand({ ...at, y: at.p.y + 1.2 + hash(i + side) * 1.6 }, (b, far) =>
        ball(
          b,
          i % 3 ? ORANGE : PEEL,
          0,
          0,
          0,
          1.6 + hash(i * 3) * 0.7,
          undefined,
          far ? 6 : 11,
          far ? 4 : 7,
        ),
      )
    }
}

/** The picture on the crate, in the manner of an old fruit label. */
function label(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#1d4f9a')
  sky.addColorStop(0.5, '#f9a13a')
  sky.addColorStop(0.72, '#ffe08a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  // Rays, peaks, rows of trees.
  ctx.fillStyle = 'rgba(255,240,180,0.35)'
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath()
    ctx.moveTo(w / 2, h * 0.66)
    ctx.lineTo(w / 2 + i * 60 - 12, -20)
    ctx.lineTo(w / 2 + i * 60 + 12, -20)
    ctx.fill()
  }
  const peaks = [0, 70, 130, 190, 256, 320, 390, 450, 512]
  const high = [0.6, 0.42, 0.52, 0.34, 0.5, 0.32, 0.5, 0.4, 0.6]
  ctx.fillStyle = '#5b6fb0'
  ctx.beginPath()
  ctx.moveTo(0, h)
  peaks.forEach((x, i) => ctx.lineTo((x / 512) * w, high[i] * h))
  ctx.lineTo(w, h)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  for (const i of [1, 3, 5, 7]) {
    const x = (peaks[i] / 512) * w
    const y = high[i] * h
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 26, y + 34)
    ctx.lineTo(x + 8, y + 26)
    ctx.lineTo(x - 6, y + 38)
    ctx.lineTo(x - 26, y + 32)
    ctx.fill()
  }
  ctx.fillStyle = '#2f7d3a'
  ctx.fillRect(0, h * 0.68, w, h)
  ctx.fillStyle = '#4fa04a'
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 15; i++) {
      ctx.beginPath()
      ctx.arc(i * 38 + (r % 2) * 19, h * (0.7 + r * 0.08), 13 + r * 2, 0, 7)
      ctx.fill()
    }
  // One orange, in the middle of everything.
  ctx.fillStyle = '#ff8a1e'
  ctx.beginPath()
  ctx.arc(w * 0.16, h * 0.5, h * 0.24, 0, 7)
  ctx.arc(w * 0.84, h * 0.5, h * 0.24, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#ffb35a'
  ctx.beginPath()
  ctx.arc(w * 0.135, h * 0.42, h * 0.1, 0, 7)
  ctx.arc(w * 0.815, h * 0.42, h * 0.1, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#3f8f3a'
  for (const x of [0.16, 0.84]) {
    ctx.beginPath()
    ctx.ellipse(w * x + 24, h * 0.24, 30, 11, -0.5, 0, 7)
    ctx.fill()
  }
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  const word = (
    text: string,
    y: number,
    size: number,
    fill: string,
    edge: string,
  ) => {
    ctx.font = `900 ${size}px "Barlow Condensed", Impact, "Arial Narrow", sans-serif`
    ctx.lineWidth = size * 0.2
    ctx.strokeStyle = edge
    ctx.strokeText(text, w / 2, y)
    ctx.fillStyle = fill
    ctx.fillText(text, w / 2, y)
  }
  word('BLOSSOM LEAP', h * 0.32, h * 0.25, '#fff6d8', '#a8281e')
  word('ORANGES', h * 0.64, h * 0.32, '#ffc531', '#a8281e')
  word(
    'PACKED BY HAND · LAUNCHED BY KART',
    h * 0.88,
    h * 0.12,
    '#fffaf0',
    '#1d4f3a',
  )
  ctx.strokeStyle = '#fff3dc'
  ctx.lineWidth = 14
  ctx.strokeRect(7, 7, w - 14, h - 14)
}

// ---- The flume -----------------------------------------------------------

const FLUME_END = 780

export function flume(stage: Stage) {
  const { track, land } = stage
  const end = FLUME_END
  for (const side of [-1, 1]) {
    slats(
      stage,
      FLUME,
      end,
      (p) => side * (reach(p, side) + 0.3),
      [
        [-0.9, -0.05],
        [0, 0.72],
        [0.78, 1.5],
      ],
      0.3,
      4,
      ['#c08a50', '#b07a42', '#cc9a5e'],
    )
    // A cap that catches the light, from the first post to the last.
    slats(
      stage,
      FLUME,
      end,
      (p) => side * (reach(p, side) + 0.3),
      [[1.5, 1.68]],
      0.62,
      4,
      ['#e9c88e', '#dfba7c'],
    )
  }
  // Iron hoops, cross beams and legs.
  for (let s = FLUME; s < end; s += 6) {
    const p = stage.sample(s)
    const wide = reach(p, 1) + 0.7
    const street = s > 704 && s < 738
    across(stage, s, (b, far) => {
      b.kind = KIND.wood
      b.box('#8f5f36', 0, -1.1, 0, wide * 2 + 1.6, 0.5, 0.6)
      for (const e of [-1, 1]) {
        b.box('#8f5f36', e * (wide + 0.05), 0.3, 0, 0.36, 3, 0.46)
        if (!far)
          b.box('#8f5f36', e * (wide + 0.8), -0.4, 0, 0.24, 2.1, 0.3, {
            z: e * 0.75,
          })
      }
      b.kind = KIND.plain
    })
    if (street) continue
    const foot = (lat: number) =>
      land.height(p.x - p.nx * lat, p.z - p.nz * lat) - p.y - 0.8
    const low = Math.min(foot(-9), foot(9))
    if (low > -1.8) continue
    across(stage, s, (b, far) => {
      b.kind = KIND.wood
      const top = -1.3
      for (const x of far ? [-8, 8] : [-8.6, -3, 3, 8.6]) {
        const splay = Math.abs(x) > 5 ? 1.22 : 1
        b.tube(
          '#8a5a36',
          x * splay,
          foot(x * splay),
          0,
          0.38,
          x,
          top,
          0,
          0.32,
          5,
          false,
        )
      }
      if (far) return
      const mid = (low + top) / 2
      b.tube('#a9713f', -9.6, mid, 0, 0.18, 9.6, mid, 0, 0.18, 4, false)
      for (const e of [-1, 1])
        b.tube(
          '#a9713f',
          e * 9.8,
          low + 0.8,
          0.1,
          0.14,
          -e * 8.6,
          top,
          0.1,
          0.14,
          4,
          false,
        )
    })
  }
  // Long braces between the legs, and arches where it leaps the street.
  for (const side of [-1, 1]) {
    for (let s = FLUME; s < end - 6; s += 6) {
      const p = stage.sample(s)
      const q = stage.sample(s + 6)
      const a = put(p, side * 9.2, -1.4, { x: 0, y: 0, z: 0 })
      const c = put(q, side * 10, 0, { x: 0, y: 0, z: 0 })
      const y = land.height(c.x, c.z)
      if (a.y - y < 3 || (s > 698 && s < 738)) continue
      const [near] = stage.plot.at(s)
      near.kind = KIND.wood
      near.tube(
        '#a9713f',
        a.x,
        a.y,
        a.z,
        0.14,
        c.x,
        y + 0.6,
        c.z,
        0.14,
        4,
        false,
      )
      near.kind = KIND.plain
    }
    // Two great towers carry the crossing.
    for (const s of [704, 738])
      across(stage, s, (b, far) => {
        const p = stage.sample(s)
        const lat = side * 10.9
        const low = land.height(p.x - p.nx * lat, p.z - p.nz * lat) - p.y - 1
        b.kind = KIND.brick
        b.box('#b9583f', lat, (low - 0.6) / 2 + 0.4, 0, 2.6, -low + 1.4, 2.6)
        b.kind = KIND.plain
        b.box(CREAM, lat, 1.3, 0, 3.1, 0.4, 3.1)
        b.box(CREAM, lat, low + 1.2, 0, 3.1, 0.8, 3.1)
        ball(b, ORANGE, lat, 2.6, 0, 1.15, undefined, far ? 6 : 11, far ? 4 : 7)
        b.kind = KIND.leaf
        if (!far) b.box(LEAF, lat + 0.5, 3.8, 0, 1.2, 0.14, 0.6, { z: 0.5 })
      })
    for (let i = 0; i < 12; i++) {
      const u0 = i / 12
      const u1 = (i + 1) / 12
      const at = (u: number) => {
        const p = sampleAt(track, 705.4 + u * 31.2)
        const o = put(p, side * 10.7, 0, { x: 0, y: 0, z: 0 })
        return [o.x, p.y - 1.2 - 4 * (2 * u - 1) ** 2, o.z] as const
      }
      stage.plot.both(720, (b) => {
        b.kind = KIND.wood
        b.tube('#a8703f', ...at(u0), 0.36, ...at(u1), 0.36, 5, false)
        const top = sampleAt(track, 705.4 + u1 * 31.2).y - 1
        const [x, y, z] = at(u1)
        if (i < 11 && top - y > 0.6)
          b.tube('#a8703f', x, y, z, 0.16, x, top, z, 0.16, 4, false)
        b.kind = KIND.plain
      })
    }
  }
  // The welcome that everyone in town drives under.
  const mid = stage.sample(720)
  const face = {
    x: mid.x,
    y: mid.y,
    z: mid.z - mid.nz * -10.9,
    yaw: 0,
    s: 720,
    p: mid,
  }
  stage.signs.add(
    'LINDSAY',
    { back: '#d8632a', edge: '#fff3dc', ink: '#fffaf0' },
    face.x,
    face.y + 2.6,
    face.z + 0.35,
    0,
    13,
    3.1,
    false,
  )
  stage.signs.add(
    'HOME OF BILL & CAROLYN',
    { back: '#fff6e0', edge: '#d8632a', ink: '#2f6a4a' },
    face.x,
    face.y + 0.35,
    face.z + 0.35,
    0,
    13,
    1.4,
    false,
  )
  both(stage, 720, (b, far) => {
    b.kind = KIND.wood
    b.box('#8a5a36', face.x, face.y + 1.75, face.z + 0.05, 14, 5, 0.4)
    b.kind = KIND.plain
    for (const s of [-1, 1]) {
      b.box(
        '#8a5a36',
        face.x + s * 6.9,
        face.y + 2,
        face.z + 0.1,
        0.5,
        5.8,
        0.6,
      )
      ball(
        b,
        ORANGE,
        face.x + s * 6.9,
        face.y + 5.4,
        face.z + 0.1,
        0.6,
        undefined,
        far ? 5 : 9,
        far ? 3 : 6,
      )
    }
  })
  // Two pipes bring the water down from the hill and pour it in.
  for (const side of [-1, 1]) {
    const path: [number, number, number][] = []
    for (const [s, lat, up] of [
      [600, 24, -4],
      [630, 20, -3.2],
      [650, 17, -1],
      [661, 14.4, 2.6],
      [667, 13, 3.6],
      [670, 10.6, 3.4],
    ]) {
      const o = put(stage.sample(s), side * lat, up, { x: 0, y: 0, z: 0 })
      path.push([o.x, o.y, o.z])
    }
    both(stage, 664, (b, far) => {
      b.kind = KIND.metal
      pipe(b, '#3f9fb0', path, 1, far ? 5 : 9)
      b.kind = KIND.plain
      if (far) return
      for (const [x, y, z] of path.slice(1, 5))
        ball(b, '#ffd24a', x, y, z, 1.2, undefined, 9, 5)
      const [x, y, z] = path[4]
      const from = b.pos.length
      hoop(b, RED, 0, 0, 0, 1, 0.16, 0.18, 12)
      b.rework(from, (v) => v.set(x + v.z, y + 1.9 + v.x, z + v.y))
      b.tube(INK, x, y, z, 0.12, x, y + 1.9, z, 0.12, 5)
    })
  }
}

// ---- The canal -----------------------------------------------------------

/** A half-drowned tunnel of concrete along the right bank. */
export function siphon(stage: Stage, block: GpBlock) {
  const { track } = stage
  const { s0, s1 } = block
  const mid = 8.8
  const rx = 4.2
  const crown = 4.7
  const floor = -7.3
  // Upright walls to the water line, then a round vault.
  const inner = (u: number): [number, number] => {
    if (u < 0.2) return [mid - rx, floor + (0.6 - floor) * (u / 0.2)]
    if (u > 0.8) return [mid + rx, 0.6 + (floor - 0.6) * ((u - 0.8) / 0.2)]
    const a = Math.PI * (1 - (u - 0.2) / 0.6)
    return [mid + Math.cos(a) * rx, 0.6 + Math.sin(a) * (crown - 0.6)]
  }
  const outer = (u: number): [number, number] => {
    const [x, y] = inner(u)
    if (u < 0.2) return [block.lat0, y]
    const a = Math.PI * (1 - Math.min(1, Math.max(0, (u - 0.2) / 0.6)))
    return [
      mid + Math.cos(a) * (rx + (a > 1.57 ? 1.6 : 0.8)),
      0.6 + Math.sin(a) * (crown + 0.4),
    ]
  }
  for (let s = s0; s < s1; s += 4) {
    const p = sampleAt(track, s)
    const q = sampleAt(track, Math.min(s1, s + 4))
    const lamp = (s - s0) % 12 === 4
    stage.plot.at(s).forEach((b, level) => {
      const far = level === 1
      const n = far ? 6 : 12
      const vert = (
        at: GpSample,
        [lat, y]: [number, number],
        c: string,
        shade: number,
      ) => {
        b.wet = y < 0.5 ? 1 : 0
        return b.vert(at.x - at.nx * lat, y, at.z - at.nz * lat, ink(c), shade)
      }
      b.kind = KIND.rock
      for (let i = 0; i < n; i++) {
        const [u0, u1] = [i / n, (i + 1) / n]
        const stripe = Math.floor((s - s0) / 4) % 2
        const tone = stripe ? '#7fb8b4' : '#8cc4bd'
        const v = [
          vert(p, inner(u0), tone, 0.95),
          vert(p, inner(u1), tone, 0.95),
          vert(q, inner(u0), tone, 0.95),
          vert(q, inner(u1), tone, 0.95),
        ]
        b.quad(v[0], v[1], v[2], v[3])
        if (u1 > 0.82) continue
        const w = [
          vert(p, outer(u0), '#d9d2c2', 1),
          vert(p, outer(u1), '#d9d2c2', 1),
          vert(q, outer(u0), '#d9d2c2', 1),
          vert(q, outer(u1), '#d9d2c2', 1),
        ]
        b.quad(w[1], w[0], w[3], w[2])
      }
      b.kind = KIND.plain
      if (lamp) {
        // Hoops of light lead the way through.
        b.glow = 0.9
        const c = Math.floor((s - s0) / 12) % 2 ? '#ffb347' : '#7dfff0'
        const m = far ? 6 : 14
        for (let i = 0; i < m; i++) {
          const [x0, y0] = inner(0.03 + (0.94 * i) / m)
          const [x1, y1] = inner(0.03 + (0.94 * (i + 1)) / m)
          const f = (x: number) => mid + (x - mid) * 0.97
          b.tube(
            c,
            p.x - p.nx * f(x0),
            y0 - 0.1,
            p.z - p.nz * f(x0),
            0.11,
            p.x - p.nx * f(x1),
            y1 - 0.1,
            p.z - p.nz * f(x1),
            0.11,
            4,
            false,
          )
        }
        b.glow = 0
      }
      b.wet = 0
    })
  }
  // A striped collar at either end.
  for (const [s, face] of [
    [s0, 1],
    [s1, -1],
  ]) {
    const p = sampleAt(track, s)
    both(stage, s, (b, far) => {
      const n = far ? 8 : 18
      b.kind = KIND.plain
      for (let i = 0; i < n; i++) {
        const [u0, u1] = [(i / n) * 0.82, ((i + 1) / n) * 0.82]
        const c = i % 2 ? '#fff3dc' : '#e5382f'
        const v = [inner(u0), outer(u0), inner(u1), outer(u1)].map(
          ([lat, y]) => {
            b.wet = y < 0.5 ? 1 : 0
            const along = face * 0.05
            return b.vert(
              p.x - p.nx * lat - p.tx * along,
              y,
              p.z - p.nz * lat - p.tz * along,
              ink(c),
            )
          },
        )
        if (face > 0) b.quad(v[0], v[2], v[1], v[3])
        else b.quad(v[2], v[0], v[3], v[1])
      }
      b.wet = 0
    })
  }
  const at = stage.onRoad(s0, mid)
  stage.signs.add(
    'SIPHON: DUCK!',
    { back: '#1f6f8f', edge: '#ffd24a', ink: '#ffffff' },
    at.x + at.p.tx * -0.3,
    6.3,
    at.z + at.p.tz * -0.3,
    at.yaw,
    9.4,
    1.9,
  )
}

/** The frame that the two gates slide in, with a keeper on top. */
export function gates(stage: Stage) {
  const s = 865
  across(stage, s, (b, far) => {
    const p = stage.sample(s)
    const y = (v: number) => v - p.y
    b.kind = KIND.rock
    for (const [x, w] of [
      [-13.6, 1.4],
      [-5, 1.2],
      [3.4, 0.9],
    ]) {
      b.wet = 0
      b.box('#d9d2c2', x, y(4.4), 0, w, 9.6, 2.6)
      b.wet = 1
      b.box('#8fb3ab', x, y(-4), 0, w + 0.05, 7.4, 2.7)
      b.wet = 0
    }
    b.kind = KIND.plain
    b.box('#2f86c9', -5, y(9.4), 0, 18.6, 0.7, 2.8)
    for (const [x, w] of [
      [-9.3, 7.2],
      [-0.7, 7.2],
    ]) {
      b.box('#ffc531', x, y(10.5), 0, 1.8, 1.5, 1.5)
      if (!far) {
        const from = b.pos.length
        hoop(b, RED, 0, 0, 0, 0.9, 0.16, 0.16, 12)
        b.rework(from, (v) => v.set(x + v.z, y(10.6) + v.y, 0.95 + v.x))
        b.tube(INK, x - 1.6, y(9.6), 0.2, 0.16, x - 1.6, y(12), 0.2, 0.16, 6)
        b.tube(INK, x + 1.6, y(9.6), 0.2, 0.16, x + 1.6, y(12), 0.2, 0.16, 6)
      }
      b.box('#fff3dc', x, y(8.9), 1.45, w, 0.3, 0.1)
    }
    if (far) return
    for (let i = 0; i <= 9; i++)
      b.box(CREAM, -14 + i * 2, y(10.35), 1.3, 0.09, 1.2, 0.09)
    b.box(CREAM, -5, y(10.95), 1.3, 18.4, 0.1, 0.1)
    b.box(CREAM, -5, y(10.4), 1.3, 18.4, 0.08, 0.08)
    const from = b.pos.length
    folk(b, far, {
      seed: 4,
      pose: 'wave',
      hat: '#ffc531',
      shirt: '#2f6a8f',
      size: 1.25,
    })
    b.rework(from, (v) => v.set(v.x - 5, v.y + y(9.8), v.z + 0.3))
  })
  const at = stage.onRoad(s)
  stage.letter(
    { ...at, y: 0 },
    'WAIT, OR DIVE UNDER',
    8.0,
    1.5,
    9.4,
    1.5,
    'warn',
    -5,
  )
}

/** Ladders, marks and a sunken surprise or two in the canal. */
export function canal(stage: Stage) {
  for (let s = 784; s < 900; s += 22)
    for (const side of [-1, 1]) {
      const p = stage.sample(s)
      if (side > 0 && s > 834 && s < 892) continue
      const [b] = stage.plot.at(s)
      const lat = side * (reach(p, side) + 0.5)
      b.place(p.x - p.nx * lat, 0, p.z - p.nz * lat, p.yaw)
      for (const z of [-0.4, 0.4]) b.box(ORANGE, 0, -0.6, z, 0.1, 4.6, 0.1)
      for (let i = 0; i < 7; i++)
        b.box(ORANGE, 0, -2.4 + i * 0.55, 0, 0.1, 0.08, 0.8)
      b.home()
    }
  // A rowing boat that did not make it, and a treasure of lost oranges.
  const wreck = stage.onRoad(806, 5)
  stage.close(
    { ...wreck, y: wreck.y + 0.3 },
    (b) => {
      b.wet = 1
      b.kind = KIND.wood
      plate(
        b,
        '#b5543c',
        [
          [-1.2, 0.9],
          [-0.8, 0],
          [0.8, 0],
          [1.2, 0.9],
          [1, 0.9],
          [0.7, 0.2],
          [-0.7, 0.2],
          [-1, 0.9],
        ],
        -2.4,
        2.4,
      )
      b.box('#8a5a36', 0, 0.6, 0.8, 1.9, 0.1, 0.5)
      b.kind = KIND.plain
      for (let i = 0; i < 7; i++)
        ball(
          b,
          ORANGE,
          -0.5 + (i % 3) * 0.5,
          0.45 + (i > 4 ? 0.3 : 0),
          -1.4 + Math.floor(i / 3) * 0.5,
          0.28,
          undefined,
          6,
          4,
        )
      b.wet = 0
    },
    1.5,
    0.7,
    0.12,
  )
}

// ---- The railway ----------------------------------------------------------

/** Metres along the track from the middle of the crossing, east first. */
export const TRACK = { from: -46, to: 74 }
/** Where the rails cross the road, and the way east along them. */
export function railway(stage: Stage) {
  const p = stage.sample(RAIL + 4)
  return {
    x: p.x,
    z: p.z,
    y: 0.75,
    ux: Math.cos(p.yaw),
    uz: Math.sin(p.yaw),
    yaw: p.yaw,
  }
}

function shed(b: Bag, far: boolean, wall: string, roofTone: string) {
  // A long shed whose mouth, at +z, swallows a train.
  b.kind = KIND.wood
  for (const s of [-1, 1]) b.box(wall, s * 3.6, 2.6, -9, 0.4, 5.6, 18)
  b.box(wall, 0, 2.6, -17.9, 7.4, 5.6, 0.4)
  b.box(wall, 0, 5.3, 0, 7.6, 1.6, 0.5)
  b.kind = KIND.metal
  for (const s of [-1, 1])
    b.box(roofTone, s * 2.2, 7, -8.8, 5, 0.26, 19.4, { z: -s * 0.42 })
  b.kind = KIND.wood
  plate(
    b,
    wall,
    [
      [-3.9, 6],
      [3.9, 6],
      [0, 7.8],
    ],
    -0.25,
    0.25,
  )
  b.kind = KIND.plain
  b.box(INK, 0, 2.4, -3, 6.8, 5, 0.2)
  for (let i = 0; i < (far ? 3 : 9); i++) {
    const w = 7.6 / (far ? 3 : 9)
    b.box(i % 2 ? CREAM : RED, -3.8 + (i + 0.5) * w, 4.6, 0.32, w, 0.45, 0.12)
  }
}

export function railroad(stage: Stage) {
  const { land } = stage
  const t = railway(stage)
  // Sleepers and rails, laid on a bed of gravel.
  for (let k = TRACK.from; k < TRACK.to; k += 10) {
    const mid = { x: t.x + t.ux * (k + 5), z: t.z + t.uz * (k + 5) }
    const s = Math.abs(k + 5) < 24 ? RAIL + 4 : land.nearest(mid.x, mid.z).p.s
    stage.plot.at(s).forEach((b, level) => {
      b.place(mid.x, t.y, mid.z, t.yaw)
      b.kind = KIND.rock
      b.box('#b3a48c', 0, -0.62, 0, 10, 1, 4.6)
      b.box('#a89a84', 0, -0.2, 0, 10, 0.3, 3.4)
      b.kind = KIND.wood
      if (level === 0)
        for (let i = 0; i < 9; i++)
          b.box('#6e4a30', -4.6 + i * 1.12, 0.02, 0, 0.42, 0.16, 2.9)
      b.kind = KIND.metal
      for (const z of [-0.8, 0.8]) b.box('#aeb8c0', 0, 0.16, z, 10, 0.16, 0.14)
      b.home()
      b.kind = KIND.plain
    })
  }
  for (const [k, turn, wall, tone] of [
    [TRACK.from + 6, Math.PI / 2, '#f6d9a0', '#3f8f6a'],
    [TRACK.to - 6, -Math.PI / 2, '#fff3dc', '#c8502f'],
  ] as const) {
    const x = t.x + t.ux * k
    const z = t.z + t.uz * k
    const yaw = t.yaw - turn
    const site = {
      x,
      y: t.y - 0.1,
      z,
      yaw,
      s: land.nearest(x, z).p.s,
      p: stage.sample(RAIL),
    }
    stage.stand(site, (b, far) => shed(b, far, wall, tone))
    stage.letter(
      site,
      turn > 0 ? 'DEPOT' : 'VALLEY GOLD',
      5.35,
      0.5,
      6.4,
      1.1,
      { back: '#2f6a4a', edge: '#ffd98a', ink: '#fffaf0' },
    )
  }
  // The ramp: a stack of railway timbers, open at the drop.
  const wall = (s: number, b: Bag, side: number) => {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    b.kind = KIND.wood
    const lat = (v: GpSample) => side * (reach(v, side) + 0.2)
    for (let y = 0; y < 4; y++)
      if (p.y > 1.2 + y * 0.75)
        beam(
          b,
          p,
          q,
          lat(p),
          lat(q),
          0.7 + y * 0.75 - p.y,
          1.4 + y * 0.75 - p.y,
          0.4,
          pickOf(TIMBER, s + y * 3 + side),
        )
    beam(b, p, q, lat(p), lat(q), -0.62, 0.02, 0.5, '#8a5a36')
    b.kind = KIND.plain
  }
  for (let s = 1166; s < RAIL; s += 2)
    for (const side of [-1, 1]) stage.plot.both(s, (b) => wall(s, b, side))
  across(stage, RAIL, (b, far) => {
    b.kind = KIND.wood
    for (let y = 0; y < (far ? 1 : 5); y++)
      b.box(
        pickOf(TIMBER, y * 3.1),
        0,
        far ? -1.9 : -0.4 - y * 0.75,
        -0.1,
        21,
        far ? 3.8 : 0.7,
        0.4,
      )
    b.kind = KIND.plain
    for (let i = 0; i < 12; i++)
      b.box(
        i % 2 ? INK : '#ffd24a',
        -9.6 + i * 1.75,
        -0.18,
        -0.35,
        1.75,
        0.4,
        0.1,
      )
    // Crossing signals on both sides of the lip.
    for (const s of [-1, 1]) {
      const x = s * 11.4
      b.box(WHITE, x, 2.4, 0, 0.3, 6.4, 0.3)
      for (const r of [0.75, -0.75])
        b.box(WHITE, x, 5.6, 0.2, 3, 0.44, 0.1, { z: r })
      if (far) continue
      b.box(INK, x, 3.9, 0.1, 1.9, 0.5, 0.2)
      b.glow = 0.9
      for (const e of [-1, 1])
        ball(b, '#ff3b2a', x + e * 0.6, 3.9, 0.26, 0.3, undefined, 8, 5)
      b.glow = 0
    }
  })
  // Far side: the road starts again behind a timber sill.
  across(stage, RAIL + 8, (b) => {
    b.kind = KIND.wood
    b.box('#8a5a36', 0, -0.4, 0.15, 20.8, 0.9, 0.5)
  })
}

// ---- Islands in the grove -------------------------------------------------

export function row(stage: Stage, b: GpBlock) {
  median(stage, b, ['#8a6a42', '#7d5f3a', '#94734a'], KIND.rock)
}

// ---- Landmarks ------------------------------------------------------------

/** A wind machine without its blades: they turn with the cast. */
export const MACHINE = 12.4
export function machine(b: Bag, far: boolean) {
  b.tube('#eef3f4', 0, -0.4, 0, 0.42, 0, MACHINE, 0, 0.26, far ? 5 : 9, false)
  b.box('#e5b53a', 0, 0.8, 0, 2.6, 1.6, 1.7)
  b.box('#c9992a', 0, 1.72, 0, 2.8, 0.2, 1.9)
  if (far) return
  b.box(INK, 0.2, 0.9, 0.88, 1.5, 0.9, 0.06)
  for (let i = 0; i < 5; i++)
    b.box('#6b7480', 0.2, 0.55 + i * 0.17, 0.92, 1.4, 0.05, 0.04)
  b.tube('#8f9aa6', -0.9, 1.7, 0.4, 0.09, -0.9, 2.7, 0.4, 0.09, 5)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.7
    b.tube(
      '#aab6bc',
      Math.cos(a) * 3.2,
      0,
      Math.sin(a) * 3.2,
      0.03,
      0,
      9,
      0,
      0.03,
      3,
    )
  }
  for (let i = 0; i < 14; i++)
    b.box('#aab6bc', 0.42, 2 + i * 0.7, 0, 0.1, 0.07, 0.5)
}

/** The world's largest olive, on a pedestal in the middle of its own bend. */
export function olive(b: Bag, far: boolean) {
  const n = far ? 12 : 24
  b.kind = KIND.rock
  lathe(
    b,
    '#cfc3ab',
    0,
    0,
    0,
    [
      [9.4, -1],
      [9, 0.9],
      [8.2, 0.95],
    ],
    n,
  )
  b.kind = KIND.leaf
  lathe(
    b,
    (_, k) => (k % 4 ? '#7fae4a' : '#ff8a5a'),
    0,
    0.9,
    0,
    [
      [8.2, 0],
      [5.2, 0.8],
    ],
    n,
  )
  b.kind = KIND.stucco
  lathe(
    b,
    '#fff3dc',
    0,
    1.4,
    0,
    [
      [4.6, 0],
      [4.2, 0.4],
      [3.4, 0.8],
      [3.2, 3],
      [4.2, 3.7],
      [4.2, 4.3],
      [0, 4.4],
    ],
    n,
  )
  b.kind = KIND.gloss
  // Lying on its side, pimento to the road.
  const from = b.pos.length
  ball(
    b,
    (r, k) => ((k + r) % 7 === 0 ? '#93a83a' : '#7f9a2e'),
    0,
    0,
    0,
    5.4,
    7.6,
    n,
    far ? 8 : 14,
  )
  b.rework(from, (v) => v.set(v.x, 10.4 + v.z, v.y))
  const red = b.pos.length
  ball(b, '#e0452f', 0, 0, 0, 1.9, 1.3, far ? 8 : 14, far ? 4 : 7)
  b.rework(red, (v) => v.set(v.x, 10.4 + v.z, 6.7 + v.y))
  b.kind = KIND.plain
  const rim = b.pos.length
  hoop(b, '#5f7a22', 0, 0, 0, 2.3, 0.5, 0.6, far ? 8 : 16)
  b.rework(rim, (v) => v.set(v.z, 10.4 + v.y, 7 + v.x))
  // A cheerful face: it is on every postcard of the town.
  if (!far)
    for (const s of [-1, 1]) {
      const side = b.pos.length
      ball(b, WHITE, 0, 0, 0, 0.95, undefined, 10, 6)
      ball(b, INK, 0, 0, 0.6, 0.5, undefined, 8, 5)
      b.rework(side, (v) => v.set(v.x + s * 2.7, v.y + 13.2, v.z + 5.2))
    }
}
