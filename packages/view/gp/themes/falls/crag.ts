// The rock of the gorge, the climb and the woods: broken faces, ledges that
// come and go, ribs, coves and horns, instead of steps.
import { keyed } from '../../../../gp/track'
import type { GpSample, GpTrack } from '../../../../gp/types'
import { type Land, reach } from '../../land'
import { type Bag, clamp, ease, ink, KIND, noise2 } from '../../mesh'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import * as T from 'three'
import { FALLS } from './falls'

/** A number from 0 to 1 for three whole ones. */
export function dice(i: number, j: number, k: number) {
  let n =
    Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1103515245)
  n = Math.imul(n ^ (n >>> 15), 1597334677)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

/**
 * Rock that broke along its joints: tilted slabs that jut out of each other,
 * about `w` wide and `h` high. From 0 in the clefts to 1.2 on the noses.
 */
export function slabs(x: number, y: number, w: number, h: number, k: number) {
  const u = x / w
  const v = y / h
  const i = Math.floor(u)
  const j = Math.floor(v)
  let best = -9
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++) {
      const du = u - a - 0.5 - (dice(a, b, k) - 0.5) * 0.8
      const dv = v - b - 0.5 - (dice(a, b, k + 1) - 0.5) * 0.8
      const r = Math.max(Math.abs(du), Math.abs(dv))
      const z =
        dice(a, b, k + 2) +
        (dice(a, b, k + 3) - 0.5) * 1.1 * du +
        (dice(a, b, k + 4) - 0.62) * 0.8 * dv -
        Math.max(0, r - 0.52) * 2.6
      if (z > best) best = z
    }
  return clamp(best, 0, 1.2)
}

export type Zone = 'timber' | 'climb' | 'gorge'

type Kind = {
  /** Height of each ledge as a share of the wall, and its greatest width. */
  ledges: [up: number, wide: number][]
  /** Rows of corners between two ledges. */
  rows: number
  /** Metres that ribs and coves reach back. */
  ribs: number
  /** Metres that large and small slabs jut out. */
  large: number
  small: number
  /** Metres back for each metre up. */
  lean: number
  tones: readonly string[]
}

const GREY = ['#8d8174', '#a39382', '#7d7469', '#b3a18b', '#978876']
const EARTH = ['#7c7566', '#88806f', '#6f6a5d', '#918875']
const WOODS: Kind = {
  ledges: [[0.55, 1.6]],
  rows: 6,
  ribs: 1.5,
  large: 0.9,
  small: 0.45,
  lean: 0.16,
  tones: EARTH,
}
/** The climb and the gorge have the same number of rows, so that they join. */
const BLUFF: Kind = {
  ledges: [
    [0.17, 1.8],
    [0.38, 2.4],
    [0.6, 2.1],
    [0.8, 1.7],
  ],
  rows: 8,
  ribs: 4.2,
  large: 2.1,
  small: 0.75,
  lean: 0.055,
  tones: GREY,
}
/** Gentler where the wall is low and the road is near. */
function kindAt(s: number): Kind {
  if (s < 400) return WOODS
  const u = ease(630, 676, s)
  if (u === 1) return BLUFF
  return {
    ...BLUFF,
    ribs: 2.4 + 1.8 * u,
    large: 1.5 + 0.6 * u,
    small: 0.6 + 0.15 * u,
    lean: 0.085 - 0.03 * u,
  }
}
const seedOf = (s: number) => (s < 400 ? 70 : 20)

/** Which rock stands beside the road here. */
export function rockAt(s: number, side: number): Zone | null {
  if (s >= 180 && s < 374) return 'timber'
  if (side < 0 && s >= 528 && s < 650) return 'climb'
  if (s >= 650 && s < 972) return 'gorge'
  return null
}

/** Bays in a rock face, with level ground for something to stand on. */
export const BAYS = [
  { s: 540, side: -1, half: 6, deep: 5 },
  { s: 598, side: -1, half: 6, deep: 5 },
  { s: 214, side: 1, half: 7, deep: 4.5 },
] as const
const bay = (s: number, side: number) =>
  BAYS.reduce(
    (o, b) =>
      b.side === side
        ? Math.max(
            o,
            b.deep * (1 - ease(b.half - 3, b.half + 2, Math.abs(s - b.s))),
          )
        : o,
    0,
  )

/** 1 behind the great falls, 0 away from them. */
export const spray = (s: number, side: number, soft = 16) =>
  side < 0
    ? 1 - ease(2, soft, Math.max(0, FALLS.s0 - s, s - FALLS.s1))
    : 0.55 * (1 - ease(2, soft, Math.max(0, FALLS.s0 - s, s - FALLS.s1)))

/** Where the rim stays level, for what stands or hangs there. */
const LEVEL: [s0: number, s1: number, side: number][] = [
  [640, 700, 1],
  [700, 732, 1],
  [738, 764, -1],
  [768, 836, -1],
  [866, 900, 1],
]

type P3 = { x: number; y: number; z: number }

/** The frame of the road between two samples. */
export function roadAt(track: GpTrack, s: number) {
  const { samples } = track
  const n = samples.length
  const u = s / 2
  const i = Math.floor(u)
  const p = samples[((i % n) + n) % n]
  const q = samples[(((i + 1) % n) + n) % n]
  const k = u - i
  const mix = (a: number, b: number) => a + (b - a) * k
  return {
    p: k < 0.5 ? p : q,
    x: mix(p.x, q.x),
    y: mix(p.y, q.y),
    z: mix(p.z, q.z),
    nx: mix(p.nx, q.nx),
    ny: mix(p.ny, q.ny),
    nz: mix(p.nz, q.nz),
    reach: (side: number) => mix(reach(p, side), reach(q, side)),
  }
}

/** What a stretch of a column is made of. */
const FLOOR = 0
const ROCK = 1
const SHELF = 2
const TURF = 3
const BED = 4

type Point = { o: number; y: number; what: number }

/** One upright line of the rock face, from the road's edge to the hills. */
export type Column = {
  s: number
  side: number
  zone: Zone
  foot: number
  /** Where the rock ends and grass begins. */
  top: number
  points: Point[]
  /** 0 is bare rock, 1 a bank of earth and grass. */
  soft: number
  /** The place that is `o` metres outside the road's edge. */
  at(o: number, y: number): P3
}

/** Ground kept free on the inside of a bend, before its centre. */
function room(track: GpTrack, s: number, side: number) {
  const a = roadAt(track, s - 8).p
  const b = roadAt(track, s + 8).p
  let turn = b.yaw - a.yaw
  if (turn > Math.PI) turn -= Math.PI * 2
  if (turn < -Math.PI) turn += Math.PI * 2
  if (turn * side <= 0.02) return Infinity
  return Math.max(0.6, (16 / Math.abs(turn) - reach(a, side)) * 0.9)
}

/** How far the slabs reach out at a place on the face, in metres. */
function relief(x: number, y: number, k: Kind, seed: number) {
  // Blocks slant a little, all the same way, as beds of rock do.
  const u = x + y * 0.16
  const v = y - x * 0.07
  return (
    slabs(u, v, 6.4, 9.5, seed) * k.large +
    slabs(u * 1.02 + 3, v, 2.3, 3.4, seed + 9) * k.small
  )
}

/** The rock face at a station, or null where the ground is low. */
export function column(
  track: GpTrack,
  land: Land,
  s: number,
  side: number,
): Column | null {
  const zone = rockAt(s, side)
  if (!zone) return null
  const f = roadAt(track, s)
  const wide = f.reach(side)
  const foot = f.y - f.ny * side * wide
  const { left, right } = land.theme.land
  const bank = keyed(side < 0 ? left : right, s)
  if (bank - foot < 2.4) return null
  const k = kindAt(s)
  const v = side * 40
  const wash = spray(s, side)
  const most = room(track, s, side)
  const rough = noise2(s / 13 + v, 3.7)
  const tall = bank - foot
  const level = LEVEL.some(([a, b, e]) => e === side && s > a && s < b)
  const horn =
    zone === 'timber' || level
      ? 0
      : Math.max(0, noise2(s / 17 + v, 12.2) * 2.1 - 1.05) *
        Math.min(7, tall * 0.28)
  // The river has cut a notch into the rim where it goes over.
  const river =
    side < 0 ? 1 - ease(-1, 4, Math.max(FALLS.s0 - s, s - FALLS.s1)) : 0
  const plain = bank + horn + (noise2(s / 3.1 + v, 5.1) - 0.5) * 1.1
  const top =
    plain +
    (FALLS.top - 0.5 + (noise2(s / 2.1, 9.4) - 0.5) * 1.1 - plain) * river
  const soft =
    zone === 'timber'
      ? ease(0.36, 0.56, noise2(s / 15 + v, 21.3))
      : zone === 'gorge'
        ? ease(0.3, 0.55, noise2(s / 16 + v, 21.3) + (13 - top) * 0.05) *
          ease(20, 12, top)
        : 0
  const points: Point[] = [{ o: -0.1, y: foot - 0.25, what: FLOOR }]
  // The foot of the rock stands back from the road, here more and there less.
  const hollow = bay(s, side)
  const sunk = foot < -1.5
  const stand =
    hollow > 0.4
      ? hollow
      : zone === 'timber'
        ? 1.2 + noise2(s / 7 + v, 8.8) * 1.6
        : 0.25 + noise2(s / 9 + v, 8.8) * 0.8
  points.push({ o: stand * 0.55, y: foot + 0.05, what: FLOOR })
  points.push({ o: stand, y: foot + 0.12, what: FLOOR })
  // Behind the great falls the wall steps back, and is hollow below the lip.
  const cave = side < 0 ? spray(s, side, 12) : 0
  const base = foot + 0.12
  const high = top - base
  const back = (y: number) => {
    const h = y - base
    const u = h / high
    const rib =
      (noise2(s / 11 + v + h * 0.012, 1.5 + h * 0.02) * 0.72 +
        noise2(s / 4.1 + v, 7.5 + h * 0.05) * 0.28) *
      k.ribs *
      // Near the water it stands close, so that the river fills the gorge.
      (sunk ? 0.3 + 0.7 * ease(0, 14, y) : 1)
    const jut = relief(s + v * 31, y, k, seedOf(s))
    const full = 1.2 * (k.large + k.small)
    return (
      stand +
      (sunk ? Math.max(0, y) : h) * k.lean +
      rib * (1 - 0.7 * cave) +
      (full - jut) *
        (1 - 0.72 * soft) *
        (sunk ? 0.55 + 0.45 * ease(0, 9, y) : 1) +
      soft * h * (zone === 'timber' ? 0.5 : 0.78) +
      // Broad enough at the top for the river to leap from.
      cave * (3.2 * Math.sin(Math.min(1, u * 1.15) * Math.PI) + 2.2 * u)
    )
  }
  const n = k.ledges.length
  // Rock slips along faults, so ledges stop and go on higher or lower.
  const fault = Math.floor(s / 9.3 + noise2(s / 30, 2) * 2)
  const slip = (dice(fault, side + 5, 3) - 0.5) * 0.09
  const cuts = k.ledges.map(([up], i) => {
    const wander = (noise2(s / 21 + v, i * 9.1) - 0.5) * 0.17
    return (
      base + high * clamp(up + wander + slip * (i % 2 ? 1 : -0.8), 0.05, 0.95)
    )
  })
  let shelf = 0
  let from = base
  for (let i = 0; i <= n; i++) {
    const to = i < n ? cuts[i] : top
    for (let j = 1; j <= k.rows; j++) {
      const y = from + ((to - from) * j) / k.rows
      points.push({ o: back(y) + shelf, y, what: ROCK })
    }
    if (i === n) break
    const width =
      k.ledges[i][1] *
      clamp(noise2(s / 9.5 + v, i * 5.7 + 2) * 2.7 - 0.95, 0, 1.25) *
      (1 - cave) *
      (1 - 0.8 * soft)
    const last = points[points.length - 1]
    shelf += width
    points.push({ o: last.o + width, y: to + 0.1 + width * 0.12, what: SHELF })
    from = to + 0.1 + width * 0.12
  }
  const rim = points[points.length - 1].o
  const at = (o: number, y: number) => {
    const lat = side * (wide + Math.min(o, most))
    return { x: f.x - f.nx * lat, y, z: f.z - f.nz * lat }
  }
  const down = (o: number) => {
    const q = at(o, 0)
    return land.height(q.x, q.z)
  }
  if (river > 0.5) {
    const bed = FALLS.top - 0.9
    for (const [o, y] of [
      [0.4, top + 0.05],
      [1.6, bed],
      [4, bed],
      [8, bed],
      [17, bed - 0.8],
    ])
      points.push({ o: rim + o, y, what: BED })
    return { s, side, zone, foot, top, points, soft, at }
  }
  // Turf hangs a little over the edge.
  points.push({ o: rim - 0.35, y: top + 0.3, what: TURF })
  points.push({ o: rim + 0.8, y: top + 0.42, what: TURF })
  points.push({
    o: rim + 3.4,
    y: Math.max(down(rim + 3.4) + 0.4, bank * 0.94 + horn * 0.45),
    what: TURF,
  })
  points.push({ o: rim + 8, y: down(rim + 8) + 0.25, what: TURF })
  points.push({ o: rim + 17, y: down(rim + 17) - 0.8, what: TURF })
  return { s, side, zone, foot, top, points, soft, at }
}

/** Metres from the road's edge to the rock at a height. */
export function rockOut(
  track: GpTrack,
  land: Land,
  s: number,
  side: number,
  y: number,
) {
  const c = column(track, land, s, side)
  if (!c) return 0
  return outAt(c, y)
}
export function outAt({ points }: Column, y: number) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (b.what >= TURF) return a.o
    if (b.y < y) continue
    const u = b.y - a.y < 0.01 ? 0 : clamp((y - a.y) / (b.y - a.y), 0, 1)
    return a.o + (b.o - a.o) * u
  }
  return 0
}

const MOSS = ['#4f7a34', '#6b9440', '#5d873a', '#86a552']
const FERNY = ['#3f7038', '#55853d', '#477a3b']
const c0 = new T.Color()
const c1 = new T.Color()

/** A tone that wanders through a list. */
function drift(list: readonly string[], u: number, out: T.Color) {
  const x = clamp(u, 0, 0.9999) * (list.length - 1)
  const i = Math.floor(x)
  return out.copy(ink(list[i])).lerp(ink(list[i + 1]), x - i)
}

export const DARK = ink('#4a4540')
const OCHRE = ink('#b98f5c')
const PALE = ink('#c9beab')
export const ALGA = ink('#5f6b46')
const SOIL = ink('#6d5138')

/** Rock lies in beds, each with a tone of its own, with rust and seeps. */
export function beds(
  s: number,
  y: number,
  v: number,
  tones: readonly string[] = GREY,
) {
  const bed = y * 0.21 - s * 0.012 + noise2(s / 19 + v, y / 23) * 2.4
  const k = Math.floor(bed)
  const u = ease(0.35, 0.65, bed - k)
  const tone = dice(k, 1, 7) * (1 - u) + dice(k + 1, 1, 7) * u
  drift(tones, tone, c0)
  const patch = noise2(s / 7 + v, y / 5 + 40)
  c0.lerp(OCHRE, 0.45 * ease(0.62, 0.9, patch))
  c0.lerp(PALE, 0.4 * ease(0.66, 0.92, noise2(s / 2.6 + v, y / 3.4 + 11)))
  // Dark where water seeps down.
  const seep = noise2(s / 1.7 + v, y / 26 + 5)
  return c0.lerp(DARK, 0.6 * ease(0.6, 0.86, seep))
}

/** Colour of the rock at a place on the face. */
function stone(c: Column, y: number) {
  const { s, side } = c
  const v = side * 40
  beds(s, y, v, kindAt(s).tones)
  const wet = spray(s, side, 26)
  c0.lerp(DARK, 0.72 * wet)
  if (c.foot < -1.5) c0.lerp(ALGA, 0.55 * ease(2.2, 0.2, y))
  // Clefts lie in the shade, and noses are bleached.
  const k0 = kindAt(s)
  const jut =
    relief(s + v * 31, y, k0, seedOf(s)) / (1.2 * (k0.large + k0.small))
  c0.multiplyScalar(0.62 + 0.52 * ease(0.05, 0.75, jut))
  return c0
}

/**
 * Is the usual ground left out here, because this rock covers it? They overlap
 * by a few metres where the rock ends, or there is a hole in the hill.
 */
export const covered = (track: GpTrack, land: Land, s: number, side: number) =>
  [s - 8, s - 4, s, s + 4, s + 8].every((q) => column(track, land, q, side))

/** The moss, grass or soil that lies on the face at a height. */
function growth(c: Column, y: number) {
  const v = c.side * 40
  const u = noise2(c.s / 6 + v, y / 4)
  return drift(c.zone === 'timber' ? FERNY : MOSS, u, c1)
}

/** Metres along the road between two upright lines, near and far. */
const STEP = [0.8, 4]

/** Draws one side of the course, stretch by stretch. */
function* faces(stage: Stage, side: number): Steps<void> {
  const { track, land, plot, caps } = stage
  const runs: [number, number][] = []
  // Where the rock is high enough to be drawn at all.
  for (let s = 170; s < 980; s += 2) {
    const on = !!column(track, land, s, side)
    const last = runs[runs.length - 1]
    if (s % 80 === 0) yield 'rock'
    if (on && last?.[1] === s - 2) last[1] = s
    else if (on) runs.push([s, s])
  }
  yield 'rock'
  for (const level of [0, 1]) {
    if (caps.phone && level === 0) continue
    const step = caps.phone ? 2.5 : STEP[level]
    const skip = level || caps.phone ? 3 : 1
    for (const [s0, s1] of runs) {
      const many = Math.max(1, Math.round((s1 - s0) / step))
      let old: (Column & { verts: number[][] }) | null = null
      let bag: Bag | null = null
      for (let i = 0; i <= many; i++) {
        const s = s0 + ((s1 - s0) * i) / many
        const found = column(track, land, s, side)
        if (!found) {
          old = null
          continue
        }
        const c = thinner(found, skip)
        // Its ends curl back into the ground.
        const curl = Math.max(0, 1 - Math.min(s - s0, s1 - s) / 3)
        if (curl > 0)
          for (const p of c.points) if (p.what) p.o += curl * curl * 9
        const home = plot.at(Math.min(s, s1 - 0.01))[level]
        if (old && bag && bag !== home) {
          // The last column again, in the bag of the next stretch.
          old = { ...old, verts: [] }
        }
        bag = home
        const now = { ...c, verts: [] as number[][] }
        if (old) strip(bag, old, now)
        old = now
        if (i % 4 === 3) yield 'rock'
      }
      yield 'rock'
    }
  }
}

/** The same column with fewer rows, for the distance. */
function thinner(c: Column, skip: number): Column {
  if (skip < 2) return c
  let run = 0
  const points = c.points.filter((p, i) => {
    const next = c.points[i + 1]
    if (p.what !== ROCK) {
      run = 0
      return true
    }
    run++
    return next?.what !== ROCK || run % skip === 0
  })
  return { ...c, points }
}

/** A corner of a column for one kind of surface. */
function corner(
  b: Bag,
  c: Column & { verts: number[][] },
  j: number,
  kind: number,
) {
  const mine = (c.verts[j] ??= [])
  const slot = kind === KIND.rock ? 0 : kind === KIND.leaf ? 1 : 2
  if (mine[slot] !== undefined) return mine[slot]
  const p = c.points[j]
  const q = c.at(p.o, p.y)
  const sunk = c.foot < -1.5
  b.kind = kind
  b.wet = sunk && p.y < 2.2 ? 1 : 0
  let tone: T.Color
  let shade = 1
  if (kind === KIND.rock) tone = stone(c, p.y)
  else if (kind === KIND.leaf) tone = growth(c, p.y)
  else tone = c1.copy(SOIL)
  if (j === 0) shade = 0.75
  const i = b.vert(q.x, q.y, q.z, tone, shade)
  b.wet = 0
  mine[slot] = i
  return i
}

function strip(
  b: Bag,
  a: Column & { verts: number[][] },
  c: Column & { verts: number[][] },
) {
  const n = Math.min(a.points.length, c.points.length)
  const { side } = a
  for (let j = 0; j + 1 < n; j++) {
    const p = a.points[j]
    const q = a.points[j + 1]
    const r = c.points[j]
    const t = c.points[j + 1]
    const { what } = q
    const wide = Math.max(q.o - p.o, t.o - r.o)
    const sunk = p.y < -0.4 && a.foot < -1.5
    let kind: number = KIND.rock
    if (what === TURF) kind = KIND.leaf
    else if (what === SHELF) kind = wide > 0.45 && !sunk ? KIND.leaf : KIND.rock
    else if (what === FLOOR)
      kind = sunk ? KIND.rock : a.zone === 'timber' ? KIND.leaf : KIND.dirt
    else if (a.soft > 0.35 && !sunk) {
      // Grass and moss hold where the bank is not too steep.
      const rise = Math.min(q.y - p.y, t.y - r.y)
      const run = Math.max(q.o - p.o, t.o - r.o)
      // In large patches, or it looks like a quilt.
      const patch = noise2(a.s / 7, p.y / 5 + a.side * 9)
      if (run / Math.max(rise, 0.05) > 0.95 - a.soft * 0.75 + patch * 0.5)
        kind = KIND.leaf
    }
    const va = corner(b, a, j, kind)
    const vb = corner(b, a, j + 1, kind)
    const vc = corner(b, c, j, kind)
    const vd = corner(b, c, j + 1, kind)
    if (side < 0) b.quad(vb, va, vd, vc)
    else b.quad(va, vb, vc, vd)
  }
  b.kind = KIND.plain
}

export function* crags(stage: Stage): Steps<void> {
  for (const side of [-1, 1]) yield* faces(stage, side)
}

/** Where something can stand: on each shelf that is broad enough. */
export function shelves(track: GpTrack, land: Land, p: GpSample, side: number) {
  const c = column(track, land, p.s, side)
  if (!c) return []
  const spots: { x: number; y: number; z: number; wide: number }[] = []
  const put = (a: Point, b: Point) => {
    const o = (a.o + b.o) / 2
    spots.push({ ...c.at(o, (a.y + b.y) / 2), wide: b.o - a.o })
  }
  put(c.points[0], c.points[2])
  c.points.forEach((b, i) => {
    if (b.what === SHELF) put(c.points[i - 1], b)
  })
  return spots
}

/** Places on the bare face, with the way it looks there. */
export function* cracks(
  track: GpTrack,
  land: Land,
  every: number,
): Generator<{
  s: number
  side: number
  x: number
  y: number
  z: number
  yaw: number
  zone: Zone
  dice: number
}> {
  let n = 0
  for (const side of [-1, 1])
    for (let s = 182; s < 968; s += 1.3) {
      n++
      const c = column(track, land, s, side)
      if (!c) continue
      const tall = c.top - Math.max(0.6, c.foot)
      const luck = dice(n, side + 3, 77)
      if (luck > (tall * 1.3) / every) continue
      const y =
        Math.max(0.6, c.foot + 0.4) + tall * dice(n, side + 3, 78) * 0.96
      const o = rockOut(track, land, s, side, y)
      const { p } = roadAt(track, s)
      yield {
        s,
        side,
        ...c.at(o - 0.05, y),
        yaw: p.yaw + (side < 0 ? -Math.PI / 2 : Math.PI / 2),
        zone: c.zone,
        dice: dice(n, side + 3, 79),
      }
    }
}
