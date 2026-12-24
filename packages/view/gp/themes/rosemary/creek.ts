// The Little Creek: rapids for toys, a log that fell across them, and reeds as
// high as a church.
import { deckRise } from '../../../../gp/track'
import { riseOf } from '../../../../gp/rides/trough'
import { put, sampleAt, pick } from '../../course'
import { type Bag, ease, hash, ink, KIND, noise2 } from '../../mesh'
import { figure } from '../../people'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { FLOW, type Sheet } from '../../water'
import { reach } from '../../land'
import { PLANTS } from '../../foliage'
import { prop } from './draw'
import { earthAt } from './ground'
import {
  BED,
  BLADES,
  CLOVER,
  DAISY,
  FALLEN,
  FIDDLE,
  RUSH,
  STONE,
  TOADSTOOL,
} from './jungle'
import { R } from './layout'
import { INK, RED } from './palette'
import { words } from './room'

const { sin, cos, PI, abs, max, min } = Math
const [C0, C1] = [942, 1057]
/** Metres of water over the middle of the bed. */
const DEEP = 0.3
const a = { x: 0, y: 0, z: 0 }

/** White water: under the weir, along the banks, and wherever it is steep. */
const froth = (s: number, lat: number, w: number) => {
  // In strands, so that one still sees the stones below.
  const strand = 0.35 + 0.9 * noise2(lat * 0.9, s * 0.12 + 30)
  const weir =
    strand *
    (max(0, 1 - abs(s - 973.5) / 5) * 0.62 +
      max(0, 1 - abs(s - 968) / 2.4) * 0.34)
  const shore = max(0, 1 - (w - abs(lat)) / 2.2) * 0.5
  const wild = 0.42 * max(0, noise2(s * 0.13, lat * 0.24 + 4) - 0.46) * 2.4
  return min(1, weir + shore + wild + max(0, (s - 1048) / 10) * 0.6)
}

export function rapids(sheet: Sheet, stage: Stage) {
  const across = 16
  let rows: number[][] = []
  const flush = () => {
    sheet.grid(rows)
    sheet.cut()
    rows = rows.slice(-1)
  }
  for (let s = C0 - 4; s <= C1; s += 1.5) {
    const p = sampleAt(stage.track, s)
    const w = min(p.leftW, p.rightW) + 1.4
    const row: number[] = []
    for (let k = 0; k <= across; k++) {
      const lat = -w + (2 * w * k) / across
      put(p, lat, 0, a)
      // It heaps up a little in the middle, as quick water does.
      const heap =
        0.12 * cos((lat / w) * PI * 0.5) + 0.05 * sin(s * 0.9 + lat * 0.4)
      row.push(
        sheet.vert(
          a.x,
          p.y + DEEP + heap - 0.06,
          a.z,
          s,
          lat,
          FLOW.creek,
          // It gathers in the mouth of the pipe, further out here than there.
          froth(s, lat, 9.8) -
            1.6 * (1 - ease(C0 - 4, C0 + 4 + 8 * noise2(lat * 0.5, 7), s)),
        ),
      )
    }
    rows.push(row)
    if (rows.length > 10) flush()
  }
  flush()
}

/** A place on the bank, on the ground, as many metres from the middle. */
const bank = (stage: Stage, s: number, lat: number) => {
  const at = stage.site(s, lat)
  const { p } = at
  const side = lat < 0 ? -1 : 1
  const out = abs(lat) - reach(p, side)
  if (p.s < C0 || p.s > 1062 || out < 0 || out > 17) return at
  const foot = p.y - p.ny * side * reach(p, side) - 0.3
  return { ...at, y: earthAt(p.i, side, foot, stage.land.bank(p, side), out) }
}

/** What holds the bank together: roots, stones that stick out, and moss. */
function roots(stage: Stage) {
  const skin = (s: number, side: number, out: number) => {
    const p = stage.sample(s)
    const at = bank(stage, s, side * (reach(p, side) + out))
    return at
  }
  const barks = ['#7a5636', '#8a6440', '#684628', '#94704a']
  let n = 0
  for (let s = 943; s < 1060; s += 3.1)
    for (const side of [-1, 1]) {
      const i = n++
      const h = (k: number) => hash(i * 5.7 + k * 3.1)
      if (h(0) < 0.18) continue
      const p = stage.sample(s)
      const high = stage.land.bank(p, side) - p.y
      if (high < 3) continue
      // Down from the turf, over the edge, along the layers and in again.
      const thick = 0.2 + h(1) * 0.42
      const drift = (h(2) - 0.5) * 6
      const reachTo = 0.35 + h(3) * 0.6
      const limb = (
        from: number,
        to: number,
        r: number,
        lean: number,
        wob: number,
      ) => {
        const path: [number, number, number][] = []
        const m = 9
        for (let k = 0; k <= m; k++) {
          const u = from + ((to - from) * k) / m
          const out = 4.4 * (1 - u) + 0.1
          const q = skin(
            s + drift * u + lean * (u - from) + sin(k * 1.7 + i) * wob,
            side,
            out,
          )
          const w = stage.sample(s)
          // A hand's breadth in front of the wall.
          const off = (0.2 + 0.5 * sin(u * PI)) * side
          path.push([q.x + w.nx * off, q.y + 0.16, q.z + w.nz * off])
        }
        const c = barks[i % 4]
        stage.plot.at(s).forEach((b, level) => {
          b.kind = KIND.bark
          pipe(b, c, path, (u) => r * (1 - 0.85 * u) + 0.03, level ? 4 : 11)
          b.kind = KIND.plain
        })
      }
      limb(0, reachTo, thick, 0, 0.3)
      if (h(4) > 0.35) limb(reachTo * 0.3, reachTo, thick * 0.55, 3, 0.4)
      if (h(5) > 0.45)
        limb(reachTo * 0.45, min(1, reachTo + 0.2), 0.16, -4, 0.5)
      // Hair of the finest roots under the edge.
      stage.plot
        .at(s)
        .slice(0, 1)
        .forEach((b) => {
          b.kind = KIND.straw
          for (let k = 0; k < 9; k++) {
            const t = s + (h(k + 9) - 0.5) * 3.4
            const q = skin(t, side, 3.6)
            const w = stage.sample(t)
            const long = 0.8 + h(k + 20) * 1.9
            const [x, z] = [q.x + w.nx * side * 0.5, q.z + w.nz * side * 0.5]
            b.sway = 0.06
            b.tube(
              pick(['#b98f5c', '#8a6440', '#a57a4a'], k),
              x,
              q.y + 0.2,
              z,
              0.045,
              x + (h(k + 30) - 0.5) * 0.7,
              q.y - long,
              z + (h(k + 40) - 0.5) * 0.7,
              0.012,
              4,
              false,
            )
            b.sway = 0
          }
          b.kind = KIND.plain
        })
    }
  // Stones set in the clay, in two broken rows, and a pebble bed.
  const tones = ['#a89f92', '#8f9aa0', '#c9b392', '#9a8f86', '#b9826a']
  for (let s = 942; s < 1062; s += 1.05)
    for (const side of [-1, 1]) {
      const h = hash(s * 7.7 + side)
      const out = h < 0.5 ? 1.2 + h * 0.8 : 2.4 + (h - 0.5) * 1.4
      const p = stage.sample(s)
      if (stage.land.bank(p, side) - p.y < 2.5) continue
      const q = skin(s, side, out)
      const size = 0.24 + 0.62 * hash(s * 3.3 + side * 5) ** 2
      stage.plot.both(s, (b) =>
        b.stamp(STONE, {
          x: q.x,
          y: q.y + size * 0.2,
          z: q.z,
          turn: h * 6.3,
          size: [size, size * 0.7, size * 0.8],
          hues: [pick(tones, s * 3)],
        }),
      )
      // Ferns and moss live where it stays damp.
      if (h > 0.86 || h < 0.1) {
        const f = skin(s, side, 2.9)
        stage.plot.both(s, (b) =>
          b.stamp(PLANTS.fern, {
            x: f.x,
            y: f.y - 0.1,
            z: f.z,
            turn: h * 9,
            size: 1.5 + h,
          }),
        )
      }
    }
}

/** Puts tall things along both sides of the way. */
export function thicket(
  stage: Stage,
  s0: number,
  s1: number,
  {
    every = 3,
    from = 1.5,
    to = 8,
    tall = [13, 20],
    reeds = 0,
    seed = 0,
    skip,
  }: {
    every?: number
    from?: number
    to?: number
    tall?: readonly [number, number]
    /** The share of bulrushes. */
    reeds?: number
    seed?: number
    skip?: (s: number, side: number) => boolean
  } = {},
) {
  let i = 0
  for (let s = s0; s < s1; s += every, i++)
    for (const side of [-1, 1]) {
      const h = (k: number) => hash(seed + i * 3.7 + side * 1.9 + k * 5.3)
      if (skip?.(s, side)) continue
      const p = stage.sample(s)
      const w = side < 0 ? p.leftW : p.rightW
      const at = bank(
        stage,
        s + (h(1) - 0.5) * every,
        side * (w + from + (to - from) * h(2)),
      )
      const rush = h(3) < reeds
      const size = tall[0] + (tall[1] - tall[0]) * h(4)
      const model = rush ? RUSH : BLADES[Math.floor(h(5) * BLADES.length)]
      const warm = h(6)
      stage.plot.both(at.s, (b) =>
        b.stamp(model, {
          x: at.x,
          y: at.y - 0.3,
          z: at.z,
          turn: h(7) * 6.3,
          size: [size * (0.9 + 0.3 * h(8)), size, size * (0.9 + 0.3 * h(9))],
          hues: rush
            ? undefined
            : [
                pick(['#2f6d24', '#38782a', '#276238'], i),
                warm > 0.75 ? '#c8d85a' : warm > 0.4 ? '#a9d84e' : '#86c848',
              ],
        }),
      )
    }
}

function stones(stage: Stage) {
  const tones = ['#a89f92', '#8f9aa0', '#b9a68c', '#9a8f86', '#c0b4a2']
  let n = 0
  const drop = (s: number, lat: number, size: number, sink = 0.25) => {
    const at = bank(stage, s, lat)
    const p = at.p
    const w = lat < 0 ? p.leftW : p.rightW
    const foot = abs(lat) < w + 0.5 ? p.y + riseOf(p, lat) : at.y
    const i = n++
    stage.plot.both(at.s, (b) =>
      b.stamp(STONE, {
        x: at.x,
        y: foot + size * (0.62 - sink),
        z: at.z,
        turn: hash(i * 3.3) * 6.3,
        size: [
          size,
          size * (0.8 + 0.5 * hash(i * 1.7)),
          size * (0.8 + 0.3 * hash(i * 2.9)),
        ],
        hues: [tones[i % tones.length]],
      }),
    )
  }
  for (let s = 943; s < 1062; s += 4.4)
    for (const side of [-1, 1]) {
      const h = hash(s * 1.31 + side)
      if (side < 0 && s > 950 && s < 1032 && h < 0.4) continue
      drop(s, side * (13.6 + h * 2.4), 1.1 + 2.1 * hash(s * 2.7 + side))
      if (h > 0.45) drop(s + 1.9, side * (12.6 + h), 0.6 + 0.6 * h)
    }
  // Two giants that the rapids squeeze between.
  drop(966, 16.6, 5.2, 0.3)
  drop(971, -17.4, 6, 0.3)
  drop(1046, 17.6, 5, 0.25)
  // Pebbles in the bed, under the water.
  for (let s = 943; s < 1060; s += 1.15)
    for (let k = 0; k < 6; k++) {
      const h = hash(s * 7.1 + k * 3.3)
      const p = stage.sample(s)
      const lat = (k + h) * 4.3 - 12.9
      put(p, lat, 0, a)
      const y = a.y + 0.02
      const [x, z] = [a.x, a.z]
      stage.plot.both(s, (b) =>
        b.stamp(BED, {
          x,
          y,
          z,
          turn: h * 6.3,
          size: 1.3 + h * 1.1,
          hues:
            h > 0.5 ? ['#c98f68', '#a8b4ac', '#e8cfa0', '#8f7a68'] : undefined,
        }),
      )
    }
}

/** What fell across the creek in the last storm: a branch, or half a tree. */
function log(stage: Stage) {
  const [S0, S1] = R.branch
  const mid = -7.9
  const half = 5.55
  const ring = (s: number, n: number) => {
    const p = sampleAt(stage.track, s)
    const h = deckRise(stage.track, min(S1 - 0.2, max(S0 + 0.2, s)), mid)
    const fat = 1 + 0.05 * sin(s * 0.7) + 0.05 * sin(s * 0.23)
    return Array.from({ length: n + 1 }, (_, k) => {
      const e = (k / n) * PI
      const bump = 1 + 0.05 * (noise2(k * 1.3, s * 0.18) - 0.5) * 2
      const lat = mid + cos(e) * half * (1 + 0.1 * sin(e)) * fat
      const down = sin(e) * 3.1 * bump * fat
      put(p, lat, h - down - 0.04, a)
      // Moss creeps over its shoulders and hangs down a little.
      const moss = noise2(k * 0.5, s * 0.09)
      const shoulder = min(k, n - k) / n
      return {
        x: a.x,
        y: a.y,
        z: a.z,
        green: shoulder < 0.1 + 0.16 * moss,
        dark: 1 - 0.5 * sin(e),
      }
    })
  }
  for (let s = S0 - 4; s < S1; s += 2)
    stage.plot.at(s).forEach((b, level) => {
      const n = level ? 8 : 20
      const [p, q] = [ring(s, n), ring(min(S1 + 0.6, s + 2), n)]
      for (let k = 0; k < n; k++) {
        const green = p[k].green && p[k + 1].green
        b.kind = green ? KIND.lawn : KIND.bark
        const c = ink(
          green
            ? pick(['#6f9f3c', '#7fae48', '#5f8f34'], k + s)
            : pick(
                ['#7d6048', '#6f543e', '#8a6a50'],
                Math.floor(k * 0.7 + s * 0.3),
              ),
        )
        const v = [p[k], p[k + 1], q[k], q[k + 1]].map((o) =>
          b.vert(o.x, o.y, o.z, c, green ? 1 : o.dark),
        )
        b.quad(v[0], v[1], v[2], v[3])
      }
      b.kind = KIND.plain
    })
  // Where it broke: rings to count, one for each year.
  const end = sampleAt(stage.track, S1 + 0.5)
  const h = deckRise(stage.track, S1 - 0.2, mid)
  put(end, mid, h, a)
  prop(stage, S1 - 1, a.x, a.y, a.z, end.yaw + PI, (b, far) => {
    b.kind = KIND.wood
    const n = far ? 12 : 30
    const rows = far ? 3 : 9
    const at = (r: number, k: number) => {
      const e = (k / n) * PI
      const o = r / rows
      return b.vert(
        cos(e) * half * o * 1.02,
        -1.1 + 1.1 * o - (sin(e) * 3 - 1.1 * (1 - o)) * o,
        0.1 + 0.25 * hash(k * 3 + r) * (o > 0.9 ? 1 : 0.2),
        ink(r % 2 ? '#e2b67c' : '#c8935a'),
      )
    }
    for (let r = 0; r < rows; r++) {
      const p = Array.from({ length: n + 1 }, (_, k) => at(r, k))
      const q = Array.from({ length: n + 1 }, (_, k) => at(r + 1, k))
      for (let k = 0; k < n; k++) {
        b.sheet(p[k], q[k], q[k + 1])
        b.sheet(p[k], q[k + 1], p[k + 1])
      }
    }
    b.kind = KIND.plain
  })
  // Along both edges: a fence of twigs that somebody tied with a vine.
  for (const [lat, side] of [
    [-13.1, -1],
    [-2.7, 1],
  ] as const) {
    let old: [number, number, number] | null = null
    for (let s = S0 + 7; s < S1 - 0.5; s += 3) {
      const p = sampleAt(stage.track, s)
      put(p, lat, deckRise(stage.track, s, mid), a)
      const here: [number, number, number] = [a.x, a.y, a.z]
      const i = Math.round(s)
      const last = old
      stage.plot.at(s).forEach((b, level) => {
        const far = level === 1
        const lean = (hash(i) - 0.5) * 0.5
        b.kind = KIND.bark
        b.tube(
          '#8a6a4c',
          here[0],
          here[1] - 0.6,
          here[2],
          0.17,
          here[0] + lean,
          here[1] + 1.25,
          here[2] + lean * 0.4,
          0.11,
          far ? 4 : 8,
        )
        if (last) {
          b.kind = KIND.plain
          pipe(
            b,
            '#6fae3e',
            [0, 0.25, 0.5, 0.75, 1].map((u) => [
              last[0] + (here[0] - last[0]) * u,
              last[1] + (here[1] - last[1]) * u + 1.02 - 0.32 * sin(u * PI),
              last[2] + (here[2] - last[2]) * u,
            ]),
            0.07,
            far ? 3 : 7,
          )
          if (!far)
            // Leaves on the vine.
            for (let k = 0; k < 4; k++) {
              const u = (k + 0.5) / 4
              const [x, y, z] = [0, 1, 2].map(
                (j) => last[j] + (here[j] - last[j]) * u,
              )
              b.kind = KIND.foliage
              ball(
                b,
                pick(['#7cc04a', '#5fa83a'], k + i),
                x,
                y + 0.86 - 0.3 * sin(u * PI),
                z,
                0.24,
                0.1,
                8,
                4,
              )
            }
        }
        b.kind = KIND.plain
      })
      // Shelves of fungus on the side that those in the water see.
      if (side > 0 && hash(i * 3.1) > 0.35)
        prop(
          stage,
          s,
          here[0],
          here[1] - 1.5 - hash(i) * 0.9,
          here[2],
          p.yaw + PI / 2,
          (b, far) => {
            for (let k = 0; k < 3; k++) {
              const r = 0.5 + hash(i + k * 7) * 0.75
              b.kind = KIND.wood
              lathe(
                b,
                (_r: number, t: number) => (t % 6 < 3 ? '#e8a24e' : '#f3c27a'),
                (k - 1) * 0.9,
                (k % 2) * 0.5 - k * 0.2,
                -0.1,
                [
                  [r * 0.7, -0.16],
                  [r, -0.02],
                  [r * 0.96, 0.08],
                  [r * 0.4, 0.2],
                  [0, 0.22],
                ],
                far ? 7 : 20,
              )
            }
            b.kind = KIND.plain
          },
        )
      old = here
    }
  }
  // Side branches, with the last leaves of the year.
  const arms: [number, number, number, number][] = [
    [964, -13, 9, 7],
    [982, -13.2, 7, 11],
    [1004, -13.2, 8, 8],
    [1022, -12.6, 6, 10],
  ]
  for (const [s, lat, out, up] of arms) {
    const p = sampleAt(stage.track, s)
    put(p, lat, deckRise(stage.track, s, mid) - 1, a)
    prop(stage, s, a.x, a.y, a.z, p.yaw, (b, far) => {
      b.kind = KIND.bark
      const tip = [-out, up, -4] as const
      pipe(
        b,
        '#7d6048',
        [
          [1.4, -0.4, 0],
          [-out * 0.4, up * 0.25, -0.6],
          [-out * 0.8, up * 0.7, -2.4],
          tip,
        ],
        (u) => 0.95 * (1 - 0.72 * u),
        far ? 6 : 14,
      )
      const twigs: [number, number, number][] = [
        [-out * 1.25, up * 1.1, -7],
        [-out * 0.7, up * 1.5, -5],
        [-out * 1.4, up * 0.8, -2],
      ]
      for (const t of twigs) {
        b.kind = KIND.bark
        pipe(
          b,
          '#7d6048',
          [
            tip,
            [
              (tip[0] + t[0]) / 2,
              (tip[1] + t[1]) / 2 + 0.6,
              (tip[2] + t[2]) / 2,
            ],
            t,
          ],
          (u) => 0.26 * (1 - 0.6 * u),
          far ? 4 : 8,
        )
        for (let k = 0; k < 4; k++) {
          const g = hash(k * 3.1 + t[0])
          b.stamp(FALLEN, {
            x: t[0] + (g - 0.5) * 3,
            y: t[1] - 0.6 - g * 1.4,
            z: t[2] + (hash(k * 5 + t[1]) - 0.5) * 3,
            turn: g * 6,
            lean: 0.5 + g,
            size: 3 + g * 1.6,
          })
        }
      }
      b.kind = KIND.plain
    })
  }
}

/** A pond lily: a pad with a bite out of it, and a flower on some. */
function lily(b: Bag, far: boolean, bloom: boolean, seed: number) {
  const n = far ? 12 : 36
  const r = 1
  b.kind = KIND.gloss
  const mid = b.vert(0, 0.05, 0, ink('#b8e07a'))
  let old = -1
  let rim = -1
  for (let k = 0; k <= n; k++) {
    const e = 0.22 + (k / n) * (PI * 2 - 0.44)
    const c = ink(k % 4 < 2 ? '#4fa544' : '#5cb44e')
    const now = b.vert(
      cos(e) * r,
      0.08 + 0.03 * sin(e * 5 + seed),
      sin(e) * r,
      c,
    )
    const edge = b.vert(
      cos(e) * r * 1.04,
      0.18,
      sin(e) * r * 1.04,
      ink('#c86a6a'),
    )
    if (old >= 0) {
      b.sheet(mid, old, now)
      b.sheet(old, rim, edge)
      b.sheet(old, edge, now)
    }
    old = now
    rim = edge
  }
  if (bloom) {
    b.kind = KIND.foliage
    for (let ringNo = 0; ringNo < 3; ringNo++) {
      const m = far ? 6 : 11 - ringNo * 2
      for (let k = 0; k < m; k++) {
        const e = (k / m) * PI * 2 + ringNo * 0.3
        const tilt = 0.35 + ringNo * 0.42
        const long = 0.5 - ringNo * 0.09
        const [c, s] = [cos(e), sin(e)]
        const pt = (u: number, q: number) => {
          const w = 0.11 * sin(min(1, u * 1.02) * PI) ** 0.7 + 0.003
          const o = u * long * cos(tilt * (0.6 + u * 0.7))
          return b.vert(
            c * o - s * q * w,
            0.12 + u * long * sin(tilt * (0.6 + u * 0.7)) + abs(q) * 0.03,
            s * o + c * q * w,
            ink(u > 0.75 ? '#ff8ac0' : u > 0.4 ? '#ffc4de' : '#fff0f6'),
          )
        }
        const steps = far ? 2 : 5
        for (let j = 0; j < steps; j++) {
          const [u, v] = [j / steps, (j + 1) / steps]
          for (const [q0, q1] of [
            [-1, 0],
            [0, 1],
          ]) {
            const v4 = [pt(u, q0), pt(u, q1), pt(v, q0), pt(v, q1)]
            b.sheet(v4[0], v4[1], v4[3])
            b.sheet(v4[0], v4[3], v4[2])
          }
        }
      }
    }
    b.kind = KIND.gloss
    ball(b, '#ffc531', 0, 0.2, 0, 0.12, 0.1, far ? 6 : 14, 7)
  }
  b.kind = KIND.plain
}

function lilies(stage: Stage) {
  const list: [number, number, number, boolean][] = [
    [950, 11, 2.4, true],
    [955, 9.4, 1.8, false],
    [981, 12, 2.8, true],
    [986, 10.6, 1.9, false],
    [1008, 12.4, 2.6, true],
    [1016, 11.8, 2, false],
    [1034, -10.4, 2.8, true],
    [1039, -9, 2, false],
    [1042, -11.8, 2.2, true],
    [1026, 12.8, 2.8, true],
  ]
  list.forEach(([s, lat, size, bloom], i) => {
    const p = sampleAt(stage.track, s)
    put(p, lat, 0, a)
    prop(
      stage,
      s,
      a.x,
      p.y + max(DEEP, riseOf(p, lat)) + 0.03,
      a.z,
      i * 1.7,
      (b, far) => lily(b, far, bloom, i),
      size,
    )
  })
}

/** The Daily Gopher, folded seven times. */
function paperBoat(b: Bag, far: boolean) {
  b.kind = KIND.cardboard
  const c = ink('#f3eee0').clone()
  const d = ink('#ddd6c4').clone()
  const V = (x: number, y: number, z: number, hue = c, k = 1) =>
    b.vert(x, y, z, hue, k)
  for (const s of [-1, 1]) {
    // Hull: from the keel up to a fold that sags in the middle.
    const n = far ? 2 : 10
    let old: number[] | null = null
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1
      const z = u * 5
      const top = 1.9 + 1.2 * u * u
      const wide = 2.1 * (1 - u * u)
      const now = [
        V(0.05 * s, max(0, abs(u) - 0.5) * 3, z * 0.98, d, 0.8),
        V(s * wide * 0.62, top * 0.5 + 0.15, z, c, 0.95),
        V(s * wide, top, z),
        V(s * wide * 0.86, top - 0.5, z * 0.97, d, 0.8),
      ]
      if (old)
        for (let k = 0; k < 3; k++) {
          b.sheet(old[k], old[k + 1], now[k + 1])
          b.sheet(old[k], now[k + 1], now[k])
        }
      old = now
    }
    // The middle fold stands up like a sail.
    const v = [
      V(s * 0.4, 1, -3.1, d),
      V(s * 0.4, 1, 3.1, d),
      V(s * 0.05, 5.4, 0),
    ]
    b.sheet(v[0], v[1], v[2])
  }
  b.kind = KIND.plain
  if (far) return
  // Print: a headline, columns, a picture of somebody who won.
  for (const s of [-1, 1]) {
    const from = b.pos.length
    words(b, 'THE DAILY GOPHER', 0, 1.62, 0, 0.26, INK, 0.02)
    words(b, 'JED ASLEEP AT WHEEL', 0, 1.24, 0, 0.2, INK, 0.02)
    for (let k = 0; k < 9; k++)
      b.box(
        '#8a8578',
        (k % 3) * 1.05 - 1.05,
        0.98 - Math.floor(k / 3) * 0.13,
        0.01,
        0.86,
        0.045,
        0.02,
      )
    b.rework(from, (v) => {
      const u = v.x / 5
      const wide = 2.1 * (1 - u * u)
      const top = 1.9 + 1.2 * u * u
      const t = v.y / top
      v.set(s * (wide * (0.3 + 0.7 * t) + 0.06 + v.z), v.y, -s * v.x)
    })
  }
  b.kind = KIND.gloss
  // A pennant on a match.
  b.kind = KIND.wood
  b.box('#e8c48a', 0, 6.3, 0, 0.16, 2.4, 0.16)
  b.kind = KIND.plain
  ball(b, RED, 0, 7.6, 0, 0.2, 0.28, 10, 7)
}

/** He has been fishing here since 1974 and is not about to stop. */
function gnome(b: Bag, far: boolean) {
  figure(b, {
    pose: 'hold',
    hands: [
      [0.16, 1.0, 0.42],
      [-0.14, 0.92, 0.36],
    ],
    top: '#2f68dc',
    pants: '#8a5a34',
    hair: '#f4f1ea',
    beard: true,
    belly: 1.5,
    size: 1,
  })
  b.kind = KIND.gloss
  // The hat is half of him.
  lathe(
    b,
    RED,
    0,
    1.66,
    -0.01,
    [
      [0.2, -0.02],
      [0.215, 0.02],
      [0.17, 0.2],
      [0.1, 0.48],
      [0.035, 0.74],
      [0, 0.82],
    ],
    far ? 8 : 26,
  )
  lathe(
    b,
    '#fff3dc',
    0,
    1.32,
    0.09,
    [
      [0, -0.42],
      [0.08, -0.26],
      [0.16, 0.02],
      [0.15, 0.16],
      [0, 0.2],
    ],
    far ? 7 : 20,
  )
  b.kind = KIND.wood
  pipe(
    b,
    '#b97c44',
    [
      [-0.1, 0.8, 0.2],
      [0.16, 1.25, 1.1],
      [0.24, 1.9, 2.4],
    ],
    (u) => 0.03 - 0.02 * u,
    far ? 4 : 8,
  )
  b.kind = KIND.plain
  b.tube('#ffffff', 0.24, 1.9, 2.4, 0.006, 0.26, -0.5, 2.7, 0.006, 4)
  b.kind = KIND.gloss
  ball(b, RED, 0.26, -0.42, 2.7, 0.09, undefined, 12, 8)
  ball(b, '#ffffff', 0.26, -0.36, 2.7, 0.07, undefined, 12, 8)
}

function banks(stage: Stage) {
  // Landmarks on the banks, each between two gaps in the reeds.
  const boat = bank(stage, 996, 16.4)
  prop(
    stage,
    996,
    boat.x,
    stage.sample(996).y + 0.9,
    boat.z,
    boat.p.yaw + 0.35,
    paperBoat,
    1.15,
  )
  const g = bank(stage, 1048, 17.5)
  prop(stage, 1048, g.x, g.y - 0.2, g.z, g.p.yaw + 0.9, gnome, 4.6)
  const sign = bank(stage, 948, -16.5)
  prop(
    stage,
    948,
    sign.x,
    sign.y - 0.4,
    sign.z,
    sign.p.yaw + 0.25,
    (b, far) => {
      b.kind = KIND.wood
      // A lolly stick each.
      for (const x of [-2.6, 2.6]) b.box('#e8c48a', x, 3.4, 0, 0.8, 8, 0.3)
      b.kind = KIND.cardboard
      b.box('#f3dcae', 0, 5.6, 0.3, 8.4, 3.6, 0.3)
      b.kind = KIND.plain
      if (far) return
      words(b, 'MIGHTY RIVER', 0, 6, 0.5, 0.56, '#1f6fae', 0.06)
      words(b, 'DEPTH: 1 INCH', 0, 4.7, 0.5, 0.5, INK, 0.05)
    },
  )
  const mush = (s: number, lat: number, size: number, hue: string) => {
    const at = bank(stage, s, lat)
    stage.plot.both(at.s, (b) =>
      b.stamp(TOADSTOOL, {
        x: at.x,
        y: at.y - 0.2,
        z: at.z,
        turn: s,
        size,
        hues: [hue],
      }),
    )
  }
  mush(960, 19, 8, '#e5382f')
  mush(963, 21, 5.5, '#e5382f')
  mush(1012, 18.6, 7, '#ff8a3c')
  mush(1015.5, 17.2, 4, '#ff8a3c')
  mush(1052, -17, 8.5, '#b06ae0')
  mush(1056, -16, 5, '#b06ae0')
  const plants: [typeof DAISY, number, number, number][] = [
    [DAISY, 944, 17, 15],
    [FIDDLE, 952, 16.6, 10],
    [CLOVER, 978, 17.5, 9],
    [FIDDLE, 989, 18, 12],
    [CLOVER, 1004, 18, 10],
    [DAISY, 1022, 18, 17],
    [FIDDLE, 1030, 19, 11],
    [CLOVER, 1040, -17, 11],
    [DAISY, 1036, -19, 18],
    [FIDDLE, 1060, 15, 11],
  ]
  for (const [m, s, lat, size] of plants) {
    const at = bank(stage, s, lat)
    stage.plot.both(at.s, (b) =>
      // Flowers turn to whoever comes down the creek.
      b.stamp(m, {
        x: at.x,
        y: at.y - 0.2,
        z: at.z,
        turn: -at.p.yaw + 0.4 * sin(s),
        size,
      }),
    )
  }
  // Leaves that lie about.
  for (let i = 0; i < 26; i++) {
    const s = 944 + i * 4.4
    const side = i % 2 ? 1 : -1
    if (side < 0 && s < 1034) continue
    const at = bank(stage, s, side * (14.5 + hash(i) * 7))
    stage.plot.both(at.s, (b) =>
      b.stamp(FALLEN, {
        x: at.x,
        y: at.y + 0.3,
        z: at.z,
        turn: hash(i * 3) * 6.3,
        lean: (hash(i * 5) - 0.5) * 0.6,
        size: 4 + hash(i * 7) * 3,
        hues: [
          pick(['#c4652a', '#a8442a', '#d08a2e'], i),
          pick(['#f0a63c', '#e8703a', '#f4cf5a'], i),
        ],
      }),
    )
  }
}

export function* creek(stage: Stage): Generator<string, void> {
  stones(stage)
  yield 'stones'
  roots(stage)
  yield 'roots'
  log(stage)
  yield 'log'
  lilies(stage)
  banks(stage)
  yield 'banks'
  const shut = (s: number, side: number) =>
    (side > 0 && ((s > 988 && s < 1004) || (s > 1030 && s < 1054))) ||
    (side < 0 && s < 954 && s > 942)
  thicket(stage, 941, 1062, {
    every: 3.2,
    from: 2,
    to: 5,
    tall: [10, 17],
    reeds: 0.55,
    seed: 7,
    skip: shut,
  })
  thicket(stage, 940, 1062, {
    every: 3.4,
    from: 6,
    to: 13,
    tall: [15, 23],
    reeds: 0.35,
    seed: 90,
    skip: (s, side) => shut(s, side) && hash(s) > 0.4,
  })
  thicket(stage, 940, 1062, {
    every: 4.6,
    from: 14,
    to: 30,
    tall: [18, 28],
    seed: 170,
  })
  yield 'reeds'
}
