import { keyed, spanOf } from '../../gp/track'
import type { GpBlock, GpDeck, GpSample, GpTrack } from '../../gp/types'
import { bankAt, Land, reach, rocky } from './land'
import { Bag, blendInk, ease, hash, hash2, ink, KIND } from './mesh'
import { RoadSurface } from './surface'
import type { Plot } from './world'

const RED = '#e5382f'
const CREAM = '#fff3dc'
const GRASS = ['#4f9a3c', '#5aa843', '#458c38', '#67b34a']
const FOREST = ['#2f7038', '#377d3d', '#2a6635', '#418a42']
const ROCK = ['#7f747b', '#8a7d80', '#746a73', '#938685']
const CANYON = ['#93705c', '#a07a62', '#876554', '#ad8769']
const SAND = ['#d8c088', '#cdb27a', '#e2cd98']

type V3 = { x: number; y: number; z: number }
type Look = {
  kind: number
  /** Colour of one road cell. `u` runs from -1 at the left to 1. */
  paint: (p: GpSample, u: number, lane: number) => string
  kerb: (p: GpSample, side: number) => string | null
  line: string | null
  shoulder: (p: GpSample, side: number) => string
}

const A = { x: 0, y: 0, z: 0 }
const B = { x: 0, y: 0, z: 0 }
const C = { x: 0, y: 0, z: 0 }
const D = { x: 0, y: 0, z: 0 }

function put(p: GpSample, lat: number, lift: number, o: V3) {
  o.x = p.x - p.nx * lat
  o.y = p.y - p.ny * lat + lift
  o.z = p.z - p.nz * lat
  return o
}

const pick = (list: readonly string[], n: number) =>
  list[Math.floor(hash(n) * list.length) % list.length]

function looks(track: GpTrack): (p: GpSample) => Look {
  const every = (p: GpSample, m: number) => Math.floor(p.s / m) % 2 === 0
  const stripes = (p: GpSample) => (every(p, 4) ? RED : CREAM)
  const asphalt: Look = {
    kind: KIND.road,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#565f70', '#525b6c'], p.i * 1.7 + u)
        : pick(['#626c7d', '#5d6778'], p.i * 2.3 + u),
    kerb: (p) => (Math.abs(p.bank) > 0.03 ? stripes(p) : CREAM),
    line: '#ffe9b0',
    shoulder: (p, side) =>
      (side < 0 ? p.leftShoulder : p.rightShoulder) > 2
        ? pick(['#a7d25a', '#98c64f'], p.i)
        : pick(GRASS, p.i * 3 + side),
  }
  const dirt: Look = {
    kind: KIND.rock,
    paint: (p, u) =>
      Math.abs(Math.abs(u) - 0.32) < 0.14
        ? '#8a5836'
        : pick(['#b17a48', '#a87243', '#b9834f'], p.i * 1.3 + u * 5),
    kerb: (p) => (Math.abs(p.bank) > 0.05 ? stripes(p) : null),
    line: null,
    shoulder: (p, side) =>
      (side < 0 ? p.leftShoulder : p.rightShoulder) > 2
        ? pick(['#c99a5b', '#bf8f50'], p.i)
        : pick(FOREST, p.i * 3 + side),
  }
  const planks: Look = {
    kind: KIND.wood,
    paint: (p) => ['#c98d52', '#b97c44', '#d49a5e'][p.i % 3],
    kerb: () => '#8f5a33',
    line: null,
    shoulder: () => '#8f5a33',
  }
  const leap: Look = {
    ...planks,
    paint: (p, u) => {
      // Arrows of light point at the lip.
      const v = (p.s + Math.abs(u) * 5) % 8
      return v < 2.6 && Math.abs(u) < 0.9 ? '#ffd24a' : planks.paint(p, u, 0)
    },
    kerb: (p) => stripes(p),
  }
  const bed: Look = {
    kind: KIND.rock,
    paint: (p, u) => pick(SAND, p.i * 1.9 + Math.round(u * 6)),
    kerb: () => null,
    line: null,
    shoulder: (p, side) => pick(['#8d9a72', '#7d8a68'], p.i + side),
  }
  const cliff: Look = {
    ...bed,
    paint: (p, u) => pick(CANYON, p.i * 1.1 + Math.round(u * 5)),
    shoulder: (p, side) => pick(CANYON, p.i * 1.3 + side),
  }
  const yard: Look = {
    ...asphalt,
    kind: KIND.road,
    paint: (p, u) =>
      Math.abs(u) < 0.42
        ? pick(['#6b6a6c', '#656468'], p.i + u)
        : pick(['#7a7672', '#827d76'], p.i * 2.1 + u),
    shoulder: (p, side) => pick(['#d9b677', '#cfa967'], p.i * 3 + side),
  }
  const timber = spanOf(track, 'timber')
  const creek = spanOf(track, 'creek')
  const trestle = spanOf(track, 'trestle')
  const mill = spanOf(track, 'mill')
  const flights = spanOf(track, 'leap')
  const lip = track.glide[0].s
  const water = track.water[0]
  return (p) => {
    const s = p.s
    if (s >= timber.s0 && s < creek.s0) return dirt
    if (s >= creek.s0 && s < creek.s1) return s < 368 ? dirt : planks
    if (s >= trestle.s0 && s < trestle.s1) return planks
    if (s >= flights.s0 && s < lip) return leap
    if (s >= lip && s < water.s0 + 6) return cliff
    if (s >= water.s0 && s < water.s1) return bed
    if (s >= mill.s0 && s < mill.s1) return yard
    return asphalt
  }
}

/** Two metres of road, as separate flat cells so that every colour is crisp. */
function cell(
  bag: Bag,
  a: GpSample,
  b: GpSample,
  a0: number,
  a1: number,
  b0: number,
  b1: number,
  h0: number,
  h1: number,
  color: string,
  land: Land,
  tint = 1,
) {
  put(a, a0, h0, A)
  put(a, a1, h1, B)
  put(b, b0, h0, C)
  put(b, b1, h1, D)
  const c = ink(color)
  bag.quad(
    bag.vert(A.x, A.y, A.z, c, tint * land.shadeAt(A.x, A.z)),
    bag.vert(B.x, B.y, B.z, c, tint * land.shadeAt(B.x, B.z)),
    bag.vert(C.x, C.y, C.z, c, tint * land.shadeAt(C.x, C.z)),
    bag.vert(D.x, D.y, D.z, c, tint * land.shadeAt(D.x, D.z)),
  )
}

const LANES = [-1, -0.62, -0.3, 0.3, 0.62, 1]

function road(track: GpTrack, land: Land, plot: Plot, surface: RoadSurface) {
  const look = looks(track)
  const water = track.water[0]
  const n = track.samples.length
  const drive = new Bag()
  for (let i = 0; i < n; i++) {
    const a = track.samples[i]
    const b = track.samples[(i + 1) % n]
    const [near, far] = plot.at(a.s)
    const l = look(a)
    const wet = a.s >= water.s0 - 2 && a.s < water.s1 ? 1 : 0
    const start = near.pos.length
    const from = near.idx.length
    near.kind = l.kind
    near.wet = wet
    const w = (p: GpSample, u: number) => u * (u < 0 ? p.leftW : p.rightW)
    for (let k = 0; k + 1 < LANES.length; k++) {
      const u0 = LANES[k]
      const u1 = LANES[k + 1]
      const mid = (u0 + u1) / 2
      cell(
        near,
        a,
        b,
        w(a, u0),
        w(a, u1),
        w(b, u0),
        w(b, u1),
        0,
        0,
        l.paint(a, mid, k),
        land,
      )
    }
    const kerbs = [l.kerb(a, -1), l.kerb(a, 1)]
    for (const side of [-1, 1]) {
      const kerb = kerbs[side < 0 ? 0 : 1]
      const ea = side < 0 ? -a.leftW : a.rightW
      const eb = side < 0 ? -b.leftW : b.rightW
      const oa = side * reach(a, side)
      const ob = side * reach(b, side)
      near.kind = kerb ? KIND.plain : l.kind
      if (kerb) {
        const ia = ea - side * 0.55
        const ib = eb - side * 0.55
        if (side < 0) cell(near, a, b, ea, ia, eb, ib, 0.09, 0.02, kerb, land)
        else cell(near, a, b, ia, ea, ib, eb, 0.02, 0.09, kerb, land)
      }
      near.kind = l === planksOf(l) ? l.kind : wet ? KIND.rock : KIND.leaf
      const tone = l.shoulder(a, side)
      const lift = kerb ? 0.07 : 0
      if (side < 0) cell(near, a, b, oa, ea, ob, eb, 0, lift, tone, land)
      else cell(near, a, b, ea, oa, eb, ob, lift, 0, tone, land)
    }
    drive.pos = near.pos.slice(start)
    drive.idx = near.idx.slice(from).map((v) => v - start / 3)
    surface.add(drive)
    if (l.line) {
      near.kind = KIND.plain
      if (i % 4 < 2)
        cell(near, a, b, -0.13, 0.13, -0.13, 0.13, 0.02, 0.02, l.line, land)
    }
    near.kind = KIND.plain
    near.wet = 0

    if (i % 2) continue
    const c = track.samples[(i + 2) % n]
    far.wet = wet
    far.kind = l.kind
    for (const side of [-1, 1]) {
      const ea = side < 0 ? -a.leftW : a.rightW
      const ec = side < 0 ? -c.leftW : c.rightW
      const tone = l.paint(a, side * 0.5, 0)
      if (side < 0) cell(far, a, c, ea, 0, ec, 0, 0, 0, tone, land)
      else cell(far, a, c, 0, ea, 0, ec, 0, 0, tone, land)
      const oa = side * reach(a, side)
      const oc = side * reach(c, side)
      const edge = kerbs[0] ?? l.shoulder(a, side)
      if (side < 0) cell(far, a, c, oa, ea, oc, ec, 0, 0.05, edge, land)
      else cell(far, a, c, ea, oa, ec, oc, 0.05, 0, edge, land)
    }
    far.kind = KIND.plain
    far.wet = 0
  }
}

/** Wooden looks keep their planks out to the edge. */
function planksOf(l: Look) {
  return l.kind === KIND.wood ? l : null
}

function startLine(track: GpTrack, plot: Plot, land: Land) {
  const a = track.samples[0]
  const b = track.samples[1]
  plot.both(0, (bag) => {
    for (let row = 0; row < 2; row++)
      for (let k = 0; k < 16; k++) {
        const w = (a.leftW + a.rightW) / 16
        const lat = -a.leftW + k * w
        const mid = (p: GpSample) => ({ ...p })
        const p0 = mid(a)
        const p1 = mid(b)
        for (const key of ['x', 'y', 'z'] as const) {
          const d = b[key] - a[key]
          p0[key] = a[key] + d * row * 0.5
          p1[key] = a[key] + d * (row + 1) * 0.5
        }
        const tone = (k + row) % 2 ? '#fffaf0' : '#1d2333'
        cell(bag, p0, p1, lat, lat + w, lat, lat + w, 0.035, 0.035, tone, land)
      }
  })
}

type Rung = [out: number, y: number, color: string, kind: number]

/** What stands beside the road at one station, from its edge outward. */
function beside(p: GpSample, side: number, land: Land, room: number): Rung[] {
  const lat = side * reach(p, side)
  const foot = p.y - p.ny * lat
  const bank = bankAt(p, side)
  const climb = bank - foot
  const at = (out: number) => {
    const x = p.x - p.nx * (lat + side * out)
    const z = p.z - p.nz * (lat + side * out)
    return land.height(x, z)
  }
  const wide = (out: number) => Math.min(out, room)
  const n = p.i * 4 + (side < 0 ? 0 : 2)
  const rough = (k: number, m: number) => hash(n * 3.7 + k * 11) * m
  const grass = pick(rocky(p, side) ? FOREST : GRASS, n)
  if (climb > 1.4) {
    const canyon = p.level < 0 || climb > 16
    const tones = canyon ? CANYON : ROCK
    const tone = (k: number) => pick(tones, n * 1.7 + k * 5.3)
    const out: Rung[] = [[0, foot - 0.2, tone(0), KIND.rock]]
    const steps = climb > 16 ? 5 : climb > 7 ? 3 : 2
    const lean = climb > 16 ? 0.12 : 0.24
    // Below water a ledge at the surface hides the seam.
    if (p.level < 0 && foot < -1)
      out.push([wide(0.3 + rough(1, 0.5)), 0.5, '#4c5a4a', KIND.rock])
    const base = out[out.length - 1][1]
    for (let k = 1; k <= steps; k++) {
      const u = k / steps
      const jut = k % 2 ? 1.1 : 0.2
      out.push([
        wide(0.4 + u * (bank - base) * lean + jut + rough(k, 1.1)),
        base +
          (bank - base) * u * (k === steps ? 1 : 0.92 + rough(k + 7, 0.12)),
        tone(k),
        KIND.rock,
      ])
    }
    const rim = out[out.length - 1][0]
    out.push([wide(rim + 1.6), bank + 0.35 + rough(9, 0.5), grass, KIND.leaf])
    out.push([
      wide(rim + 5),
      Math.max(at(rim + 5) + 0.3, bank * 0.9),
      grass,
      KIND.leaf,
    ])
    out.push([wide(rim + 16), at(rim + 16) - 0.7, grass, KIND.leaf])
    return out
  }
  if (climb < -1.4)
    return [
      [0, foot - 0.05, grass, KIND.leaf],
      [wide(1), foot - 0.25, grass, KIND.leaf],
      [
        wide(1.6 - climb * 0.75),
        bank + 0.1,
        pick(['#8b7a5a', '#7f7356'], n),
        KIND.rock,
      ],
      [wide(9 - climb * 0.75), at(9 - climb * 0.75) + 0.15, grass, KIND.leaf],
      [wide(17 - climb), at(17 - climb) - 0.7, grass, KIND.leaf],
    ]
  return [
    [0, foot - 0.02, grass, KIND.leaf],
    [wide(2), foot - 0.12, grass, KIND.leaf],
    [wide(6), at(6) + 0.12, grass, KIND.leaf],
    [wide(13), at(13) - 0.7, grass, KIND.leaf],
  ]
}

/** Metres of free ground on the inside of a bend, before its centre. */
function roomFor(track: GpTrack, i: number, side: number) {
  const n = track.samples.length
  const a = track.samples[(i - 4 + n) % n]
  const b = track.samples[(i + 4) % n]
  let turn = b.yaw - a.yaw
  if (turn > Math.PI) turn -= Math.PI * 2
  if (turn < -Math.PI) turn += Math.PI * 2
  if (turn * side <= 0.02) return Infinity
  return Math.max(
    0.6,
    (16 / Math.abs(turn) - reach(track.samples[i], side)) * 0.92,
  )
}

function verges(track: GpTrack, land: Land, plot: Plot) {
  const n = track.samples.length
  const trestle = spanOf(track, 'trestle')
  const skip = (s: number) => s >= trestle.s0 + 4 && s < 506
  for (const side of [-1, 1])
    for (const [level, step] of [
      [0, 2],
      [1, 4],
    ] as const) {
      const rungs: (Rung[] | null)[] = []
      for (let i = 0; i < n; i += step) {
        const p = track.samples[i]
        rungs.push(
          skip(p.s) ? null : beside(p, side, land, roomFor(track, i, side)),
        )
      }
      for (let k = 0; k < rungs.length; k++) {
        const i = k * step
        const p = track.samples[i]
        const q = track.samples[(i + step) % n]
        const a = rungs[k]
        const b = rungs[(k + 1) % rungs.length]
        if (!a || !b) continue
        const bag = plot.at(p.s)[level]
        const last = Math.max(a.length, b.length) - 1
        // Two profiles of different length share their ends.
        const rung = (list: Rung[], j: number) =>
          list[Math.round((j * (list.length - 1)) / last)]
        const spot = (s: GpSample, r: Rung, o: V3) => {
          const lat = side * (reach(s, side) + r[0])
          o.x = s.x - s.nx * lat
          o.y = r[1]
          o.z = s.z - s.nz * lat
          return o
        }
        const sunk = p.level < 0
        for (let j = 0; j < last; j++) {
          const r = rung(a, j + 1)
          spot(p, rung(a, j), A)
          spot(p, r, B)
          spot(q, rung(b, j), C)
          spot(q, rung(b, j + 1), D)
          bag.kind = r[3]
          bag.wet = sunk && j < 2 ? 1 : 0
          const c = ink(r[2])
          const steep = r[3] === KIND.rock ? 0.86 + hash2(i, j) * 0.24 : 1
          const lit = (o: V3) => steep * land.shadeAt(o.x, o.z)
          const va = bag.vert(A.x, A.y, A.z, c, lit(A) * (j ? 1 : 0.8))
          const vb = bag.vert(B.x, B.y, B.z, c, lit(B))
          const vc = bag.vert(C.x, C.y, C.z, c, lit(C) * (j ? 1 : 0.8))
          const vd = bag.vert(D.x, D.y, D.z, c, lit(D))
          if (side < 0) bag.quad(vb, va, vd, vc)
          else bag.quad(va, vb, vc, vd)
        }
        bag.kind = KIND.plain
        bag.wet = 0
      }
    }
}

/** A straight run of rail, board or beam between two stations. */
function beam(
  bag: Bag,
  p: GpSample,
  q: GpSample,
  latP: number,
  latQ: number,
  y0: number,
  y1: number,
  thick: number,
  color: string,
  /** From afar only the two upright faces show. */
  distant = false,
) {
  const c = ink(color)
  const h = thick / 2
  const v: number[] = []
  for (const [s, lat] of [
    [p, latP],
    [q, latQ],
  ] as const)
    for (const [o, y] of [
      [-h, y0],
      [h, y0],
      [h, y1],
      [-h, y1],
    ] as const) {
      put(s, lat + o, y, A)
      v.push(bag.vert(A.x, A.y, A.z, c, y === y0 && y1 - y0 > 0.5 ? 0.85 : 1))
    }
  for (let k = distant ? 1 : 0; k < 4; k += distant ? 2 : 1) {
    const m = (k + 1) % 4
    bag.idx.push(v[k], v[k + 4], v[m + 4], v[k], v[m + 4], v[m])
  }
}

/** Fences, boards and arrows along every edge that is not a rock face. */
function rails(track: GpTrack, plot: Plot) {
  const n = track.samples.length
  const lip = track.glide[0].s
  const water = track.water[0]
  const trestle = spanOf(track, 'trestle')
  const home = spanOf(track, 'home')
  for (let i = 0; i < n; i += 2) {
    const p = track.samples[i]
    const q = track.samples[(i + 2) % n]
    if (p.s >= lip - 2 && p.s < water.s1 + 6) continue
    const [near, far] = plot.at(p.s)
    const onTrestle = p.s >= trestle.s0 && p.s < trestle.s1
    for (const side of [-1, 1]) {
      const foot = p.y - p.ny * side * reach(p, side)
      const climb = bankAt(p, side) - foot
      if (climb > 1.4 && !onTrestle) continue
      const lp = side * (reach(p, side) + 0.25)
      const lq = side * (reach(q, side) + 0.25)
      const bend = Math.abs(p.bank) > 0.06 && p.bank * side > 0
      if (onTrestle) {
        near.kind = KIND.wood
        beam(near, p, q, lp, lq, 0.95, 1.12, 0.16, '#d9a05f')
        beam(near, p, q, lp, lq, 0.45, 0.58, 0.1, '#a8703f')
        put(p, lp, 0, A)
        near.box('#8f5a33', A.x, A.y + 0.55, A.z, 0.2, 1.15, 0.2)
        far.kind = KIND.wood
        beam(far, p, q, lp, lq, 0.5, 1.12, 0.12, '#c08a50', true)
      } else if (bend) {
        // Boards with arrows on the outside of a corner.
        const tone = (i >> 1) % 2 ? RED : CREAM
        for (const bag of [near, far])
          beam(bag, p, q, lp, lq, 0.1, 1.05, 0.22, tone, bag === far)
        beam(near, p, q, lp, lq, 1.05, 1.18, 0.3, '#2a3350')
      } else if (p.s < 102 || p.s >= home.s0) {
        const tone = pick(
          ['#1f8bd6', '#ffc531', '#e5382f', '#2fae5e', '#fff3dc'],
          i * 1.37,
        )
        beam(near, p, q, lp, lq, 0.12, 0.8, 0.18, tone)
        beam(near, p, q, lp, lq, 0.8, 0.9, 0.28, '#fff8e8')
        beam(far, p, q, lp, lq, 0.12, 0.9, 0.18, tone, true)
      } else {
        near.kind = KIND.wood
        beam(near, p, q, lp, lq, 0.62, 0.82, 0.12, '#caa06a')
        beam(near, p, q, lp, lq, 0.24, 0.42, 0.1, '#b48a58')
        put(p, lp + side * 0.12, 0, A)
        near.box('#7d5233', A.x, A.y + 0.35, A.z, 0.22, 1.1, 0.22)
        far.kind = KIND.wood
        beam(far, p, q, lp, lq, 0.3, 0.82, 0.1, '#b98f5c', true)
      }
      near.kind = far.kind = KIND.plain
    }
  }
}

/** Timber bents under the trestle, down to the ravine floor. */
function trestleLegs(track: GpTrack, land: Land, plot: Plot) {
  const span = spanOf(track, 'trestle')
  for (let s = span.s0 + 2; s < span.s1 - 6; s += 6) {
    const p = track.samples[Math.round(s / 2)]
    const [near, far] = plot.at(s)
    const lats = [-6, -2.1, 2.1, 6]
    const floor = (lat: number, spread: number) => {
      put(p, lat * spread, 0, A)
      return land.height(A.x, A.z) - 0.6
    }
    for (const bag of [near, far]) {
      bag.kind = KIND.wood
      for (const lat of bag === near ? lats : [-6, 6]) {
        const y = floor(lat, 1.35)
        put(p, lat, -0.3, B)
        put(p, lat * 1.35, 0, C)
        if (y > B.y - 0.6) continue
        bag.tube('#8a5a36', C.x, y, C.z, 0.36, B.x, B.y, B.z, 0.28, 4, false)
      }
    }
    // Cross braces, one storey for every 4 m of height.
    const low = Math.min(floor(-6, 1.35), floor(6, 1.35))
    const deep = p.y - 0.5 - low
    const storeys = Math.max(1, Math.round(deep / 4))
    if (deep > 1.6)
      for (let k = 0; k < storeys; k++) {
        const y0 = low + (deep * k) / storeys
        const y1 = low + (deep * (k + 1)) / storeys
        const w0 = 6 * (1.35 - (0.35 * k) / storeys)
        const w1 = 6 * (1.35 - (0.35 * (k + 1)) / storeys)
        put(p, -w0, 0, A)
        put(p, w1, 0, B)
        near.tube('#a9713f', A.x, y0, A.z, 0.13, B.x, y1, B.z, 0.13, 3, false)
        put(p, w0, 0, A)
        put(p, -w1, 0, B)
        near.tube('#a9713f', A.x, y0, A.z, 0.13, B.x, y1, B.z, 0.13, 3, false)
        put(p, -w1, 0, A)
        put(p, w1, 0, B)
        near.tube('#95613a', A.x, y1, A.z, 0.16, B.x, y1, B.z, 0.16, 3, false)
      }
    near.kind = far.kind = KIND.plain
  }
  // A deep edge beam hides the underside.
  for (let i = span.s0 / 2; i < span.s1 / 2; i += 2) {
    const p = track.samples[i]
    const q = track.samples[i + 2]
    for (const side of [-1, 1])
      plot.both(p.s, (bag) => {
        bag.kind = KIND.wood
        const lp = side * reach(p, side)
        const lq = side * reach(q, side)
        beam(bag, p, q, lp, lq, -0.62, -0.02, 0.3, '#7d4f2e')
        bag.kind = KIND.plain
      })
  }
}

function sampleAt(track: GpTrack, s: number): GpSample {
  const n = track.samples.length
  const i = Math.floor(s / 2) % n
  const a = track.samples[i]
  const b = track.samples[(i + 1) % n]
  const u = s / 2 - Math.floor(s / 2)
  const out = { ...a }
  for (const k of ['x', 'y', 'z', 'nx', 'ny', 'nz', 'leftW', 'rightW'] as const)
    out[k] = a[k] + (b[k] - a[k]) * u
  out.s = s
  return out
}

/** Raised lanes: overpass, boardwalk and landing stage. */
function decks(track: GpTrack, land: Land, plot: Plot, surface: RoadSurface) {
  for (const d of track.decks) {
    const mid = (d.s0 + d.s1) / 2
    const dock = track.water.some((w) => mid > w.s0 && mid < w.s1)
    const tones = dock
      ? ['#d8a765', '#c99554', '#e0b273']
      : ['#c98d52', '#b97c44', '#d49a5e']
    const step = 2
    const top = new Bag()
    for (let s = d.s0; s < d.s1; s += step) {
      const p = sampleAt(track, s)
      const q = sampleAt(track, Math.min(d.s1, s + step))
      const h0 = keyed(d.rise, p.s)
      const h1 = keyed(d.rise, q.s)
      const k = Math.round(s / step)
      const a = { ...p, y: p.y + h0 }
      const b = { ...q, y: q.y + h1 }
      const [near, far] = plot.at(s)
      const start = near.pos.length
      const from = near.idx.length
      for (const bag of [near, far]) {
        bag.kind = KIND.wood
        cell(
          bag,
          a,
          b,
          d.lat0,
          d.lat1,
          d.lat0,
          d.lat1,
          0.01,
          0.01,
          tones[k % 3],
          land,
        )
      }
      top.pos = near.pos.slice(start)
      top.idx = near.idx.slice(from).map((v) => v - start / 3)
      surface.add(top)
      for (const [lat, side] of [
        [d.lat0, -1],
        [d.lat1, 1],
      ] as const) {
        if (Math.max(h0, h1) < 0.3) continue
        plot.both(s, (bag) => {
          bag.kind = KIND.wood
          beam(bag, a, b, lat, lat, -0.42, 0.02, 0.24, '#8f5a33')
        })
        if (d.rail) {
          near.kind = KIND.plain
          beam(near, a, b, lat, lat, 0.7, 0.85, 0.14, CREAM)
          beam(near, a, b, lat, lat, 0.3, 0.42, 0.1, RED)
          if (k % 2 === 0) {
            put(a, lat, 0, A)
            near.box('#2a3350', A.x, A.y + 0.4, A.z, 0.16, 0.9, 0.16)
          }
          beam(far, a, b, lat, lat, 0.3, 0.85, 0.12, CREAM, true)
        } else
          beam(
            near,
            a,
            b,
            lat - side * 0.12,
            lat - side * 0.12,
            0.02,
            0.14,
            0.24,
            dock ? '#ffd24a' : '#e9c88e',
          )
        near.kind = far.kind = KIND.plain
      }
      if (k % 3 === 0 && h0 > 0.7) legs(track, d, p, h0, land, near, far)
    }
    deckEnd(track, d, plot, land)
  }
}

function legs(
  track: GpTrack,
  d: GpDeck,
  p: GpSample,
  h: number,
  land: Land,
  near: Bag,
  far: Bag,
) {
  // Nothing may stand on the railway.
  const train = track.hazards.find((z) => z.kind === 'train')
  if (train && Math.abs(p.s - train.s) < 3.4) return
  for (const lat of [d.lat0 + 0.3, d.lat1 - 0.3]) {
    put(p, lat, 0, A)
    const out = lat > reach(p, 1) || lat < -reach(p, -1)
    const foot = out ? land.height(A.x, A.z) - 0.5 : A.y - 0.3
    for (const bag of [near, far]) {
      bag.kind = KIND.wood
      bag.wet = foot < -2 ? 1 : 0
      bag.tube(
        '#7d5233',
        A.x,
        foot,
        A.z,
        0.24,
        A.x,
        A.y + h - 0.3,
        A.z,
        0.2,
        4,
        false,
      )
      bag.wet = 0
      bag.kind = KIND.plain
    }
  }
}

/** Closes the drop at a deck's far end. */
function deckEnd(track: GpTrack, d: GpDeck, plot: Plot, land: Land) {
  const h = keyed(d.rise, d.s1)
  if (h < 0.4) return
  const p = sampleAt(track, d.s1)
  plot.both(d.s1 - 1, (bag) => {
    bag.kind = KIND.wood
    put(p, d.lat0, h, A)
    put(p, d.lat1, h, B)
    put(p, d.lat0, -0.2, C)
    put(p, d.lat1, -0.2, D)
    const c = ink('#8f5a33')
    const v = [A, B, C, D].map((o) =>
      bag.vert(o.x, o.y, o.z, c, land.shadeAt(o.x, o.z)),
    )
    bag.quad(v[0], v[1], v[2], v[3])
    bag.kind = KIND.plain
  })
}

/** Solid islands. Their sides match what a kart can hit. */
function blocks(track: GpTrack, plot: Plot, land: Land) {
  for (const b of track.blocks) {
    if (b.look === 'cedar') cedars(track, b, plot, land)
    else boulder(track, b, plot)
  }
}

function cedars(track: GpTrack, b: GpBlock, plot: Plot, land: Land) {
  const w = (b.lat1 - b.lat0) / 2
  for (let s = b.s0; s < b.s1; s += 2) {
    const p = sampleAt(track, s)
    const q = sampleAt(track, s + 2)
    // The island narrows to a rounded nose at either end.
    const taper = (at: number) =>
      w * Math.sqrt(ease(0, 7, at - b.s0) * ease(0, 7, b.s1 - at) + 0.02)
    const wp = taper(s)
    const wq = taper(s + 2)
    const stripe = Math.min(s - b.s0, b.s1 - s) < 7
    for (const bag of plot.at(s)) {
      const edge = stripe ? ((s / 2) % 2 ? RED : CREAM) : '#8b7f86'
      bag.kind = stripe ? KIND.plain : KIND.rock
      cell(bag, p, q, -wp, -wp + 0.3, -wq, -wq + 0.3, 0, 0.5, edge, land)
      cell(bag, p, q, wp - 0.3, wp, wq - 0.3, wq, 0.5, 0, edge, land)
      bag.kind = KIND.leaf
      cell(
        bag,
        p,
        q,
        -wp + 0.3,
        0,
        -wq + 0.3,
        0,
        0.5,
        0.95,
        pick(FOREST, s),
        land,
        0.8,
      )
      cell(
        bag,
        p,
        q,
        0,
        wp - 0.3,
        0,
        wq - 0.3,
        0.95,
        0.5,
        pick(FOREST, s + 1),
        land,
        0.8,
      )
      bag.kind = KIND.plain
    }
  }
}

function boulder(track: GpTrack, b: GpBlock, plot: Plot) {
  const mid = (b.lat0 + b.lat1) / 2
  const half = (b.lat1 - b.lat0) / 2
  const long = (b.s1 - b.s0) / 2
  const p = sampleAt(track, (b.s0 + b.s1) / 2)
  put(p, mid, 0, A)
  const base = A.y - 0.6
  const top = b.top ?? base + 20
  const rings = Math.max(2, Math.round((top - base) / 4.5))
  const sides = 9
  const cos = Math.cos(p.yaw)
  const sin = Math.sin(p.yaw)
  plot.both(p.s, (bag) => {
    bag.kind = KIND.rock
    const grid: V3[][] = []
    for (let r = 0; r <= rings; r++) {
      const u = r / rings
      const y = base + (top - base) * u
      const slim = 1.05 - 0.3 * u * u
      grid.push(
        Array.from({ length: sides }, (_, k) => {
          const a = (k / sides) * Math.PI * 2
          const j = 0.88 + 0.2 * hash(b.s0 + k * 3.1 + r * 7.7)
          // A squared circle: closer to the box that karts collide with.
          const sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
          const m = (1 + (sq - 1) * 0.6) * slim * j
          const lat = Math.cos(a) * half * m
          const along = Math.sin(a) * long * m
          return {
            x: A.x + cos * lat + sin * along,
            y,
            z: A.z + sin * lat - cos * along,
          }
        }),
      )
    }
    for (let r = 0; r < rings; r++)
      for (let k = 0; k < sides; k++) {
        const m = (k + 1) % sides
        const q = [grid[r][k], grid[r][m], grid[r + 1][k], grid[r + 1][m]]
        const c = blendInk(
          pick(CANYON, b.s0 + r * 3 + k),
          '#5d6b52',
          q[2].y < 1.5 ? 0.6 : 0,
        )
        bag.wet = q[0].y < 0 ? 1 : 0
        const v = q.map((o) =>
          bag.vert(o.x, o.y, o.z, c, 0.9 + 0.2 * hash(k + r)),
        )
        bag.quad(v[0], v[1], v[2], v[3])
      }
    bag.wet = top < 0 ? 1 : 0
    bag.kind = KIND.leaf
    const cap = ink(top < 0 ? '#5f8a5a' : '#5aa843')
    const ring = grid[rings]
    const hub = bag.vert(A.x, top + 0.5, A.z, cap, 1.05)
    const rim = ring.map((o) => bag.vert(o.x, o.y, o.z, cap, 0.92))
    for (let k = 0; k < sides; k++) bag.tri(hub, rim[k], rim[(k + 1) % sides])
    bag.wet = 0
    bag.kind = KIND.plain
  })
}

const GRID = 11

/** Rolling ground, sorted into the stretch of road that it lies nearest to. */
function terrain(track: GpTrack, land: Land, plot: Plot) {
  const pad = 150
  const x0 = land.x0 - pad
  const z0 = land.z0 - pad
  const nx = Math.ceil((land.x1 + pad - x0) / GRID)
  const nz = Math.ceil((land.z1 + pad - z0) / GRID)
  type Node = {
    x: number
    y: number
    z: number
    d: number
    s: number
    cut: boolean
    steep: number
  }
  const nodes: Node[] = []
  const trestle = spanOf(track, 'trestle')
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const wob = i > 0 && j > 0 && i < nx && j < nz ? 3.4 : 0
      const x = x0 + i * GRID + (hash2(i, j) - 0.5) * wob
      const z = z0 + j * GRID + (hash2(j + 50, i) - 0.5) * wob
      const hit = land.nearest(x, z)
      const p = hit.p
      const y = land.height(x, z)
      const under = p.s >= trestle.s0 && p.s < trestle.s1
      const foot = p.y - p.ny * hit.side * reach(p, hit.side)
      const step = Math.abs(bankAt(p, hit.side) - foot)
      const sink = under ? 0 : 2.4 * (1 - ease(1, 11, hit.d))
      // Nothing may poke up through the road.
      const lid = hit.d < 2.5 ? foot - (under ? 1.3 : 2) : Infinity
      nodes.push({
        x,
        y: Math.min(y - sink, lid),
        z,
        d: hit.d,
        s: p.s,
        cut: !under && step > 1.4 && hit.d < 2.5,
        steep: 0,
      })
    }
  const tri = (a: Node, b: Node, c: Node) => {
    if (a.cut || b.cut || c.cut) return
    // Hidden entirely below the road.
    if (Math.max(a.d, b.d, c.d) < -1) return
    const far = Math.min(a.d, b.d, c.d)
    const ux = b.x - a.x
    const uy = b.y - a.y
    const uz = b.z - a.z
    const vx = c.x - a.x
    const vy = c.y - a.y
    const vz = c.z - a.z
    const ny = uz * vx - ux * vz
    const flat =
      ny / (Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx) || 1)
    const seed = a.x * 0.37 + b.z * 0.71
    const inside =
      a.x > land.x0 && a.x < land.x1 && a.z > land.z0 && a.z < land.z1
    const color =
      flat < 0.72
        ? pick(ROCK, seed)
        : pick(inside && far > 14 ? GRASS : FOREST, seed)
    const s = a.d < b.d ? (a.d < c.d ? a.s : c.s) : b.d < c.d ? b.s : c.s
    plot.both(s, (bag) => {
      bag.kind = flat < 0.72 ? KIND.rock : KIND.leaf
      const c0 = ink(color)
      bag.tri(
        ...([a, b, c].map((o) =>
          bag.vert(o.x, o.y, o.z, c0, 0.5 + 0.5 * land.shadeAt(o.x, o.z)),
        ) as [number, number, number]),
      )
      bag.kind = KIND.plain
    })
  }
  const row = nx + 1
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = nodes[j * row + i]
      const b = nodes[j * row + i + 1]
      const c = nodes[(j + 1) * row + i]
      const d = nodes[(j + 1) * row + i + 1]
      if ((i + j) % 2) {
        tri(a, c, b)
        tri(b, c, d)
      } else {
        tri(a, c, d)
        tri(a, d, b)
      }
    }
}

export function buildCourse(track: GpTrack, land: Land, plot: Plot) {
  const surface = new RoadSurface()
  terrain(track, land, plot)
  road(track, land, plot, surface)
  startLine(track, plot, land)
  verges(track, land, plot)
  rails(track, plot)
  trestleLegs(track, land, plot)
  decks(track, land, plot, surface)
  blocks(track, plot, land)
  return surface
}
