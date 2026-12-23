// Orange trees in rows, olives, oaks, and what flowers beside the road.
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { fern } from '../../plants'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { broadleaf } from '../../town'
import { LEAF, ORANGE, PEEL, pickOf, WHITE } from './place'
import { FIELDS, heaters, KEEP } from './plan'

const GREENS = [
  ['#24612c', '#2f7a34', '#4b9a40'],
  ['#2a682c', '#378338', '#5aa546'],
  ['#205a30', '#2c7338', '#459244'],
]

/** 2 is close to the road, 1 a little way off, 0 far away. */
export type Detail = 0 | 1 | 2

/** A round, dark orange tree with a whitewashed trunk. */
export function orangeTree(b: Bag, fine: Detail, tall = 4.6, seed = 1) {
  const c = GREENS[Math.floor(hash(seed * 1.7) * 3)].map(ink)
  const r = tall * (0.4 + hash(seed * 2.3) * 0.05)
  const sides = fine === 2 ? 9 : fine ? 7 : 5
  if (fine) {
    b.kind = KIND.wood
    b.tube(
      '#f6f1e4',
      0,
      -0.4,
      0,
      0.2,
      0,
      tall * 0.34,
      0,
      0.17,
      fine === 2 ? 6 : 4,
      false,
    )
  }
  b.kind = KIND.leaf
  b.phase = hash(seed * 3.1)
  const rows: [number, number, number][] =
    fine === 2
      ? [
          [0.55, 0.14, 0],
          [0.98, 0.3, 0],
          [1.04, 0.52, 1],
          [0.84, 0.77, 1],
          [0.44, 0.95, 2],
        ]
      : [
          [0.75, 0.13, 0],
          [1.06, 0.45, 1],
          [0.66, 0.86, 2],
        ]
  const ring = rows.map(([w, h, tone], j) =>
    Array.from({ length: sides }, (_, k) => {
      const a = seed + ((k + (j % 2) * 0.5) / sides) * Math.PI * 2
      const q = r * w * (0.88 + 0.24 * hash(seed + j * 11 + k * 3))
      b.sway = 0.02 + h * 0.05
      return b.vert(
        Math.cos(a) * q,
        tall * (h + (hash(seed + k + j * 7) - 0.5) * 0.06),
        Math.sin(a) * q,
        c[tone],
        0.6 + h * 0.5,
      )
    }),
  )
  const top = b.vert(0, tall * 1.02, 0, c[2], 1.14)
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
  // Fruit in the sun, and here and there a tree still in blossom.
  const bloom = hash(seed * 7.7) < 0.12
  const many = fine === 2 ? 11 : fine ? 6 : 3
  for (let i = 0; i < many; i++) {
    const a = seed * 5 + i * 2.399
    const h = 0.26 + 0.52 * ((i + 0.5) / many)
    const w = Math.sqrt(Math.max(0, 1 - ((h - 0.48) / 0.52) ** 2)) * 1.03
    b.sway = 0.02 + h * 0.05
    const size = fine === 2 ? 0.25 : fine ? 0.3 : 0.42
    ball(
      b,
      bloom ? WHITE : i % 3 ? ORANGE : PEEL,
      Math.cos(a) * r * w,
      tall * h,
      Math.sin(a) * r * w,
      size,
      undefined,
      4,
      2,
    )
  }
  b.sway = 0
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
    b.box('#4a4f58', 0, 0.6, 0, 0.4, 1.2, 0.4)
    return
  }
  lathe(
    b,
    '#5b5148',
    0,
    0,
    0,
    [
      [0.42, 0],
      [0.44, 0.4],
      [0.16, 0.52],
      [0.16, 1.16],
      [0.26, 1.24],
      [0, 1.26],
    ],
    6,
  )
  b.glow = 0.35
  b.box('#ff8a2e', 0, 0.26, 0.36, 0.3, 0.16, 0.2)
  b.glow = 0
}

export function plant(stage: Stage) {
  const { track, land, plot, caps } = stage
  const kept = (e: number, n: number) =>
    KEEP.some(([w, s, x, y]) => e > w && e < x && n > s && n < y)

  // Ruler-straight rows. What stands far from the road is drawn more simply.
  FIELDS.forEach((f, k) => {
    const a = (f.along * Math.PI) / 180
    const rows = Math.max(1, Math.floor(f.wide / f.row) + 1)
    const many = Math.floor(f.long / f.gap) + 1
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < many; j++) {
        const v = (i - (rows - 1) / 2) * f.row
        const u = (j - (many - 1) / 2) * f.gap
        const e = f.e + Math.sin(a) * u + Math.cos(a) * v
        const n = f.n + Math.cos(a) * u - Math.sin(a) * v
        if (kept(e, n)) continue
        const x = e
        const z = -n
        const hit = land.nearest(x, z)
        const flown = hit.p.s > 544 && hit.p.s < 768
        const olive = f.tree === 'olive'
        if (hit.d < (olive ? 5 : 3.4) && !(flown && hit.p.s < 660)) continue
        // Below the flume the legs need room.
        if (flown && hit.p.s > 640 && hit.d < 3) continue
        const seed = k * 97 + i * 31.7 + j * 7.3
        if (hash(seed * 1.3) < 0.03) continue
        const y = land.height(x, z)
        const close = flown ? Math.max(0, hit.d) + 12 : hit.d
        const fine: Detail = caps.phone
          ? close < 16
            ? 1
            : 0
          : close < 15
            ? 2
            : close < 40
              ? 1
              : 0
        if (hash(seed * 5.9) > caps.trees + (close < 20 ? 1 : 0)) continue
        const tall = (olive ? 5.2 : 4.5) + hash(seed * 3.3) * 1.1
        land.cast(x, z, tall * 0.44, tall * 0.4, 0.4)
        plot.at(hit.p.s).forEach((b, level) => {
          b.place(x, y, z, hash(seed) * 6)
          const d = (level ? 0 : fine) as Detail
          if (olive) oliveTree(b, d, tall, seed)
          else orangeTree(b, d, tall, seed)
          b.home()
          b.kind = KIND.plain
        })
      }
  })

  // The trees that split the grove road.
  for (const bl of track.blocks) {
    if (bl.look !== 'row') continue
    for (let s = bl.s0 + 2.6; s < bl.s1 - 1; s += 5) {
      const at = stage.onRoad(s, (bl.lat0 + bl.lat1) / 2)
      land.cast(at.x, at.z, 2.2, 2, 0.4)
      stage.stand({ ...at, y: at.y + 0.6 }, (b, far) =>
        orangeTree(b, far ? 0 : 2, 5.4, s),
      )
    }
  }

  // Live oaks on the golden slopes, and big shade trees in town.
  for (let i = 0; i < 70; i++) {
    const e = 318 + hash(i * 3.7) * 110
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

  // Heaters wait all year for one cold night.
  for (const group of heaters(stage))
    for (const [x, y, z] of group) {
      const { s } = land.nearest(x, z).p
      plot.at(s).forEach((b, level) => {
        b.place(x, y - 1.24, z, x)
        heater(b, level === 1)
        b.home()
      })
    }

  // Poppies, lupins and mustard at the foot of the fences.
  const n = track.samples.length
  let seed = 7
  for (let i = 0; i < n; i += 1)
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
