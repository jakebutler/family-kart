import * as T from 'three'
import { keyed } from '../../gp/track'
import { isTrough } from '../../gp/rides/trough'
import type { GpBlock, GpDeck, GpSample, GpTrack } from '../../gp/types'
import { barrier } from './barriers'
import { type Land, put, reach, rocky } from './land'
import { lit } from './light'
import { buildCables } from './cables'
import { buildMags } from './mag'
import {
  Bag,
  blendInk,
  dimmed,
  ease,
  hash,
  hash2,
  ink,
  JOINED,
  KIND,
  ROLLING,
} from './mesh'
import type { Stage } from './stage'
import { RoadSurface } from './surface'
import type { Steps } from './steps'
import type { Look, Rail, Rung, Span, Theme } from './theme'
import { laneCode, wayMap } from './way'
import type { Plot } from './world'

const RED = '#e5382f'
const CREAM = '#fff3dc'

export { put }

type V3 = { x: number; y: number; z: number }

const A = { x: 0, y: 0, z: 0 }
const B = { x: 0, y: 0, z: 0 }
const C = { x: 0, y: 0, z: 0 }
const D = { x: 0, y: 0, z: 0 }

/** One of a list of colours, always the same for one number. */
export const pick = (list: readonly string[], n: number) =>
  list[Math.floor(hash(n) * list.length) % list.length]

/** Two metres of road, as separate flat cells so that every colour is crisp. */
export function cell(
  bag: Bag,
  a: GpSample,
  b: GpSample,
  a0: number,
  a1: number,
  b0: number,
  b1: number,
  h0: number,
  h1: number,
  color: string | T.Color,
  land: Land,
  tint = 1,
  /** The colour at the far end, if it differs. */
  end = color,
  /** Lies on the road, and is not the road itself. */
  laid = true,
) {
  put(a, a0, h0, A)
  put(a, a1, h1, B)
  put(b, b0, h0, C)
  put(b, b1, h1, D)
  const own = bag.crease
  if (!ROLLING.includes(bag.kind)) bag.crease ??= JOINED
  const c = ink(color)
  const e = ink(end)
  const s0 = laneCode(a.s, laid)
  const s1 = laneCode(b.s < a.s ? a.s + 2 : b.s, laid)
  const corner = (o: V3, hue: T.Color, lat: number, s: number) =>
    bag.pave(
      bag.vert(o.x, o.y, o.z, hue, tint * land.shadeAt(o.x, o.z)),
      lat,
      s,
    )
  bag.quad(
    corner(A, c, a0, s0),
    corner(B, c, a1, s0),
    corner(C, e, b0, s1),
    corner(D, e, b1, s1),
  )
  bag.crease = own
}

const LANES = [-1, -0.62, -0.3, 0.3, 0.62, 1]
/** A kerb from the road outward: metres from its edge, height and light. */
const KERB = [
  [0.56, 0.008, 0.72],
  [0.5, 0.045, 0.95],
  [0.38, 0.078, 1],
  [0.12, 0.092, 1],
  [0, 0.07, 0.9],
] as const
/** Into how many strips each lane is cut where the road curves up. */
const CURVE = [4, 3, 2, 3, 4]
/** The same from afar, from the middle to the edge. */
const WHOLE = [[0, 1]]
const HOLLOW = [
  [0, 0.5],
  [0.5, 0.8],
  [0.8, 1],
]

/** Paint that is meant to have an edge, against tones of one surface. */
const NATURAL: readonly number[] = [
  KIND.road,
  KIND.wet,
  KIND.rock,
  KIND.sand,
  KIND.wood,
  KIND.snow,
]
const rgb = new Map<string, number>()
function apart(a: string, b: string) {
  const [p, q] = [a, b].map((c) => {
    let hit = rgb.get(c)
    if (hit === undefined) rgb.set(c, (hit = ink(c).getHex()))
    return hit
  })
  return Math.max(
    Math.abs((p >> 16) - (q >> 16)),
    Math.abs(((p >> 8) & 255) - ((q >> 8) & 255)),
    Math.abs((p & 255) - (q & 255)),
  )
}

/**
 * The mean of those in `some` that are a tone of `c`. Themes vary the tone of
 * a road from cell to cell, which would leave hard edges: the surface shader
 * wears it instead. Stripes, checks and arrows keep their own colour.
 */
export function evenTone(
  c: string,
  some: readonly string[],
  kind: number,
  flow = false,
) {
  const [same, other] = flow
    ? [120, 255]
    : NATURAL.includes(kind)
      ? [30, 52]
      : [15, 21]
  const out = new T.Color(0, 0, 0)
  let sum = 0
  for (const t of some) {
    const w = 1 - ease(same, other, apart(c, t))
    if (!w) continue
    const { r, g, b } = ink(t)
    out.r += r * w
    out.g += g * w
    out.b += b * w
    sum += w
  }
  return sum ? out.multiplyScalar(1 / sum) : out.copy(ink(c))
}

/** Paint of the road and of its shoulders at every sample. */
function paints(track: GpTrack, looks: readonly Look[]) {
  const n = track.samples.length
  const cells = track.samples.map((p, i) =>
    LANES.slice(1).map((u, k) => looks[i].paint(p, (LANES[k] + u) / 2, k)),
  )
  const edges = [-1, 1].map((side) =>
    track.samples.map((p, i) => [looks[i].shoulder(p, side)]),
  )
  /** Tones around the line between sample `i - 1` and sample `i`. */
  const around = (i: number, of: string[][], kind: (l: Look) => number) => {
    const out: string[] = []
    const mine = kind(looks[i % n])
    for (let k = i - 3; k < i + 3; k++) {
      const j = (k + n) % n
      if (kind(looks[j]) === mine) out.push(...of[j])
    }
    return out
  }
  const base = (l: Look) => l.kind
  const rim = (l: Look) => l.shoulderKind ?? KIND.leaf
  const blend = (
    i: number,
    c: string,
    of: string[][],
    kind: (l: Look) => number,
  ) =>
    [i, i + 1].map((j) => {
      const some = around(j, of, kind)
      return evenTone(c, some, kind(looks[i]), looks[i].flow)
    }) as [T.Color, T.Color]
  return {
    /** Colours of one cell at its near and far end. */
    cell: (i: number, k: number) => blend(i, cells[i][k], cells, base),
    edge: (i: number, side: number) => {
      const of = edges[side < 0 ? 0 : 1]
      return blend(i, of[i][0], of, rim)
    },
  }
}

/** The outer sides of a flume, down to the ground it stands on. */
function skirts(bag: Bag, a: GpSample, b: GpSample, l: Look) {
  for (const side of [-1, 1]) {
    const c = ink(l.shoulder(a, side))
    const v = [a, b].flatMap((p) => {
      const lat = side * (reach(p, side) + 0.12)
      put(p, lat, 0.04, A)
      const low = Math.min(A.y - 0.3, p.y - p.ny * lat - 0.5)
      return [
        bag.vert(A.x, A.y, A.z, c, 0.92),
        bag.vert(A.x, low, A.z, c, 0.62),
      ]
    })
    if (side < 0) bag.quad(v[1], v[0], v[3], v[2])
    else bag.quad(v[0], v[1], v[2], v[3])
  }
}

function* road(
  { track, land, plot }: Stage,
  theme: Theme,
  surface: RoadSurface,
): Steps<void> {
  const look = theme.look(track)
  const n = track.samples.length
  const looks = track.samples.map(look)
  lit.uWay.value?.dispose()
  lit.uWay.value = wayMap(track, looks)
  yield 'way'
  const paint = paints(track, looks)
  yield 'paint'
  for (let i = 0; i < n; i++) {
    if (i % 64 === 63) yield 'road'
    const a = track.samples[i]
    const b = track.samples[(i + 1) % n]
    if ((a.mag && b.mag) || spanAt(theme, a.s)?.open) continue
    const [near, far] = plot.at(a.s)
    const l = looks[i]
    const wet = track.water.some((w) => a.s >= w.s0 - 2 && a.s < w.s1) ? 1 : 0
    const from = near.idx.length
    near.kind = l.kind
    near.wet = wet
    near.glow = far.glow = l.glow ?? 0
    const w = (p: GpSample, u: number) => u * (u < 0 ? p.leftW : p.rightW)
    const hollow = isTrough(a) || isTrough(b)
    for (let k = 0; k + 1 < LANES.length; k++) {
      const u0 = LANES[k]
      const u1 = LANES[k + 1]
      const [c0, c1] = paint.cell(i, k)
      const cuts = hollow ? CURVE[k] : 1
      for (let j = 0; j < cuts; j++) {
        const from = u0 + ((u1 - u0) * j) / cuts
        const to = u0 + ((u1 - u0) * (j + 1)) / cuts
        cell(
          near,
          a,
          b,
          w(a, from),
          w(a, to),
          w(b, from),
          w(b, to),
          0,
          0,
          c0,
          land,
          1,
          c1,
          false,
        )
      }
    }
    if (hollow) skirts(near, a, b, l)
    const kerbs = [l.kerb(a, -1), l.kerb(a, 1)]
    for (const side of [-1, 1]) {
      const kerb = kerbs[side < 0 ? 0 : 1]
      const ea = side < 0 ? -a.leftW : a.rightW
      const eb = side < 0 ? -b.leftW : b.rightW
      const oa = side * reach(a, side)
      const ob = side * reach(b, side)
      near.kind = kerb ? KIND.concrete : l.kind
      if (kerb) {
        for (let j = 0; j + 1 < KERB.length; j++) {
          const [d0, h0, shade] = KERB[j]
          const [d1, h1] = KERB[j + 1]
          const at = (e: number, d: number) => e - side * d
          if (side < 0)
            cell(
              near,
              a,
              b,
              at(ea, d1),
              at(ea, d0),
              at(eb, d1),
              at(eb, d0),
              h1,
              h0,
              kerb,
              land,
              shade,
            )
          else
            cell(
              near,
              a,
              b,
              at(ea, d0),
              at(ea, d1),
              at(eb, d0),
              at(eb, d1),
              h0,
              h1,
              kerb,
              land,
              shade,
            )
        }
      }
      near.kind =
        l.shoulderKind ??
        // Planks run out to the edge.
        (l.kind === KIND.wood ? l.kind : wet ? KIND.rock : KIND.leaf)
      const [t0, t1] = paint.edge(i, side)
      const lift = kerb ? 0.07 : 0
      if (side < 0)
        cell(near, a, b, oa, ea, ob, eb, 0, lift, t0, land, 1, t1, false)
      else cell(near, a, b, ea, oa, eb, ob, lift, 0, t0, land, 1, t1, false)
    }
    surface.add(near.pos.all, near.idx.all.subarray(from))
    if (l.line) {
      near.kind = KIND.plain
      if (i % 4 < 2)
        cell(near, a, b, -0.13, 0.13, -0.13, 0.13, 0.02, 0.02, l.line, land)
    }
    near.kind = KIND.plain
    near.wet = 0

    near.glow = 0
    if (i % 2) {
      far.glow = 0
      continue
    }
    const c = track.samples[(i + 2) % n]
    far.wet = wet
    far.kind = l.kind
    for (const side of [-1, 1]) {
      const ea = side < 0 ? -a.leftW : a.rightW
      const ec = side < 0 ? -c.leftW : c.rightW
      const lane = side < 0 ? 1 : 3
      const [c0] = paint.cell(i, lane)
      const [, c1] = paint.cell((i + 1) % n, lane)
      for (const [u0, u1] of hollow ? HOLLOW : WHOLE)
        if (side < 0)
          cell(
            far,
            a,
            c,
            ea * u1,
            ea * u0,
            ec * u1,
            ec * u0,
            0,
            0,
            c0,
            land,
            1,
            c1,
            false,
          )
        else
          cell(
            far,
            a,
            c,
            ea * u0,
            ea * u1,
            ec * u0,
            ec * u1,
            0,
            0,
            c0,
            land,
            1,
            c1,
            false,
          )
      const oa = side * reach(a, side)
      const oc = side * reach(c, side)
      const edge = kerbs[0] ?? l.shoulder(a, side)
      if (side < 0) cell(far, a, c, oa, ea, oc, ec, 0, 0.05, edge, land)
      else cell(far, a, c, ea, oa, ec, oc, 0.05, 0, edge, land)
    }
    far.kind = KIND.plain
    far.wet = 0
    far.glow = 0
  }
}

function startLine({ track, plot, land }: Stage) {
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

/** What stands beside the road at one station, from its edge outward. */
function beside(
  p: GpSample,
  side: number,
  land: Land,
  theme: Theme,
  room: number,
): Rung[] | null {
  const lat = side * reach(p, side)
  const foot = p.y - p.ny * lat
  const own = theme.verge?.(p, side, foot, land)
  if (own !== undefined)
    return own && own.map(([o, ...rest]) => [Math.min(o, room), ...rest])
  const bank = land.bank(p, side)
  const climb = bank - foot
  const at = (out: number) => {
    const x = p.x - p.nx * (lat + side * out)
    const z = p.z - p.nz * (lat + side * out)
    return land.height(x, z)
  }
  const wide = (out: number) => Math.min(out, room)
  const n = p.i * 4 + (side < 0 ? 0 : 2)
  const rough = (k: number, m: number) => hash(n * 3.7 + k * 11) * m
  const grass = pick(rocky(p, side) ? theme.tones.woods : theme.tones.grass, n)
  if (climb > 1.4) {
    const canyon = p.level < 0 || climb > 16
    const tones = canyon ? theme.tones.cliff : theme.tones.rock
    const tone = (k: number) => pick(tones, n * 1.7 + k * 5.3)
    const out: Rung[] = [[0, foot - 0.2, tone(0), KIND.rock]]
    const steps = climb > 16 ? 5 : climb > 7 ? 3 : 2
    const lean = climb > 16 ? 0.12 : 0.24
    // Below water a ledge at the surface hides the seam.
    if (p.level < 0 && foot < -1)
      out.push([wide(0.3 + rough(1, 0.5)), 0.5, '#a99c7e', KIND.rock])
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

export const spanAt = (theme: Theme, s: number): Span | undefined =>
  theme.spans?.find((b) => s >= b.s0 && s < b.s1)

/** Is a sample within a mag road? At its two ends the usual road goes on. */
const inMag = ({ samples }: GpTrack, i: number) =>
  !!samples[i].mag &&
  !!samples[(i + 1) % samples.length].mag &&
  !!samples[(i + samples.length - 1) % samples.length].mag

function* verges({ track, land, plot }: Stage, theme: Theme): Steps<void> {
  const n = track.samples.length
  const skip = (s: number) =>
    theme.spans?.some((b) => s >= (b.v0 ?? b.s0) && s < (b.v1 ?? b.s1))
  for (const side of [-1, 1])
    for (const [level, step] of [
      [0, 2],
      [1, 4],
    ] as const) {
      const rungs: (Rung[] | null)[] = []
      for (let i = 0; i < n; i += step) {
        const p = track.samples[i]
        rungs.push(
          inMag(track, i) || skip(p.s)
            ? null
            : beside(p, side, land, theme, roomFor(track, i, side)),
        )
      }
      for (let k = 0; k < rungs.length; k++) {
        if (k % 100 === 0) yield 'verges'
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
          // Rock is lighter here and darker there, but from corner to corner:
          // a tone for each panel makes a checkerboard.
          const lit = (o: V3, i: number, j: number) =>
            (r[3] === KIND.rock ? 0.88 + hash2(i % n, j) * 0.2 : 1) *
            land.shadeAt(o.x, o.z)
          const e = i + step
          const va = bag.vert(A.x, A.y, A.z, c, lit(A, i, j) * (j ? 1 : 0.8))
          const vb = bag.vert(B.x, B.y, B.z, c, lit(B, i, j + 1))
          const vc = bag.vert(C.x, C.y, C.z, c, lit(C, e, j) * (j ? 1 : 0.8))
          const vd = bag.vert(D.x, D.y, D.z, c, lit(D, e, j + 1))
          if (side < 0) bag.quad(vb, va, vd, vc)
          else bag.quad(va, vb, vc, vd)
        }
        bag.kind = KIND.plain
        bag.wet = 0
      }
    }
}

/** A straight run of rail, board or beam between two stations. */
export function beam(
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
  // Upper edges are cut off a little, and catch the light.
  const cut = !distant && bag.fine ? Math.min(0.035, h / 2, (y1 - y0) / 3) : 0
  const ring: [number, number][] = [
    [-h, y0],
    [h, y0],
    [h, y1 - cut],
  ]
  if (cut) ring.push([h - cut, y1], [cut - h, y1])
  ring.push([-h, y1 - cut])
  const n = ring.length
  const v: number[] = []
  for (const [s, lat] of [
    [p, latP],
    [q, latQ],
  ] as const)
    for (const [o, y] of ring) {
      put(s, lat + o, y, A)
      v.push(bag.vert(A.x, A.y, A.z, c, y === y0 && y1 - y0 > 0.5 ? 0.85 : 1))
    }
  for (let k = distant ? 1 : 0; k < n; k += distant ? 2 : 1) {
    const m = (k + 1) % n
    bag.idx.push(v[k], v[k + n], v[m + n], v[k], v[m + n], v[m])
  }
}

/** Fences, boards and walls along every edge that is not a rock face. */
function* rails({ track, plot, land }: Stage, theme: Theme): Steps<void> {
  const n = track.samples.length
  for (const side of [-1, 1]) {
    const all: (Rail | null)[] = []
    for (let i = 0; i < n; i += 2) {
      const p = track.samples[i]
      const span = spanAt(theme, p.s)
      const foot = p.y - p.ny * side * reach(p, side)
      const bend = Math.abs(p.bank) > 0.06 && p.bank * side < 0
      all.push(
        inMag(track, i) ||
          span?.open ||
          (!span && land.bank(p, side) - foot > 1.4)
          ? null
          : theme.rail(p, side, i, bend),
      )
    }
    for (const [k, r] of all.entries()) {
      if (k % 10 === 9) yield 'rails'
      if (!r) continue
      const i = k * 2
      const p = track.samples[i]
      const q = track.samples[(i + 2) % n]
      const [near, far] = plot.at(p.s)
      const stops = [p, track.samples[(i + 1) % n], q]
      const ends = [k + all.length - 1, k + 1].map(
        (j) => all[j % all.length] !== r,
      )
      barrier(near, stops, side, i, r, ends)
      far.kind = r.kind ?? KIND.plain
      const lp = side * (reach(p, side) + 0.25)
      const lq = side * (reach(q, side) + 0.25)
      for (const b of r.far)
        beam(far, p, q, lp, lq, b.y0, b.y1, b.thick, b.color, true)
      far.kind = KIND.plain
    }
  }
}

/** Timber bents under a trestle, down to the ground. */
function trestleLegs({ track, land, plot }: Stage, span: Span) {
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
        bag.tube(
          '#8a5a36',
          C.x,
          y,
          C.z,
          0.36,
          B.x,
          B.y,
          B.z,
          0.28,
          bag === near ? 7 : 4,
          false,
        )
      }
    }
    // Cross braces, one storey for every 4 m of height. The deck may lean, so
    // each side has its own top.
    const low = Math.min(floor(-6, 1.35), floor(6, 1.35))
    const tops = [-6, 6].map((lat) => put(p, lat, -0.85, B).y)
    const deep = Math.min(...tops) - low
    const storeys = Math.max(1, Math.round(deep / 4))
    if (deep > 1.1) {
      const node = (side: number, k: number): [number, number, number] => {
        const u = k / storeys
        const at = put(p, side * 6 * (1.35 - 0.35 * u), 0, A)
        return [at.x, low + (tops[side < 0 ? 0 : 1] - low) * u, at.z]
      }
      for (let k = 0; k < storeys; k++)
        for (const [c, r, from, to] of [
          ['#a9713f', 0.12, node(-1, k), node(1, k + 1)],
          ['#a9713f', 0.12, node(1, k), node(-1, k + 1)],
          ['#95613a', 0.16, node(-1, k + 1), node(1, k + 1)],
        ] as const)
          near.tube(c, ...from, r, ...to, r, 6, false)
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

/** The sides and underside of a plain bridge or upper floor. */
function slab({ track, plot }: Stage, span: Span) {
  const { side: edge, under, deep, kind = KIND.plain } = span.slab!
  const n = track.samples.length
  const tone = ink(under)
  for (let i = Math.round(span.s0 / 2); i < span.s1 / 2; i += 2) {
    const p = track.samples[i % n]
    const q = track.samples[(i + 2) % n]
    plot.both(p.s, (bag) => {
      bag.kind = kind
      for (const side of [-1, 1]) {
        const lp = side * reach(p, side)
        const lq = side * reach(q, side)
        beam(bag, p, q, lp, lq, -deep, -0.02, 0.3, edge)
      }
      const at = (s: GpSample, side: number) => {
        put(s, side * reach(s, side), -deep, A)
        return bag.vert(A.x, A.y, A.z, tone, 0.7)
      }
      // Seen from below, so its corners run the other way round.
      bag.quad(at(p, 1), at(p, -1), at(q, 1), at(q, -1))
      bag.kind = KIND.plain
    })
  }
}

/** The road at any station, between samples too. */
export function sampleAt(track: GpTrack, s: number): GpSample {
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

const PLANKS = ['#c98d52', '#b97c44', '#d49a5e']
const DOCK = ['#d8a765', '#c99554', '#e0b273']

/** Raised lanes: overpass, boardwalk and landing stage. */
function decks(
  { track, land, plot }: Stage,
  theme: Theme,
  surface: RoadSurface,
) {
  for (const d of track.decks) {
    const mid = (d.s0 + d.s1) / 2
    const dock = track.water.some((w) => mid > w.s0 && mid < w.s1)
    const own = theme.deck?.(d)
    const kind = own?.kind ?? KIND.wood
    const edge = own?.edge ?? '#8f5a33'
    const tones = own?.tones ?? (dock ? DOCK : PLANKS)
    const evens = tones.map((c) => evenTone(c, tones, kind))
    const step = 2
    for (let s = d.s0; s < d.s1; s += step) {
      const p = sampleAt(track, s)
      const q = sampleAt(track, Math.min(d.s1, s + step))
      const h0 = keyed(d.rise, p.s)
      const h1 = keyed(d.rise, q.s)
      const k = Math.round(s / step)
      const a = { ...p, y: p.y + h0 }
      const b = { ...q, y: q.y + h1 }
      const [near, far] = plot.at(s)
      const from = near.idx.length
      for (const bag of [near, far]) {
        bag.kind = kind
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
          evens[k % evens.length],
          land,
        )
      }
      surface.add(near.pos.all, near.idx.all.subarray(from))
      for (const [lat, side] of [
        [d.lat0, -1],
        [d.lat1, 1],
      ] as const) {
        if (Math.max(h0, h1) < 0.3) continue
        plot.both(s, (bag) => {
          bag.kind = kind
          beam(bag, a, b, lat, lat, -0.42, 0.02, 0.24, edge)
        })
        if (d.rail && own?.rail === false) continue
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
      if (k % 3 === 0 && h0 > 0.7 && !own?.bare)
        legs(track, d, p, h0, land, near, far)
    }
    deckEnd(track, d, plot, land, edge, kind)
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
function deckEnd(
  track: GpTrack,
  d: GpDeck,
  plot: Plot,
  land: Land,
  edge: string,
  kind: number,
) {
  const h = keyed(d.rise, d.s1)
  if (h < 0.4) return
  const p = sampleAt(track, d.s1)
  plot.both(d.s1 - 1, (bag) => {
    bag.kind = kind
    put(p, d.lat0, h, A)
    put(p, d.lat1, h, B)
    put(p, d.lat0, -0.2, C)
    put(p, d.lat1, -0.2, D)
    const c = ink(edge)
    const v = [A, B, C, D].map((o) =>
      bag.vert(o.x, o.y, o.z, c, land.shadeAt(o.x, o.z)),
    )
    bag.quad(v[0], v[1], v[2], v[3])
    bag.kind = KIND.plain
  })
}

/** Solid islands. Their sides match what a kart can hit. */
function blocks(stage: Stage, theme: Theme) {
  for (const b of stage.track.blocks)
    if (!theme.block?.(stage, b)) boulder(stage, b, theme.tones.cliff)
}

/** A kerbed, planted island that splits the road. Its trees come separately. */
export function median(
  { track, plot, land }: Stage,
  b: GpBlock,
  tones: readonly string[],
  top: number = KIND.leaf,
) {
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
      bag.kind = top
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
        pick(tones, s),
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
        pick(tones, s + 1),
        land,
        0.8,
      )
      bag.kind = KIND.plain
    }
  }
}

export function boulder(
  { track, plot }: Stage,
  b: GpBlock,
  tones: readonly string[],
) {
  const mid = (b.lat0 + b.lat1) / 2
  const half = (b.lat1 - b.lat0) / 2
  const long = (b.s1 - b.s0) / 2
  const p = sampleAt(track, (b.s0 + b.s1) / 2)
  put(p, mid, 0, A)
  const base = A.y - 0.6
  const top = b.top ?? base + 20
  const cos = Math.cos(p.yaw)
  const sin = Math.sin(p.yaw)
  // Beds of stone on one another, each cut by planes of its own.
  const beds = Math.max(2, Math.round((top - base) / 3.6))
  // No two are as thick as each other.
  const joints = Array.from({ length: beds + 1 }, (_, j) =>
    j % beds ? (j + 0.62 * (hash(b.s0 + j * 9.1) - 0.5)) / beds : j / beds,
  )
  const planes = 9
  const side = (bed: number, k: number) => {
    const a = ((k + 0.7 * (hash(b.s0 + k * 5.3) - 0.5)) / planes) * Math.PI * 2
    const own = hash(b.s0 + k * 3.1 + bed * 7.7)
    const wide = 0.81 + 0.1 * hash(b.s0 + bed * 4.7)
    // A squared circle: closer to the box that karts collide with.
    const sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
    return { a, h: (1 + (sq - 1) * 0.55) * (wide + 0.15 * own), own }
  }
  const walls = Array.from({ length: beds }, (_, j) =>
    Array.from({ length: planes }, (_, k) => side(j, k)),
  )
  plot.both(p.s, (bag) => {
    const near = bag.fine > 0 && !bag.crisp
    const sides = near ? 44 : 9
    // Rows close together at each ledge, and a few between.
    const rows = near
      ? Array.from({ length: beds }, (_, j) =>
          [0.02, 0.1, 0.3, 0.55, 0.8, 0.93, 0.985].map((v) => [j, v]),
        ).flat()
      : Array.from({ length: beds }, (_, j) => [j, 0])
    rows.push([beds - 1, 1])
    bag.kind = KIND.rock
    const crease = bag.crease
    if (near) bag.crease = 70
    const tops: number[] = []
    let old: number[] | null = null
    rows.forEach(([j, v], r) => {
      const u = joints[j] + (joints[j + 1] - joints[j]) * v
      const y = base + (top - base) * u
      const slim = 1.05 - 0.3 * u * u
      // Each bed bulges a little and is worn at its foot and its head.
      const worn = near
        ? 1 - 0.07 * Math.max(0, Math.abs(v - 0.5) * 2 - 0.55) ** 2 * 5
        : 1
      bag.wet = y < 0 ? 1 : 0
      const tone = ink(pick(tones, b.s0 + j * 3))
      const row = Array.from({ length: sides + (near ? 1 : 0) }, (_, i) => {
        const a = ((i % sides) / sides) * Math.PI * 2
        let [least, next, own] = [9, 9, 0]
        for (const w of walls[j]) {
          const c = Math.cos(a - w.a)
          if (c < 0.3) continue
          const far = w.h / c
          if (far < least) [next, least, own] = [least, far, w.own]
          else if (far < next) next = far
        }
        const edge = Math.max(0, 1 - (next - least) / 0.09)
        const m =
          (least - edge * edge * 0.03) *
          slim *
          worn *
          (near ? 1 + 0.05 * (hash2(i * 3 + r, j * 7 + b.s0) - 0.5) : 1)
        const lat = Math.cos(a) * half * m
        const along = Math.sin(a) * long * m
        const light =
          0.9 +
          0.14 * own +
          0.12 * edge +
          (v > 0.9 ? 0.1 : v < 0.08 ? -0.16 : 0)
        return bag.vert(
          A.x + cos * lat + sin * along,
          y,
          A.z + sin * lat - cos * along,
          y < 1.5 ? dimmed(tone, 0.8) : tone,
          light,
        )
      })
      if (old)
        for (let i = 0; i < sides; i++) {
          const m = near ? i + 1 : (i + 1) % sides
          bag.quad(old[i], old[m], row[i], row[m])
        }
      old = row
      if (v === 1) tops.push(...row)
    })
    bag.crease = crease
    bag.kind = KIND.leaf
    const cap = ink(top < 0 ? '#5f8a5a' : '#5aa843')
    const at = (i: number) => [0, 1, 2].map((k) => bag.pos.all[tops[i] * 3 + k])
    const hub = bag.vert(A.x, top + 0.5, A.z, cap, 1.05)
    const rim = Array.from({ length: sides }, (_, i) => {
      const [x, y, z] = at(i)
      return bag.vert(x, y, z, cap, 0.92)
    })
    for (let i = 0; i < sides; i++) bag.tri(hub, rim[i], rim[(i + 1) % sides])
    bag.wet = 0
    bag.kind = KIND.plain
  })
}

const GRID = 11

/** Rolling ground, sorted into the stretch of road that it lies nearest to. */
function* terrain({ land, plot }: Stage, theme: Theme): Steps<void> {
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
  for (let j = 0; j <= nz; j++) {
    yield 'heights'
    for (let i = 0; i <= nx; i++) {
      const wob = i > 0 && j > 0 && i < nx && j < nz ? 3.4 : 0
      const x = x0 + i * GRID + (hash2(i, j) - 0.5) * wob
      const z = z0 + j * GRID + (hash2(j + 50, i) - 0.5) * wob
      const hit = land.nearest(x, z, true)
      const p = hit.p
      const y = land.height(x, z)
      const span = spanAt(theme, p.s)
      // A mag road shapes the ground below it as if it hung in the air.
      const under = !!span || !!p.mag
      const foot = p.y - p.ny * hit.side * reach(p, hit.side)
      const step = Math.abs(land.bank(p, hit.side) - foot)
      const sink = under ? 0 : 2.4 * (1 - ease(1, 11, hit.d))
      // Where road ends in the air, one sees what lies below its first metres.
      const ends = [-14, 14].some((o) => spanAt(theme, p.s + o)?.open)
      // Nothing may poke up through the road.
      const lid = hit.d < 2.5 ? foot - (under ? 1.3 : 2) : Infinity
      nodes.push({
        x,
        y: Math.min(y - sink, lid),
        z,
        // Where there is no road, nothing hides the ground.
        d: span?.open || ends || p.mag ? Math.max(0, hit.d) : hit.d,
        s: p.s,
        cut: !under && !ends && step > 1.4 && hit.d < 2.5,
        steep: 0,
      })
    }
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
    const steep = flat < 0.72
    const { rock, grass, woods } = theme.tones
    const own = theme.ground?.((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3, {
      d: far,
      s: a.s,
      y: (a.y + b.y + c.y) / 3,
      steep,
      inside,
      seed,
    })
    const color =
      own?.color ??
      pick(steep ? rock : inside && far > 14 ? grass : woods, seed)
    const s = a.d < b.d ? (a.d < c.d ? a.s : c.s) : b.d < c.d ? b.s : c.s
    plot.both(own?.s ?? s, (bag) => {
      bag.kind = own?.kind ?? (steep ? KIND.rock : KIND.leaf)
      const c0 = ink(color)
      bag.tri(
        ...([a, b, c].map((o) =>
          bag.vert(
            o.x,
            o.y,
            o.z,
            own?.tone?.(o.x, o.z) ?? c0,
            0.5 + 0.5 * land.shadeAt(o.x, o.z),
          ),
        ) as [number, number, number]),
      )
      bag.kind = KIND.plain
    })
  }
  const row = nx + 1
  for (let j = 0; j < nz; j++) {
    yield 'ground'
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
}

export function* buildCourse(stage: Stage, theme: Theme): Steps<RoadSurface> {
  const surface = new RoadSurface()
  yield* terrain(stage, theme)
  yield* road(stage, theme, surface)
  yield* buildMags(stage, theme)
  yield* buildCables(stage, theme)
  startLine(stage)
  yield 'road'
  yield* verges(stage, theme)
  yield 'verges'
  yield* rails(stage, theme)
  yield 'rails'
  for (const span of theme.spans ?? []) {
    if (span.body === 'timber') trestleLegs(stage, span)
    if (span.body === 'slab') slab(stage, span)
  }
  decks(stage, theme, surface)
  blocks(stage, theme)
  return surface
}
