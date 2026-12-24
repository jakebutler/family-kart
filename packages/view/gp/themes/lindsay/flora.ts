// Orange trees in rows, olives, oaks, and what flowers beside the road.
import { PLANTS } from '../../foliage'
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

/** The shade of the leaves, and those in the sun. */
const GREENS = [
  ['#17502a', '#5fae45'],
  ['#1c5a2a', '#6cb84a'],
  ['#16492d', '#52a34c'],
]

/** 3 is at the roadside, 2 close to it, 1 a little way off, 0 far away. */
export type Detail = 0 | 1 | 2 | 3

/**
 * The tree of Lindsay: a round, dark, glossy dome heavy with fruit, on a
 * whitewashed trunk. Every fourth one is still in blossom.
 */
export function orangeTree(b: Bag, fine: Detail, tall = 4.6, seed = 1) {
  const k = tall / 4.6
  const wide = k * (0.95 + hash(seed * 2.3) * 0.14)
  const [shade, sun] = GREENS[Math.floor(hash(seed * 1.7) * 3)]
  b.stamp(hash(seed * 7.7) < 0.25 ? PLANTS.blossom : PLANTS.orange, {
    turn: seed,
    size: [wide, k, wide],
    hues: [shade, sun, '#f6f1e4', hash(seed * 5.3) < 0.7 ? ORANGE : PEEL],
  })
  if (fine < 3) return
  // The ripest have dropped already.
  b.kind = KIND.peel
  for (let i = 0; i < 4; i++) {
    const a = seed * 2 + i * 1.7
    const d = tall * 0.46 * (0.95 + hash(seed + i) * 0.45)
    b.glow = 0.08
    ball(
      b,
      i ? ORANGE : PEEL,
      Math.cos(a) * d,
      0.13,
      Math.sin(a) * d,
      0.17,
      undefined,
      6,
      4,
    )
  }
  b.glow = 0
  b.kind = KIND.plain
}

/** Tall and ragged with a pale trunk: they stand in lines against the wind. */
function eucalyptus(b: Bag, _far: boolean, tall: number, seed: number) {
  const k = tall / 12
  b.stamp(PLANTS.gum, { turn: seed * 3, size: [k * 1.1, k, k * 1.1] })
}

/** An olive tree: a twisted trunk below a cloud of silver. */
export function oliveTree(b: Bag, _fine: Detail, tall = 5.4, seed = 1) {
  const k = tall / 5.4
  const wide = k * (0.95 + hash(seed) * 0.25)
  b.stamp(PLANTS.olive, { turn: seed * 3, size: [wide, k, wide] })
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
          else orangeTree(b, b === far ? plain : fine, tall, seed)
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
