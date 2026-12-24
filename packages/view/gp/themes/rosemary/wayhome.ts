// The road to the chimney is Christmas itself. Jed has rented a snow machine.
import { type Bag, hash, ink, KIND, noise2 } from '../../mesh'
import { put as at_, sampleAt } from '../../course'
import { figure } from '../../people'
import { ball, hang, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { prop, trail, trinket } from './draw'
import { snowman } from './inflated'
import { R } from './layout'
import { CREAM, GOLD, INK, RED, ROYAL } from './palette'
import { words } from './room'

const { sin, cos, PI, max, abs } = Math

const BULBS = ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4']
const PINE = ['#2f8f54', '#3aa35f']
const GINGER = '#b8743c'

/** Where the snow lies, and where the gingerbread begins. */
export const SNOWY = [1262, 1330] as const

/** Two candy canes that meet over the road, with a garland and a star. */
function arch(b: Bag, far: boolean, half: number, k: number) {
  const [c, d] = k % 2 ? ['#1f9a56', '#fffdf6'] : [RED, '#fffdf6']
  const n = far ? 7 : 16
  const h = 7.2
  // One stick, bent by degrees: a foot, a shaft, and a hook to the middle.
  const path: [number, number][] = []
  for (let i = 0; i <= 14; i++) path.push([half, (h * i) / 14])
  for (let i = 1; i <= 18; i++) {
    const a = (i / 18) * PI * 0.5
    path.push([half - half * 0.985 * (1 - cos(a)), h + 4.4 * sin(a)])
  }
  b.kind = KIND.gloss
  const step = far ? 2 : 1
  for (const s of [-1, 1])
    for (let i = 0; i + step < path.length; i += step) {
      const [p, q] = [path[i], path[i + step]]
      const col = Math.floor(i / 2) % 2 ? c : d
      b.tube(col, s * p[0], p[1], 0, 0.62, s * q[0], q[1], 0, 0.62, n, i === 0)
    }
  b.kind = KIND.snow
  // Snow lies on the shoulders of the canes, and round their feet.
  for (const s of [-1, 1]) {
    b.lump('#ffffff', s * half, 0.1, 0, 1.9, 0.9, 1.9, k + s, far ? 1 : 2)
    for (let i = 17; i < 30; i += far ? 6 : 3) {
      const [x, y] = path[i]
      b.lump('#ffffff', s * x, y + 0.55, 0, 1.1, 0.3, 0.6, i + k, far ? 0 : 1)
    }
  }
  // A garland of fir hangs from cane to cane, full of lamps.
  const line = hang(
    [-half * 0.94, h + 1.2, 0],
    [half * 0.94, h + 1.2, 0],
    1.7,
    far ? 9 : 26,
  )
  b.kind = KIND.leaf
  line.forEach(([x, y, z], i) => {
    if (i)
      b.tube(
        PINE[i % 2],
        ...line[i - 1],
        0.34,
        x,
        y,
        z,
        0.34,
        far ? 4 : 7,
        false,
      )
    if (far) return
    for (let j = 0; j < 5; j++) {
      const a = j * 1.26 + i
      b.cone(
        PINE[j % 2],
        x + cos(a) * 0.2,
        y + sin(a) * 0.3 - 0.1,
        z + sin(a * 1.7) * 0.32,
        0.17,
        0.5,
        4,
      )
    }
  })
  b.kind = KIND.bulb
  b.glow = 1
  line.forEach(([x, y, z], i) => {
    if (far && i % 2) return
    b.phase = (i % 5) / 10
    ball(
      b,
      BULBS[(i + k) % 5],
      x,
      y - 0.42,
      z + 0.28,
      0.24,
      0.3,
      far ? 5 : 10,
      far ? 3 : 7,
    )
  })
  b.phase = 0
  // The star, or a bell, where the canes shake hands.
  b.kind = KIND.gloss
  b.glow = 0.55
  const y = h + 4.9
  const tips = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * PI * 2
    const r = i % 2 ? 0.72 : 1.7
    return [sin(a) * r, y + cos(a) * r] as const
  })
  for (const s of [-1, 1]) {
    const mid = b.vert(0, y, s * 0.5, ink('#ffe48a'))
    const rim = tips.map(([x, v]) => b.vert(x, v, 0, ink(GOLD)))
    rim.forEach((v, i) => {
      const w = rim[(i + 1) % 10]
      if (s > 0) b.sheet(mid, w, v)
      else b.sheet(mid, v, w)
    })
  }
  b.glow = 0
  b.kind = KIND.plain
}

/** It makes a noise like a hair dryer, and snow. */
function machine(b: Bag, far: boolean) {
  const n = far ? 9 : 26
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    b.tube(INK, s * 1.2, 0.7, 0.4, 0.7, s * 1.5, 0.7, 0.4, 0.7, n)
    b.box(GOLD, s * 0.9, 1.6, 0, 0.24, 2.4, 0.3, { x: 0.2 })
  }
  b.box(ROYAL, 0, 1, -0.6, 2, 0.9, 2.6)
  const from = b.pos.length
  lathe(
    b,
    '#ffc531',
    0,
    0,
    0,
    [
      [0.9, -1.4],
      [1.5, -1.1],
      [1.62, 0.6],
      [1.8, 1.4],
      [1.6, 1.4],
      [1.42, 0.5],
      [0.3, 0.3],
    ],
    n,
  )
  b.rework(from, (v) =>
    v.set(v.x, 3 - v.z * 0.94 + v.y * 0.34, v.y * 0.94 + v.z * 0.34),
  )
  b.kind = KIND.steel
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2
    b.box('#c4ccd4', cos(a) * 0.7, 3.2 + sin(a) * 0.7, 0.5, 1.2, 0.3, 0.08, {
      z: a,
      y: 0.5,
    })
  }
  b.kind = KIND.plain
  if (far) return
  words(b, 'SNOW-O-MATIC', 0, 0.76, 0.74, 0.3, CREAM, 0.05)
}

/** Six singers, one conductor and nobody who knows the second verse. */
function choir(b: Bag, far: boolean) {
  b.kind = KIND.planks
  for (let i = 0; i < 2; i++)
    b.box('#a8703f', 0, 0.35 + i * 0.7, -i * 1.7, 9.6, 0.7 + i * 0.02, 1.7)
  b.kind = KIND.fabric
  b.box(RED, 0, 0.36, 0.9, 9.6, 0.66, 0.08)
  b.kind = KIND.plain
  if (!far)
    words(b, 'HONK IF YOU KNOW THE WORDS', 0, 0.2, 0.96, 0.34, CREAM, 0.03)
  const tops = [RED, '#2f9f5b', ROYAL, GOLD, '#ff7fb0', '#25b5b0', '#8d5be0']
  for (let i = 0; i < 7; i++) {
    const back = i > 3
    const x = back ? -2.8 + (i - 4) * 2.8 : -3.6 + i * 2.4
    const z = back ? -1.6 : 0
    const y = back ? 1.42 : 0.72
    figure(b, {
      x,
      y,
      z,
      size: 1.35,
      top: tops[i],
      hat: i % 2 ? 'beanie' : undefined,
      hair: ['#5a3a24', '#e0b060', '#20242c', '#a0522d'][i % 4],
      skin: ['#f0c8a0', '#c68642', '#e8b893', '#8d5524'][(i * 3) % 4],
      pants: '#35507e',
      hop: 0.35,
      hands: [
        [0.2, 1.1, 0.42],
        [-0.2, 1.1, 0.42],
      ],
    })
    // The book of songs, held upside down by one of them.
    b.kind = KIND.cardboard
    b.box(i === 2 ? GOLD : '#fffaf0', x, y + 1.56, z + 0.66, 0.72, 0.5, 0.05, {
      x: -0.5,
    })
    b.kind = KIND.plain
  }
}

/** A drop of sugar as large as a footstool. */
function gum(b: Bag, far: boolean, c: string, r: number) {
  b.kind = KIND.candy
  const n = far ? 7 : 18
  lathe(
    b,
    c,
    0,
    0,
    0,
    [
      [r, 0],
      [r * 1.02, r * 0.34],
      [r * 0.86, r * 0.86],
      [r * 0.5, r * 1.24],
      [0, r * 1.36],
    ],
    n,
  )
  b.kind = KIND.plain
}

function snow(stage: Stage) {
  const [A, Z] = SNOWY
  // Tracks of everybody who has come this way: pressed snow, blue in its shade.
  const track = (
    mid: (s: number) => number,
    a: number,
    z: number,
    wide = 0.5,
  ) => {
    for (const d of [-0.95, 0.95])
      trail(stage, a, z, (s) => mid(s) + d, wide, '#b9cde6', {
        kind: KIND.snow,
        step: 2,
        lift: 0.03,
        far: true,
      })
  }
  track((s) => 3.2 * sin(s / 17) - 1, A, Z)
  track((s) => 4.6 + 1.6 * sin(s / 12), A + 4, Z)
  track((s) => -5.6 + 1.4 * sin(s / 15 + 2), A + 9, Z)
  // Banks along both sides, blown up against the fence.
  const p = { x: 0, y: 0, z: 0 }
  for (let s = A; s < Z; s += 1.7)
    for (const side of [-1, 1]) {
      const q = sampleAt(stage.track, s)
      const w = side < 0 ? q.leftW : q.rightW
      const h = hash(s * 3.1 + side)
      at_(q, side * (w + 0.5 + h * 0.5), -0.06, p)
      stage.plot.at(s).forEach((b, level) => {
        if (level && h > 0.6) return
        b.home()
        b.kind = KIND.snow
        b.lump(
          h > 0.5 ? '#ffffff' : '#f3f8ff',
          p.x,
          p.y,
          p.z,
          1.3 + h * 0.5,
          0.36 + h * 0.4,
          1.3 + h * 0.4,
          s + side,
          level ? 0 : 2,
        )
        b.kind = KIND.plain
      })
    }
  // Coloured sugar: a snow angel, and stars that somebody shook out of a tin.
  for (let i = 0; i < 90; i++) {
    const s = A + 2 + hash(i * 1.9) * (Z - A - 4)
    const q = sampleAt(stage.track, s)
    at_(q, (hash(i * 7.7) - 0.5) * 17, 0.035, p)
    trinket(stage, s, p.x, p.y, p.z, hash(i) * 6, (b) => {
      b.kind = KIND.gloss
      const c = BULBS[i % 5]
      for (let j = 0; j < 3; j++)
        b.box(c, 0, 0.01 + j * 0.004, 0, 0.5, 0.03, 0.12, { y: j * 1.047 })
    })
  }
}

/** The ramp is gingerbread. It holds, says the baker. */
function ginger(stage: Stage) {
  const [A, Z] = [R.ramp[0] + 0.5, R.ramp[1] - 0.4]
  const icing = { kind: KIND.gloss, lift: 0.045, step: 0.7 }
  for (const side of [-1, 1]) {
    trail(
      stage,
      A,
      Z,
      (s) => side * (6.1 + 0.62 * sin(s * 1.5)),
      0.26,
      '#fffdf8',
      { ...icing, far: true },
    )
    trail(
      stage,
      A,
      Z,
      (s) => side * (6.1 - 0.62 * sin(s * 1.5)),
      0.26,
      '#ff9fc4',
      { ...icing, lift: 0.055 },
    )
  }
  // Seams between the slabs, piped by hand.
  for (let s = A + 4; s < Z; s += 5)
    for (let l = -9; l < 9; l += 0.62) {
      if (abs(l) < 3.6) continue
      const q = stage.track.samples
      void q
      const o = { x: 0, y: 0, z: 0 }
      const e = sampleAt(stage.track, s)
      if (abs(l) > e.leftW - 0.4) continue
      at_(e, l, 0.02, o)
      trinket(stage, s, o.x, o.y, o.z, 0, (b) => {
        b.kind = KIND.gloss
        b.lump('#fffdf8', 0, 0, 0, 0.32, 0.1, 0.3, l * 3 + s, 1)
      })
    }
  // Sweets on both edges, one to every other post.
  for (let s = A + 1, k = 0; s < Z; s += 2.4, k++)
    for (const side of [-1, 1]) {
      const e = sampleAt(stage.track, s)
      const o = { x: 0, y: 0, z: 0 }
      at_(e, side * (e.leftW + 0.55), 0, o)
      prop(stage, s, o.x, o.y, o.z, k, (b, far) =>
        gum(
          b,
          far,
          [RED, '#35b779', GOLD, '#8d5be0', '#ff7fb0', '#ff8a3d'][
            (k * 5 + (side > 0 ? 2 : 0)) % 6
          ],
          0.62,
        ),
      )
    }
}

export function* wayHome(stage: Stage): Generator<string, void> {
  snow(stage)
  yield 'snow'
  ;[1268, 1282, 1296, 1310, 1324].forEach((s, k) => {
    const p = sampleAt(stage.track, s)
    const o = { x: 0, y: 0, z: 0 }
    at_(p, 0, 0, o)
    prop(stage, s, o.x, o.y, o.z, p.yaw + PI, (b, far) =>
      arch(b, far, p.leftW + 1.5, k),
    )
    for (const lat of [-6, 0, 6]) {
      at_(p, lat, 7, o)
      stage.lamps.add(
        o.x,
        o.y,
        o.z,
        ['#ffd08a', '#ffb0a0', '#c8ffd0'][(k + (lat > 0 ? 1 : 0)) % 3],
        13,
        1.15,
      )
    }
  })
  yield 'arches'
  const beside = (
    s: number,
    lat: number,
    turn: number,
    draw: (b: Bag, far: boolean) => void,
    scale = 1,
  ) => {
    const q = stage.site(s, lat)
    prop(
      stage,
      s,
      q.x,
      q.y - 0.05,
      q.z,
      q.p.yaw + (Math.sign(lat) * PI) / 2 + turn,
      draw,
      scale,
    )
  }
  // The largest snowman of the street, so close that his hat gets in the way.
  beside(1304, 18.6, 0.5, snowman, 1.75)
  beside(1289, 15.4, 0.4, machine, 1.5)
  beside(1316, 14.6, 0.3, choir, 1.1)
  beside(1276, -14.6, -0.5, choir, 0.9)
  yield 'choir'
  // Firs with snow and lamps on them, sold out since Tuesday.
  for (const [s, lat, k] of [
    [1273, 15.4, 1],
    [1281, 16.6, 1.25],
    [1296, 15.2, 0.9],
    [1326, 14.8, 1.1],
    [1286, -14.8, 1.1],
    [1300, -14.4, 0.85],
  ])
    beside(
      s,
      lat,
      s,
      (b, far) => {
        const n = far ? 7 : 14
        b.kind = KIND.bark
        b.tube('#7a5236', 0, -0.4, 0, 0.36, 0, 1.4, 0, 0.3, far ? 5 : 9)
        for (let i = 0; i < 4; i++) {
          const [y, r] = [1 + i * 1.35, 2.3 - i * 0.5]
          b.kind = KIND.leaf
          b.cone(PINE[i % 2], 0, y, 0, r, 2.2, n, 0.5)
          b.kind = KIND.snow
          b.cone('#ffffff', 0, y + 0.98, 0, r * 0.62, 1.36, n, 0.9)
          b.kind = KIND.bulb
          b.glow = 1
          for (let j = 0; j < (far ? 4 : 9 - i); j++) {
            const a = (j / (far ? 4 : 9 - i)) * PI * 2 + i
            b.phase = ((i + j) % 5) / 10
            ball(
              b,
              BULBS[(i + j) % 5],
              sin(a) * r * 0.86,
              y + 0.34,
              cos(a) * r * 0.86,
              0.17,
              0.21,
              far ? 4 : 8,
              far ? 3 : 6,
            )
          }
          b.glow = b.phase = 0
        }
        b.kind = KIND.gloss
        b.glow = 0.7
        ball(b, GOLD, 0, 7.5, 0, 0.36, undefined, far ? 5 : 12, 8)
        b.glow = 0
      },
      k,
    )
  yield 'firs'
  ginger(stage)
  yield 'gingerbread'
  void [noise2, max, pipe, GINGER]
}
