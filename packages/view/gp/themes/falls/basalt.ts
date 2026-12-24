// What makes bare rock a place: pillars of basalt like the pipes of an organ,
// blocks that fell off, ferns in the cracks, moss and roots that hang down.
import * as T from 'three'
import { PLANTS } from '../../foliage'
import { type Bag, ease, hash, ink, KIND, noise2 } from '../../mesh'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import {
  type Column,
  column,
  cracks,
  dice,
  outAt,
  rockOut,
  spray,
} from './crag'
import { FALLS_ALL } from './cascade'

/** Lava that cooled slowly: where it stands, and between which heights. */
type Organ = {
  s: [number, number]
  side: number
  /** Metres above the water or the road. */
  y: [number, number]
  /** Metres that it fans out to each side at its top. */
  fan?: number
}
const ORGANS: Organ[] = [
  { s: [560, 584], side: -1, y: [0, 7.5], fan: 1.6 },
  { s: [664, 683], side: -1, y: [9, 17] },
  { s: [688, 712], side: 1, y: [-1, 8.5], fan: 2 },
  { s: [768, 781.5], side: -1, y: [-1, 13] },
  { s: [768, 780], side: -1, y: [14, 23], fan: -1 },
  { s: [823, 837], side: -1, y: [-1, 12] },
  { s: [824, 836], side: -1, y: [13, 22], fan: 1 },
  { s: [778, 802], side: 1, y: [-1, 7.5], fan: 1.4 },
  { s: [851, 871], side: -1, y: [-1, 10], fan: 2 },
  { s: [884, 910], side: -1, y: [2, 9.5] },
  { s: [246, 262], side: -1, y: [0, 5] },
]
const BASALT = ['#74727a', '#63646d', '#85807c', '#5a5c66', '#8f8880']
const TOPS = ['#6f9a3c', '#86ad49', '#5a8433']
const c0 = new T.Color()

function organ(
  stage: Stage,
  { s: [s0, s1], side, y: [y0, y1], fan = 0 }: Organ,
) {
  const { track, land, plot, caps } = stage
  const mid = (s0 + s1) / 2
  const half = (s1 - s0) / 2
  const r = 0.52
  for (let row = 0; row < 3; row++)
    for (let s = s0 + (row % 2) * 0.45; s <= s1; s += 0.9) {
      const c = column(track, land, s, side)
      if (!c) continue
      const i = Math.round(s * 10)
      const luck = dice(i, row, 5)
      const from = c.foot < -1.5 ? 0 : c.foot
      const foot = Math.max(c.foot - 0.3, from + y0)
      // Lower towards the ends, in groups of three or four, never level.
      const edge = ease(1, 0.55, Math.abs(s - mid) / half)
      const group = noise2(s / 2.6 + side * 9, row * 3 + y0)
      const full = Math.min(from + y1, c.top - 1.2) - foot
      const high =
        foot +
        full *
          (0.35 + 0.65 * edge) *
          (0.6 + 0.28 * group + 0.1 * luck + row * 0.05)
      if (high - foot < 0.8) continue
      let out = Infinity
      for (let k = 0; k <= 5; k++)
        out = Math.min(out, outAt(c, foot + ((high - foot) * k) / 5))
      out += row * 0.78 - 0.55 + 0.16 * (dice(i, row, 6) - 0.5)
      const a = c.at(out, foot)
      const splay = (fan * (s - mid)) / half
      const { x: fx, z: fz } = along(stage, s)
      const top = {
        x: a.x + fx * splay,
        y: high,
        z: a.z + fz * splay,
      }
      const wet = spray(s, side, 26)
      plot.at(s).forEach((b, level) => {
        if (level && row === 2) return
        b.crisp = true
        b.kind = KIND.rock
        const tone = c0
          .copy(ink(BASALT[Math.floor(dice(i, row, 7) * 4.99)]))
          .multiplyScalar((0.82 + 0.3 * luck) * (1 - 0.5 * wet))
        // Joints cut it into drums, and one has slipped.
        const cuts =
          level || caps.phone ? 1 : Math.max(1, Math.round((high - foot) / 2.6))
        for (let k = 0; k < cuts; k++) {
          const [u, v] = [k / cuts, (k + 1) / cuts]
          const at = (w: number) => [
            a.x + (top.x - a.x) * w,
            foot + (high - foot) * w,
            a.z + (top.z - a.z) * w,
          ]
          const [p, q] = [at(u), at(v - 0.012)]
          const slip = (dice(i, k, 8) - 0.5) * 0.1
          b.wet = p[1] < 0 && c.foot < -1.5 ? 1 : 0
          b.tube(
            tone,
            p[0] + slip,
            p[1],
            p[2] + slip,
            r,
            q[0] + slip,
            q[1],
            q[2] + slip,
            r * 0.985,
            6,
            true,
          )
        }
        b.wet = 0
        if (luck < 0.72 && high > 0.5) {
          b.kind = KIND.leaf
          b.tube(
            TOPS[i % 3],
            top.x,
            high - 0.08,
            top.z,
            r * 1.06,
            top.x,
            high + 0.09 + luck * 0.08,
            top.z,
            r * 0.8,
            6,
            true,
          )
        }
        b.kind = KIND.plain
        b.crisp = false
      })
      // Some broke off and lie at its foot.
      if (row === 0 && luck > 0.72 && !caps.phone) {
        const q = c.at(
          Math.max(0.6, out - 1.1 - luck),
          Math.max(c.foot + 0.25, 0.1),
        )
        const b = plot.at(s)[0]
        b.crisp = true
        b.kind = KIND.rock
        const turn = luck * 40
        const [dx, dz] = [Math.cos(turn) * 0.7, Math.sin(turn) * 0.7]
        b.tube(
          BASALT[i % 5],
          q.x - dx,
          q.y,
          q.z - dz,
          r * 0.95,
          q.x + dx,
          q.y + 0.3 * luck,
          q.z + dz,
          r * 0.95,
          6,
          true,
        )
        b.crisp = false
        b.kind = KIND.plain
      }
    }
}

/** One metre along the road, on the ground. */
function along({ track }: Stage, s: number) {
  const { yaw } = track.samples[Math.round(s / 2) % track.samples.length]
  return { x: Math.sin(yaw), z: -Math.cos(yaw) }
}

/** Strands of moss that hang from a ledge or a branch, thin and swaying. */
function beard(
  b: Bag,
  x: number,
  y: number,
  z: number,
  long: number,
  k: number,
) {
  b.kind = KIND.leaf
  for (let i = 0; i < 5; i++) {
    const a = hash(k + i * 3.3) * 6.3
    const w = 0.05 + 0.05 * hash(k + i)
    const l = long * (0.5 + 0.6 * hash(k * 2 + i))
    const [dx, dz] = [Math.cos(a) * w, Math.sin(a) * w]
    const [ox, oz] = [Math.cos(a * 1.7) * 0.22, Math.sin(a * 1.7) * 0.22]
    const tone = ['#8fa65a', '#7d9a4c', '#a5b76a'][i % 3]
    const top = [
      b.vert(x + ox - dx, y, z + oz - dz, ink(tone), 0.8),
      b.vert(x + ox + dx, y, z + oz + dz, ink(tone), 0.8),
    ]
    b.sway = 0.5
    const low = [
      b.vert(x + ox - dx * 0.4, y - l * 0.7, z + oz - dz * 0.4, ink(tone), 1),
      b.vert(x + ox + dx * 0.4, y - l * 0.7, z + oz + dz * 0.4, ink(tone), 1),
    ]
    const tip = b.vert(x + ox, y - l, z + oz, ink(tone), 1.1)
    b.sway = 0
    for (const flip of [false, true]) {
      if (flip) {
        b.tri(top[0], low[0], top[1])
        b.tri(top[1], low[0], low[1])
        b.tri(low[0], tip, low[1])
      } else {
        b.tri(top[0], top[1], low[0])
        b.tri(top[1], low[1], low[0])
        b.tri(low[0], low[1], tip)
      }
    }
  }
  b.kind = KIND.plain
}

/** A root that found its way down the rock. */
function root(stage: Stage, s: number, side: number, y: number, k: number) {
  const { track, land, plot } = stage
  const b = plot.at(s)[0]
  b.kind = KIND.wood
  let old: { x: number; y: number; z: number } | null = null
  let c: Column | null
  const n = 6
  for (let i = 0; i <= n; i++) {
    const t = s + 0.7 * Math.sin(i * 1.3 + k) + (i / n) * (hash(k) - 0.5) * 3
    const h = y - i * (0.55 + 0.3 * hash(k + 4))
    if (!(c = column(track, land, t, side)) || h < Math.max(0, c.foot)) break
    const q = c.at(outAt(c, h) - 0.06, h)
    const r = 0.13 * (1 - i / (n + 1)) + 0.02
    if (old)
      b.tube(
        '#6b4a33',
        old.x,
        old.y,
        old.z,
        r + 0.02,
        q.x,
        q.y,
        q.z,
        r,
        6,
        false,
      )
    old = q
  }
  b.kind = KIND.plain
}

const IVY = ['#4f7f35', '#6a9a3f', '#3f6e3a', '#86ad49'].map(ink)

/** Ivy and moss that pour over the rim and thin out on the way down. */
function curtain(
  stage: Stage,
  s: number,
  side: number,
  long: number,
  k: number,
) {
  const { track, land, plot } = stage
  const b = plot.at(s)[0]
  const wide = 1.4 + 2.2 * hash(k)
  b.kind = KIND.leaf
  for (let x = -wide; x <= wide; x += 0.55) {
    const c = column(track, land, s + x, side)
    if (!c) continue
    const luck = hash(k * 3 + x * 5)
    const low = long * (1 - (x / wide) ** 2) * (0.45 + 0.75 * luck)
    for (let d = -0.2; d < low; d += 0.5) {
      const y = c.top - d
      if (y < Math.max(0.8, c.foot + 1.2)) break
      const r = 0.52 - 0.3 * (d / (low + 0.6))
      const q = c.at(outAt(c, y) - 0.04, y)
      const w = 0.16 * (hash(d * 7 + x + k) - 0.5)
      b.sway = 0.1
      b.lump(
        IVY[Math.floor(hash(d * 3 + x * 11 + k) * 4) % 4],
        q.x + w,
        q.y,
        q.z + w,
        r,
        r * 0.8,
        r,
        k + d * 9 + x,
        1,
      )
    }
  }
  b.sway = 0
  b.kind = KIND.plain
}

/** A tree that fell from the rim, and came to rest against the rock. */
function fallen(stage: Stage, s: number, side: number, k: number) {
  const { track, land, plot } = stage
  const foot = column(track, land, s, side)
  const head = column(track, land, s + 5 * (k % 2 ? 1 : -1), side)
  if (!foot || !head) return
  const top = Math.min(head.top - 1, foot.foot + 8.5)
  const low = foot.foot + 0.15
  const p = foot.at(Math.max(0.5, outAt(foot, low + 0.6) - 0.9), low)
  const q = head.at(outAt(head, top) - 0.3, top)
  const b = plot.at(s)[0]
  const at = (u: number) =>
    [
      p.x + (q.x - p.x) * u,
      p.y + (q.y - p.y) * u,
      p.z + (q.z - p.z) * u,
    ] as const
  b.kind = KIND.bark
  b.tube('#6e4c35', ...at(0), 0.44, ...at(0.5), 0.36, 14)
  b.tube('#6e4c35', ...at(0.5), 0.36, ...at(1), 0.22, 14)
  for (let i = 0; i < 7; i++) {
    const [x, y, z] = at(0.3 + i * 0.1)
    const a = i * 2.2 + k
    const l = 0.7 + 0.8 * hash(i + k)
    b.tube(
      '#5f4230',
      x,
      y,
      z,
      0.1,
      x + Math.cos(a) * l,
      y + 0.3 * l,
      z + Math.sin(a) * l,
      0.03,
      6,
    )
  }
  b.kind = KIND.leaf
  for (let i = 0; i < 9; i++) {
    const [x, y, z] = at(0.06 + i * 0.09)
    b.lump(IVY[i % 4], x, y + 0.3, z, 0.42, 0.16, 0.42, i + k, 1)
  }
  b.kind = KIND.plain
  for (const u of [0.22, 0.45, 0.7]) {
    const [x, y, z] = at(u)
    b.place(x, y + 0.34, z, k + u * 9)
    b.stamp(PLANTS.fern, { turn: k, size: 0.7 })
    b.home()
  }
}

/** Everything that holds on to the rock. Only seen from near. */
export function* clings(stage: Stage): Steps<void> {
  for (const o of ORGANS) {
    organ(stage, o)
    yield 'basalt'
  }
  if (stage.caps.phone) return
  const { track, land, plot } = stage
  const free = (s: number, side: number, y: number) =>
    !ORGANS.some(
      (o) =>
        o.side === side &&
        s > o.s[0] - 1 &&
        s < o.s[1] + 1 &&
        y > o.y[0] - 1 &&
        y < o.y[1] + 0.6,
    )
  /** Whether the rock goes on for a while on both sides of a place. */
  const firm = (s: number, side: number, y: number) => {
    const o = [-4, 0, 4].map((d) => {
      const c = column(track, land, s + d, side)
      return c && c.top > y + 0.3 ? outAt(c, y) : 1e3
    })
    return Math.max(...o) - Math.min(...o) < 3.2
  }
  for (const [i, s] of [
    204, 322, 338, 566, 586, 612, 632, 664, 706,
  ].entries()) {
    fallen(stage, s, i % 3 === 1 ? 1 : -1, i)
    if (i % 3 === 2) yield 'fallen trees'
  }
  for (let s = 184, i = 0; s < 960; s += 5.5 + 6 * hash(i), i++) {
    for (const side of [-1, 1]) {
      const fall = FALLS_ALL.some(
        (f) => f.side === side && s > f.s0 - 5 && s < f.s1 + 5,
      )
      if (fall || hash(i * 3 + side) > 0.72) continue
      curtain(stage, s, side, 2 + 4.5 * hash(i * 7 + side), i + side)
    }
    if (i % 4 === 3) yield 'ivy'
  }
  let n = 0
  let block = 0
  for (const q of cracks(track, land, 7)) {
    n++
    if (n % 24 === 0) yield 'ferns'
    if (!free(q.s, q.side, q.y)) continue
    const b = plot.at(q.s)[0]
    const { dice: k } = q
    // Upright in the crack, and leaning out of the wall.
    if (k < 0.62) {
      b.place(q.x, q.y - 0.12, q.z, q.yaw)
      b.stamp(k < 0.5 ? PLANTS.fern : PLANTS.grass, {
        turn: k * 40,
        size: 0.55 + k * 0.9,
      })
      b.home()
      if (k < 0.18) beard(b, q.x, q.y - 0.1, q.z, 1.6 + k * 5, n)
    } else if (k < 0.74) beard(b, q.x, q.y, q.z, 1.2 + k * 1.5, n)
    else if (k < 0.8 && q.zone !== 'climb') root(stage, q.s, q.side, q.y, n)
    else if (k < 0.87) {
      // A block that sticks out, with a hat of moss: most of it is in the wall.
      const w = 0.5 + (k - 0.8) * 9
      if (Math.abs(q.s - block) < 7 || !firm(q.s, q.side, q.y)) continue
      const c = column(track, land, q.s, q.side)
      if (!c) continue
      block = q.s
      const o = c.at(outAt(c, q.y) + w * 0.62, q.y)
      b.kind = KIND.rock
      b.lump(
        BASALT[2 + (n % 3)],
        o.x,
        o.y,
        o.z,
        w * 1.1,
        w * 0.6,
        w * 1.1,
        n,
        1,
        TOPS[n % 3],
      )
      b.kind = KIND.plain
    }
  }
}

/** Metres from the middle of the road to the rock, for what leans there. */
export const wallAt = (stage: Stage, s: number, side: number, y: number) =>
  rockOut(stage.track, stage.land, s, side, y)
