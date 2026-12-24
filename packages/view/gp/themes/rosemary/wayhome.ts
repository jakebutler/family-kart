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

/**
 * One wheel in fresh snow: a groove with the tread in it, and what it pushed
 * out to either side. The way is a list of stations and metres from the middle.
 */
function rut(stage: Stage, way: readonly [number, number][], off: number) {
  const o = { x: 0, y: 0, z: 0 }
  // Metres to the right, metres up, and how much light gets there.
  const cut = [
    [-0.36, 0.015, 1],
    [-0.25, 0.085, 1],
    [-0.17, 0.02, 0.86],
    [0.17, 0.02, 0.86],
    [0.25, 0.085, 1],
    [0.36, 0.015, 1],
  ]
  const spot = (i: number, e: number, on = 0) => {
    const [p, q] = [way[max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]]
    const [u, v] = [q[0] - p[0], q[1] - p[1]]
    const long = Math.hypot(u, v) || 1
    return [
      way[i][0] - (v / long) * e + (u / long) * on,
      way[i][1] + (u / long) * e + (v / long) * on,
    ] as const
  }
  const white = ink('#f6faff').clone()
  const deep = ink('#dbe6f4').clone()
  const tread = ink('#bfd0e6').clone()
  for (let i = 0; i + 1 < way.length; i++)
    stage.plot.at(way[i][0]).forEach((b, level) => {
      if (level && i % 3) return
      b.home()
      b.kind = KIND.snow
      const next = Math.min(way.length - 1, i + (level ? 3 : 1))
      const row = (j: number) =>
        (level ? cut.slice(2, 4) : cut).map(([e, up, shade], k) => {
          const [s, lat] = spot(j, off + e)
          at_(sampleAt(stage.track, s), lat, up, o)
          return b.vert(
            o.x,
            o.y,
            o.z,
            level || k === 2 || k === 3 ? deep : white,
            shade,
          )
        })
      const [p, q] = [row(i), row(next)]
      for (let k = 0; k + 1 < p.length; k++)
        b.quad(p[k], p[k + 1], q[k], q[k + 1])
      if (level) return
      // The tread: chevrons that point the way.
      for (const on of [0.02, 0.29])
        for (const side of [-1, 1]) {
          const at = (e: number, f: number) => {
            const [s, lat] = spot(i, off + e, f)
            at_(sampleAt(stage.track, s), lat, 0.028, o)
            return b.vert(o.x, o.y, o.z, tread)
          }
          const [l, r] = side < 0 ? [-0.15, -0.02] : [0.02, 0.15]
          const lean = 0.09 * side
          b.quad(
            at(l, on + lean),
            at(r, on - lean),
            at(l, on + lean + 0.11),
            at(r, on - lean + 0.11),
          )
        }
    })
}

function snow(stage: Stage) {
  const [A, Z] = SNOWY
  // Tracks of everybody who has come this way.
  const drove = (a: number, z: number, mid: (s: number) => number) => {
    const way: [number, number][] = []
    for (let s = a; s <= z; s += 0.55) way.push([s, mid(s)])
    for (const d of [-0.82, 0.82]) rut(stage, way, d)
  }
  drove(A - 0.5, Z + 0.4, (s) => 3.2 * sin(s / 17) - 1)
  drove(A + 1, Z + 0.4, (s) => 4.8 + 1.6 * sin(s / 12))
  drove(A + 6, Z + 0.4, (s) => -5.6 + 1.4 * sin(s / 15 + 2))
  drove(A + 14, Z + 0.4, (s) => 1.4 + 3.6 * sin(s / 9.5))
  // One of them could not resist.
  const ring = Array.from({ length: 58 }, (_, i): [number, number] => {
    const a = (i / 44) * PI * 2
    return [1301.5 + sin(a) * (3 + i * 0.012), -3 - cos(a) * (3 + i * 0.012)]
  })
  for (const d of [-0.82, 0.82]) rut(stage, ring, d)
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

/** Who hangs where in the chimney: names, wool and cuffs. */
const SOCKS: [string, string, string][] = [
  ['JED', '#e5243a', '#fffdf6'],
  ['THERESA', '#2f9f5b', '#fffdf6'],
  ['EMERSON', '#2f68dc', '#ffd23c'],
  ['ELIZA', '#ff6fa8', '#fffdf6'],
  ['EVERLYN', '#8d5be0', '#ffe27a'],
  ['THE DOG', '#c98f55', '#fff3dc'],
]

/** A stocking with a name on its cuff and more in it than it can hold. */
function stocking(
  b: Bag,
  far: boolean,
  name: string,
  wool: string,
  cuff: string,
  k: number,
) {
  const n = far ? 7 : 18
  b.kind = KIND.carpet
  const path: [number, number, number, number][] = [
    [0, 0, 0, 0.78],
    [0, -1, 0, 0.74],
    [0, -2, 0.02, 0.7],
    [0.05, -2.8, 0.05, 0.78],
    [0.6, -3.3, 0.08, 0.72],
    [1.3, -3.4, 0.08, 0.6],
  ]
  for (let i = 0; i + 1 < path.length; i++) {
    const [x, y, z, r] = path[i]
    const [u, v, w, q] = path[i + 1]
    b.tube(i === 1 ? cuff : wool, x, y, z, r, u, v, w, q, n, false)
  }
  ball(b, cuff, 1.3, -3.4, 0.08, 0.68, 0.64, n, far ? 4 : 9)
  ball(b, cuff, -0.12, -2.95, 0.05, 0.76, 0.66, n, far ? 4 : 9)
  b.kind = KIND.snow
  b.tube(cuff, 0, -0.3, 0, 0.94, 0, 0.5, 0, 0.94, n)
  // What sticks out: a cane, a bear's ear, and a carrot for whoever pulls.
  b.kind = KIND.gloss
  b.tube(RED, -0.3, 0.3, 0, 0.12, -0.42, 1.5, 0, 0.12, far ? 5 : 9)
  b.tube('#fffdf6', -0.42, 1.5, 0, 0.12, -0.05, 1.78, 0, 0.12, far ? 5 : 9)
  if (k % 2) ball(b, '#b97c44', 0.34, 0.72, 0, 0.4, 0.4, n, far ? 4 : 9)
  else b.tube('#ff8a2f', 0.3, 0.2, 0, 0.3, 0.42, 1.3, 0.05, 0.05, far ? 5 : 12)
  b.kind = KIND.steel
  b.tube('#6a707d', 0, 0.4, -0.7, 0.07, 0, 1.2, -1.2, 0.07, 6)
  b.kind = KIND.plain
  if (!far)
    words(b, name, 0, -0.06, 0.96, name.length > 6 ? 0.24 : 0.32, INK, 0.05)
}

/** On a ledge, in a nightcap: not a creature was stirring, except this one. */
function mouse(b: Bag, far: boolean) {
  const n = far ? 8 : 22
  b.kind = KIND.planks
  b.box('#8a5a34', 0, -0.2, -0.2, 4.6, 0.3, 2)
  for (const x of [-1.6, 1.6])
    b.tube('#5d3c22', x, -0.3, 0.4, 0.14, x, -1.6, -1, 0.14, 6)
  b.kind = KIND.carpet
  ball(b, '#a7a3ad', 0, 0.86, 0, 0.78, 0.9, n, n >> 1)
  ball(b, '#efe6e2', 0, 0.8, 0.26, 0.58, 0.68, n, n >> 1)
  ball(b, '#a7a3ad', 0, 1.86, 0.14, 0.62, 0.56, n, n >> 1)
  b.tube('#a7a3ad', 0, 1.78, 0.5, 0.36, 0, 1.7, 0.98, 0.14, n)
  for (const s of [-1, 1]) {
    ball(b, '#a7a3ad', s * 0.56, 2.26, 0, 0.42, 0.42, n, n >> 1)
    ball(b, '#ffb3c2', s * 0.56, 2.26, 0.1, 0.32, 0.34, n, n >> 1)
    b.tube(
      '#a7a3ad',
      s * 0.6,
      1.1,
      0.2,
      0.17,
      s * 0.66,
      0.86,
      0.86,
      0.13,
      far ? 5 : 10,
    )
    ball(b, '#ffb3c2', s * 0.3, 0.06, 0.66, 0.24, 0.14, n, 6)
  }
  b.kind = KIND.gloss
  for (const s of [-1, 1]) {
    ball(b, '#ffffff', s * 0.24, 2.02, 0.56, 0.17, 0.2, n, 8)
    ball(b, INK, s * 0.23, 2.02, 0.68, 0.1, 0.13, n, 8)
  }
  ball(b, '#ff7f9c', 0, 1.74, 1.04, 0.13, 0.11, n, 7)
  // The cap, with a bobble that has slipped over one ear.
  b.kind = KIND.fabric
  for (let i = 0; i < 5; i++) {
    const at = (u: number) =>
      [u * u * 1.15, 2.3 + sin(u * 2.2) * 0.86, 0.02] as const
    const [p, q] = [at(i / 5), at((i + 1) / 5)]
    b.tube(
      i % 2 ? '#fffdf6' : ROYAL,
      ...p,
      0.58 - i * 0.1,
      ...q,
      0.48 - i * 0.1,
      n,
      false,
    )
  }
  b.kind = KIND.snow
  ball(b, '#ffffff', 1.2, 2.98, 0.02, 0.22, undefined, n, 8)
  // A candle in one paw, and a finger on the lips with the other.
  b.kind = KIND.gloss
  b.tube('#fff3dc', 0.72, 0.72, 1.0, 0.15, 0.72, 1.7, 1.0, 0.14, far ? 6 : 12)
  b.kind = KIND.plain
  b.glow = 1
  ball(b, '#ffe08a', 0.72, 1.98, 1, 0.13, 0.27, far ? 5 : 10, 7)
  b.glow = 0
  b.kind = KIND.wood
  b.tube('#8a5a34', -1.5, -0.1, 0.4, 0.07, -1.5, 1.6, 0.4, 0.07, 6)
  b.box('#c98f55', -1.5, 1.7, 0.44, 1.5, 0.76, 0.1, { z: 0.08 })
  b.kind = KIND.plain
  if (!far) words(b, 'SHHH', -1.5, 1.52, 0.52, 0.4, INK, 0.04)
}

function flue(stage: Stage) {
  SOCKS.forEach(([name, wool, cuff], i) => {
    const side = i % 2 ? 1 : -1
    const s = 1384.6 + Math.floor(i / 2) * 4.6 + (i % 2) * 1.9
    const p = stage.onRoad(s, side * 6.1)
    prop(
      stage,
      Math.min(s, 1399),
      p.x,
      p.y + 6.1,
      p.z,
      side * PI * 0.3,
      (b, far) => stocking(b, far, name, wool, cuff, i),
    )
  })
  const p = stage.onRoad(1382.2, 6.1)
  prop(stage, 1382, p.x, p.y + 3.5, p.z, PI * 0.26, mouse)
  stage.lamps.add(p.x - 1, p.y + 5, p.z + 1, '#ffd890', 7, 1)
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
  flue(stage)
  yield 'stockings'
  void [noise2, max, pipe, GINGER]
}
