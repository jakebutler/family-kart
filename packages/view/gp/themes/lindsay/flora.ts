// Orange trees in rows, olives, oaks, and what flowers beside the road.
import type * as T from 'three'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { fern } from '../../plants'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { broadleaf, palm } from '../../town'
import { LEAF, ORANGE, PEEL, pickOf, WHITE } from './place'
import { boughs, litter, OLIVES } from './hill'
import { fieldAt, FIELDS, frozen, heaters, keptFree } from './plan'
import { railway, TRACK } from './works'

const GREENS = [
  ['#1d5a2b', '#2b7734', '#4f9f3e'],
  ['#22612b', '#338238', '#5fae45'],
  ['#1a5230', '#28703a', '#44954a'],
]

/** 3 is at the roadside, 2 close to it, 1 a little way off, 0 far away. */
export type Detail = 0 | 1 | 2 | 3

/** Width of the crown at a height of 0 to 1: a dome that reaches the ground. */
const DOME: Record<
  0 | 1 | 2,
  readonly [wide: number, high: number, tone: number][]
> = {
  2: [
    [0.72, 0.1, 0],
    [1, 0.24, 0],
    [1.06, 0.46, 1],
    [0.9, 0.7, 1],
    [0.54, 0.9, 2],
  ],
  1: [
    [0.86, 0.1, 0],
    [1.08, 0.4, 1],
    [0.72, 0.82, 2],
  ],
  // Broad shoulders and a flat top: with a point it would pass for a fir.
  0: [
    [0.94, 0.1, 0],
    [0.96, 0.66, 1],
  ],
}

/**
 * The tree of Lindsay: a round, dark, glossy dome heavy with fruit, on a
 * whitewashed trunk. A distant one costs 23 triangles, a `wide` one that is
 * further away 21, and a `bare` one 12.
 */
export function orangeTree(
  b: Bag,
  fine: Detail,
  tall = 4.6,
  seed = 1,
  bare = false,
  wide = false,
) {
  const c = GREENS[Math.floor(hash(seed * 1.7) * 3)].map(ink)
  const r = tall * (0.43 + hash(seed * 2.3) * 0.06) * (wide ? 1.14 : 1)
  const lush = fine > 2
  if (fine > 2) fine = 2
  const sides = fine === 2 ? 9 : fine ? 7 : bare ? 4 : 5
  if (fine) {
    b.kind = KIND.wood
    b.tube(
      '#f6f1e4',
      0,
      -0.4,
      0,
      0.22,
      0,
      tall * 0.3,
      0,
      0.19,
      fine === 2 ? 6 : 4,
      false,
    )
  }
  b.kind = KIND.leaf
  b.phase = hash(seed * 3.1)
  const rows = DOME[fine as 0 | 1 | 2]
  const ring = rows.map(([w, h, tone], j) =>
    Array.from({ length: sides }, (_, k) => {
      const a = seed + ((k + (j % 2) * 0.5) / sides) * Math.PI * 2
      const q = r * w * (0.86 + 0.28 * hash(seed + j * 11 + k * 3))
      b.sway = 0.02 + h * 0.04
      return b.vert(
        Math.cos(a) * q,
        tall * (h + (hash(seed + k + j * 7) - 0.5) * 0.07),
        Math.sin(a) * q,
        c[tone],
        0.62 + h * 0.5,
      )
    }),
  )
  const top = b.vert(0, tall * (fine ? 0.98 : 0.96), 0, c[2], 1.14)
  for (let j = 0; j + 1 < ring.length; j++)
    for (let k = 0; k < sides; k++) {
      const m = (k + 1) % sides
      const [p, q] = [ring[j], ring[j + 1]]
      // Every other ring is turned by half a step.
      if (j % 2) {
        b.tri(p[k], q[k], q[m])
        b.tri(p[k], q[m], p[m])
      } else {
        b.tri(p[k], q[k], p[m])
        b.tri(p[m], q[k], q[m])
      }
    }
  const last = ring[ring.length - 1]
  for (let k = 0; k < sides; k++) b.tri(top, last[(k + 1) % sides], last[k])
  b.kind = KIND.plain
  if (bare) {
    b.sway = 0
    return
  }
  // Fruit hangs on the outside of the dome, where the sun is. It shines a
  // little by itself, so that it reads at speed and through the frost.
  const hung = (h: number, a: number) => {
    const w = Math.sqrt(Math.max(0, 1 - ((h - 0.36) / 0.68) ** 2)) * 1.02
    b.sway = 0.02 + h * 0.04
    return [Math.cos(a) * r * w, tall * h, Math.sin(a) * r * w] as const
  }
  // From a little way off, all of it is small diamonds that face out.
  const diamond = (
    h: number,
    a: number,
    wide: number,
    high: number,
    c: T.Color,
  ) => {
    const [x, y, z] = hung(h, a)
    const [ux, uz] = [-Math.sin(a) * wide, Math.cos(a) * wide]
    const [ox, oz] = [x * 1.06, z * 1.06]
    const v = [
      b.vert(ox - ux, y, oz - uz, c),
      b.vert(ox, y + high, oz, c),
      b.vert(ox + ux, y, oz + uz, c),
      b.vert(ox, y - high, oz, c),
    ]
    b.tri(v[0], v[1], v[2])
    b.tri(v[0], v[2], v[3])
  }
  const many = fine === 2 ? (lush ? 12 : 8) : fine ? 7 : wide ? 3 : 4
  for (let i = 0; i < many; i++) {
    const a = seed * 5 + i * 2.399
    const h = 0.18 + 0.56 * ((i * 0.618) % 1)
    const c = i % 3 ? ORANGE : PEEL
    b.glow = 0.16
    if (fine < 2) {
      const size = fine ? 0.36 : 0.5
      diamond(h, a, size, size, ink(c))
      continue
    }
    const [x, y, z] = hung(h, a)
    ball(b, c, x, y, z, 0.29, undefined, 6, lush ? 4 : 3)
    // They grow in twos and threes.
    if (lush && i % 3 === 0) {
      const [x2, y2, z2] = hung(h - 0.05, a + 0.24)
      ball(b, ORANGE, x2, y2, z2, 0.25, undefined, 6, 3)
    }
  }
  // The ripest have dropped already.
  if (lush)
    for (let i = 0; i < 3; i++) {
      const a = seed * 2 + i * 2.1
      const d = r * (0.95 + hash(seed + i) * 0.45)
      b.sway = 0
      b.glow = 0.08
      ball(
        b,
        i ? ORANGE : PEEL,
        Math.cos(a) * d,
        0.16,
        Math.sin(a) * d,
        0.24,
        undefined,
        6,
        3,
      )
    }
  b.glow = 0
  // Here and there one is still in blossom.
  if (fine && hash(seed * 7.7) < 0.22)
    for (let i = 0; i < (fine === 2 ? 14 : 6); i++)
      diamond(
        0.3 + 0.6 * (((i + 0.5) * 0.618) % 1),
        seed * 3 + i * 2.399,
        0.3,
        0.2,
        ink(WHITE),
      )
  b.sway = 0
}

/** Tall and ragged with a pale trunk: they stand in lines against the wind. */
function eucalyptus(b: Bag, far: boolean, tall: number, seed: number) {
  b.kind = KIND.wood
  b.tube('#e4d8c4', 0, -0.5, 0, 0.4, 0.4, tall * 0.8, 0, 0.16, 5, false)
  b.kind = KIND.leaf
  b.phase = hash(seed)
  b.sway = 0.2
  const n = far ? 2 : 3
  for (let i = 0; i < n; i++) {
    const h = 0.42 + (0.5 * i) / Math.max(1, n - 1)
    const a = seed + i * 2.399
    const w = tall * (0.17 - Math.abs(h - 0.6) * 0.14) * (far ? 1.5 : 1)
    b.lump(
      ['#6f9478', '#5f866c', '#7fa384'][i % 3],
      Math.cos(a) * w * 0.7,
      tall * h,
      Math.sin(a) * w * 0.7,
      w,
      tall * (far ? 0.24 : 0.13),
      w,
      seed + i,
      0,
      '#a5c0a0',
    )
  }
  b.sway = 0
  b.phase = 0
  b.kind = KIND.plain
}

/** An olive tree: a twisted trunk below a cloud of silver. */
export function oliveTree(b: Bag, fine: Detail, tall = 5.4, seed = 1) {
  b.kind = KIND.wood
  const lean = (hash(seed) - 0.5) * 1.2
  if (fine) {
    b.tube(
      '#8d7a68',
      0,
      -0.5,
      0,
      0.42,
      lean * 0.5,
      tall * 0.26,
      0.1,
      0.3,
      5,
      false,
    )
    for (const s of [-1, 1])
      b.tube(
        '#8d7a68',
        lean * 0.5,
        tall * 0.25,
        0.1,
        0.24,
        lean + s * 0.9,
        tall * 0.55,
        s * 0.4,
        0.12,
        4,
        false,
      )
  }
  b.kind = KIND.leaf
  b.phase = hash(seed * 3)
  b.sway = 0.09
  const lobes = fine === 2 ? 5 : fine ? 3 : 1
  for (let i = 0; i < lobes; i++) {
    const a = seed + i * 2.399
    const out = lobes === 1 ? 0 : tall * 0.2
    const r = tall * (lobes === 1 ? 0.4 : 0.26 + hash(seed + i) * 0.06)
    b.lump(
      ['#7d9468', '#8aa176', '#728a62'][i % 3],
      lean + Math.cos(a) * out,
      tall * (0.66 + (i % 2) * 0.12),
      Math.sin(a) * out,
      r,
      r * 0.74,
      r,
      seed + i * 3,
      0,
      '#b4c49c',
    )
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** A small stove with a chimney that stands between the trees. */
function heater(b: Bag, far: boolean) {
  if (far) {
    b.box('#a8523a', 0, 0.6, 0, 0.4, 1.2, 0.4)
    return
  }
  lathe(
    b,
    '#b5583c',
    0,
    0,
    0,
    [
      [0.42, 0],
      [0.44, 0.4],
      [0.15, 0.52],
      [0.24, 1.24],
    ],
    5,
  )
  b.glow = 0.35
  b.box('#ff8a2e', 0, 0.26, 0.36, 0.3, 0.16, 0.2)
  b.glow = 0
}

/** Keeps the railway and its sheds clear. */
function onRails(t: ReturnType<typeof railway>, x: number, z: number) {
  const along = (x - t.x) * t.ux + (z - t.z) * t.uz
  const off = Math.abs((z - t.z) * t.ux - (x - t.x) * t.uz)
  return off < 6.5 && along > TRACK.from - 18 && along < TRACK.to + 18
}

/** Yields after every sixty trees, so that phones get their answers. */
export function* plant(stage: Stage) {
  const { track, land, plot, caps } = stage
  for (const list of frozen(track)) list.length = 0
  Object.assign(plot.turf, {
    tip: '#efd98a',
    flowers: ['#ffb52e', '#fff3dc', '#ff9a2e'],
    // Nothing grows between the rows but trees.
    bare: (x: number, z: number) => !!fieldAt(x, -z, 1),
  })
  const rails = railway(stage)
  const kept = (e: number, n: number) => onRails(rails, e, -n) || keptFree(e, n)

  // Ruler-straight rows. What stands far from the road is drawn more simply.
  const taken = (e: number, n: number, k: number) => {
    const f = fieldAt(e, n, 3.5)
    return !!f && FIELDS.indexOf(f) < k
  }
  let done = 0
  for (const [k, f] of FIELDS.entries()) {
    const a = (f.along * Math.PI) / 180
    const rows = Math.max(1, Math.floor(f.wide / f.row) + 1)
    const many = Math.floor(f.long / f.gap) + 1
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < many; j++) {
        const v = (i - (rows - 1) / 2) * f.row
        const u = (j - (many - 1) / 2) * f.gap
        const e = f.e + Math.sin(a) * u + Math.cos(a) * v
        const n = f.n + Math.cos(a) * u - Math.sin(a) * v
        if (kept(e, n) || taken(e, n, k)) continue
        // The ground ends 150 m from the road.
        if (e < land.x0 - 138 || e > land.x1 + 138) continue
        if (-n < land.z0 - 138 || -n > land.z1 + 138) continue
        const seed = k * 97 + i * 31.7 + j * 7.3
        // A gap here and there, where a young tree waits.
        if (hash(seed * 1.3) < 0.02) continue
        const x = e
        const z = -n
        const hit = land.nearest(x, z)
        const { s } = hit.p
        const flown = s > 544 && s < 768
        const olive = f.tree === 'olive'
        if (hit.d < (olive ? 5 : 3.4) && !(flown && s < 660)) continue
        // Below the flume the legs need room.
        if (flown && s > 640 && hit.d < 3) continue
        const y = land.height(x, z)
        const close = flown ? Math.max(0, hit.d) + 12 : hit.d
        // The long view back over the grove from the olive bend is the fullest
        // of the lap: trees grow simple a little sooner there.
        const c = s > 1000 && s < 1200 ? close * 1.45 : close
        const level = c < 6 ? 3 : c < 13 ? 2 : c < 27 ? 1 : 0
        const fine = Math.max(0, level - (caps.phone ? 1 : 0)) as Detail
        // A phone draws nothing but the far ones: round beside the road.
        const plain = caps.phone && c < 14 ? 1 : 0
        const wild = close > 110
        if (caps.phone && close > 60 && (i + j) % 2) continue
        const tall =
          (olive ? 5.2 : 4.6) + hash(seed * 3.3) * 1.1 + (wild ? 1 : 0)
        if (close < 60) land.cast(x, z, tall * 0.44, tall * 0.4, 0.4)
        // Ice for the last lap, where drivers pass close by.
        if (level === 3 && !olive && !flown) {
          const group = s < 520 ? 3 : s < 986 ? 0 : s < 1044 ? 1 : 2
          for (let i = 0; i < 7; i++) {
            const a = seed + i * 2.399
            const h = 0.2 + hash(seed + i) * 0.3
            frozen(track)[group].push([
              x + Math.cos(a) * tall * 0.47,
              y + tall * h,
              z + Math.sin(a) * tall * 0.47,
              0.35 + hash(seed * 3 + i) * 0.6,
            ])
          }
        }
        const [near, far] = plot.at(s)
        for (const b of [near, far]) {
          // Every other one is enough when the whole stretch is far away.
          if (b === far && !caps.phone && close > 60 && (i + j) % 2) continue
          b.place(x, y, z, hash(seed) * 6)
          if (olive) oliveTree(b, b === far ? 0 : fine, tall, seed)
          else
            orangeTree(
              b,
              b === far ? plain : fine,
              tall,
              seed,
              b === far && close > 20,
              close > 70,
            )
          b.home()
          b.kind = KIND.plain
        }
        if (++done % 60 === 0) yield 'orange trees'
      }
  }
  yield 'orange trees'

  // Black hoses along the rows bring them water, one drop at a time.
  for (const [k, f] of FIELDS.entries()) {
    const a = (f.along * Math.PI) / 180
    const rows = Math.max(1, Math.floor(f.wide / f.row) + 1)
    for (let i = 0; i < rows; i++)
      for (let u = -f.long / 2; u < f.long / 2; u += 6) {
        const v = (i - (rows - 1) / 2) * f.row + 1.5
        const at = (w: number) => {
          const e = f.e + Math.sin(a) * w + Math.cos(a) * v
          const n = f.n + Math.cos(a) * w - Math.sin(a) * v
          return [e, land.height(e, -n) + 0.1, -n] as const
        }
        const [p, q] = [at(u), at(Math.min(f.long / 2, u + 6))]
        const [e, n] = [(p[0] + q[0]) / 2, -(p[2] + q[2]) / 2]
        if (kept(e, n) || taken(e, n, k)) continue
        const hit = land.nearest(e, -n)
        const low = hit.p.s > 544 && hit.p.s < 700
        if (hit.d < (low ? 5 : 2) || hit.d > (low ? 24 : 26)) continue
        const [b] = plot.at(hit.p.s)
        const c = ink('#6a4a33')
        const [ux, uz] = [Math.cos(a) * 0.1, Math.sin(a) * 0.1]
        const w = [
          b.vert(p[0] - ux, p[1], p[2] - uz, c),
          b.vert(p[0] + ux, p[1], p[2] + uz, c),
          b.vert(q[0] - ux, q[1], q[2] - uz, c),
          b.vert(q[0] + ux, q[1], q[2] + uz, c),
        ]
        b.quad(w[0], w[1], w[2], w[3])
      }
    yield 'hoses'
  }

  yield* litter(stage)
  boughs(stage, 1112, OLIVES)
  yield 'old olives'

  // The trees that split the grove road.
  for (const bl of track.blocks) {
    if (bl.look !== 'row') continue
    for (let s = bl.s0 + 2.6; s < bl.s1 - 1; s += 5) {
      const at = stage.onRoad(s, (bl.lat0 + bl.lat1) / 2)
      land.cast(at.x, at.z, 2.2, 2, 0.4)
      stage.stand({ ...at, y: at.y + 0.6 }, (b, far) =>
        orangeTree(b, far ? (caps.phone ? 1 : 0) : 3, 5, s),
      )
    }
  }

  yield 'grove rows'

  // Live oaks on the golden slopes, and big shade trees in town.
  for (let i = 0; i < 70; i++) {
    // The ground ends 150 m beyond the road.
    const e = land.x1 + 62 + hash(i * 3.7) * 76
    const n = -150 + hash(i * 5.3) * 360
    const s = land.nearest(e, -n).p.s
    const y = land.height(e, -n)
    plot.at(s).forEach((b, level) => {
      if (level && i % 2) return
      b.place(e, y - 0.3, -n, i)
      broadleaf(b, true, 8 + hash(i) * 4, i, ['#4a6b35', '#7c9448'])
      b.home()
      b.kind = KIND.plain
    })
  }
  for (const [e, n, tall] of [
    [-33, 8, 10],
    [-34, 32, 11],
    [-33, -24, 9],
    [38, 34, 10],
    [36, -14, 11],
    [-30, 104, 11],
    [44, 112, 9],
    [-28, 134, 12],
    [30, 172, 10],
    [-58, 92, 10],
    [-40, 118, 11],
    [40, -46, 10],
    [48, -70, 11],
  ]) {
    const { s } = land.nearest(e, -n).p
    land.cast(e, -n, tall * 0.4, tall * 0.3, 0.35)
    plot.at(s).forEach((b, level) => {
      b.place(e, land.height(e, -n), -n, e)
      broadleaf(b, level === 1, tall, e, ['#3f7f3a', '#7ab552'])
      b.home()
      b.kind = KIND.plain
    })
  }

  yield 'shade trees'

  // Windbreaks between the fields.
  for (const [e0, n0, e1, n1] of [
    [-106, 104, -106, -46],
    [-176, 150, -176, -190],
    [30, 224, 220, 224],
    [252, 30, 252, -150],
    [122, -92, 122, -214],
    [-60, -248, 110, -248],
  ]) {
    const many = Math.floor(Math.hypot(e1 - e0, n1 - n0) / 7.5)
    for (let i = 0; i <= many; i++) {
      const u = i / many
      const e = e0 + (e1 - e0) * u + (hash(i + e0) - 0.5) * 1.6
      const n = n0 + (n1 - n0) * u + (hash(i * 3 + n0) - 0.5) * 1.6
      const hit = land.nearest(e, -n)
      if (hit.d < 9 || hash(i * 7 + e0) < 0.1) continue
      const y = land.height(e, -n)
      plot.at(hit.p.s).forEach((b, level) => {
        b.place(e, y, -n, i)
        eucalyptus(b, level === 1 || hit.d > 50, 13 + hash(i * 5) * 6, i + e0)
        b.home()
      })
    }
    yield 'windbreaks'
  }
  // Tall old fan palms line the avenue.
  for (const [s, lat] of [
    [1222, -19],
    [1240, 21],
    [1258, -21.6],
    [1284, 27],
    [16, -27.5],
    [28, 32],
    [44, -27.5],
    [78, 18.4],
    [92, -27],
  ]) {
    const at = stage.site(s, lat)
    stage.stand(at, (b, far) => palm(b, far, 13 + hash(s) * 4, s))
  }

  yield 'palms'

  // Heaters wait all year for one cold night.
  for (const group of heaters(stage)) {
    for (const [x, y, z] of group) {
      const { s } = land.nearest(x, z).p
      plot.at(s).forEach((b, level) => {
        b.place(x, y - 1.24, z, x)
        heater(b, level === 1)
        b.home()
      })
      // A small pool of fire light for each.
      stage.lamps.add(x, y + 0.6, z, '#ff9a2a', 7.5, 2.4)
    }
    yield 'heaters'
  }

  // Poppies, lupins and mustard at the foot of the fences.
  const n = track.samples.length
  let seed = 7
  for (let i = 0; i < n; i += 1) {
    if (i % 100 === 99) yield 'flowers'
    for (const side of [-1, 1]) {
      const p = track.samples[i]
      seed += 1.93
      if (hash(seed) > 0.6 * caps.plants) continue
      if (p.level !== 0 || p.s > 1172) continue
      if (p.s < 278 || (p.s > 505 && p.s < 930) || (p.s > 1160 && p.s < 1200))
        continue
      const lat = side * (reach(p, side) + 1.1 + hash(seed * 3) * 2.6)
      const x = p.x - p.nx * lat
      const z = p.z - p.nz * lat
      if (land.nearest(x, z).d < 0.8) continue
      const [near] = plot.at(p.s)
      near.place(x, land.height(x, z) - 0.05, z, seed)
      near.phase = hash(seed * 5)
      if (hash(seed * 7) < 0.3) fern(near, 0.5, seed)
      else {
        const c = pickOf(
          ['#ff9a2e', '#ffb52e', '#8a7be0', '#ffd84a', WHITE],
          Math.floor(p.s / 26) + side,
        )
        for (let k = 0; k < 4; k++) {
          const fx = (hash(seed + k) - 0.5) * 1.6
          const fz = (hash(seed + k * 2.3) - 0.5) * 1.6
          const h = 0.3 + hash(seed + k * 5) * 0.3
          near.sway = 0.06
          near.kind = KIND.leaf
          near.cone(LEAF, fx, 0, fz, 0.12, h, 3, k)
          near.kind = KIND.plain
          near.cone(c, fx, h - 0.06, fz, 0.19, 0.14, 5, k, 0.95)
          near.sway = 0
        }
      }
      near.home()
      near.kind = KIND.plain
    }
  }
}
