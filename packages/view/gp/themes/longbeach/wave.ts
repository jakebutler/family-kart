import { BARREL, PIPE0, PIPE1 } from '../../../../gp/courses/longbeach'
import { sampleAt } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { onMag } from '../../mag'
import type { Model } from '../../stamps'
import { type Bag, clamp, ease, hash, ink, noise2 } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { BARREL_PANES, FLOW, type Sheet } from '../../water'
import { MAT, type P3 } from './kit'
import {
  crossing,
  FALL,
  LIP,
  OPEN,
  RISE,
  roller,
  SHUT,
  type Spot,
} from './surf'
import { strokes } from './strokes'

/**
 * The Big One: a wave as high as a house that breaks round the road. All of it
 * is water, so it throws no shadow on whoever is inside, and what swims in its
 * wall shows through.
 */

const stations = (s0: number, s1: number, step: number) => {
  const out: number[] = []
  for (let s = s0; s < s1 - 0.1; s += step) out.push(s)
  out.push(s1)
  return out
}

export function wave(sheet: Sheet, stage: Stage) {
  const { track } = stage
  const at = (s: number, turn: number, up: number): P3 => {
    const p = sampleAt(track, s, {} as GpSample)
    const lat = turn * reach(p, turn < 0 ? -1 : 1)
    const f = onMag(track, s, lat, up)
    return [f.x, f.y, f.z]
  }
  const put = (p: P3, u: number, v: number, kind: number, k: number) =>
    sheet.vert(p[0], p[1], p[2], u, v, kind, clamp(k, 0, 1))
  /** Rows that face the left of the way they run, or the right. */
  const lay = (rows: number[][], flip: boolean) => {
    sheet.grid(flip ? rows.map((r) => [...r].reverse()) : rows)
    sheet.cut()
  }
  // Farthest first, because water hides nothing by itself. Inside you look
  // ahead, so that is from its end back to its beginning.
  // It goes on a little at both ends, under the lip.
  const [IN, OUT] = [SHUT - 1.8, OPEN + 1.8]
  const cuts = stations(IN, OUT, 31)
  // The hollow, which is also the road.
  const ROUND = BARREL_PANES
  const ring = (s: number) =>
    Array.from({ length: ROUND + 1 }, (_, i) => {
      const turn = (i / ROUND) * 2 - 1
      // The lip comes down on the left, and froths all the way.
      const sway = turn + 0.24 + noise2(s * 0.06, 3) * 0.05 - 0.025
      const land =
        Math.exp(-((sway / 0.075) ** 2)) * (0.3 + 0.4 * noise2(s * 0.16, 9))
      const seam = ease(0.9, 1, Math.abs(turn)) * 0.3
      const white = Math.max(land, seam)
      return put(at(s, turn, 0), s, turn * Math.PI, FLOW.barrel, white)
    })
  // What lies outside of the closed part comes first of all, or it would be
  // painted over the wall that you are in.
  const mouth = shell(sheet, stage)
  let first = ring(OUT)
  for (let c = cuts.length - 2; c >= 0; c--) {
    const list = stations(cuts[c], cuts[c + 1], 2.2)
      .reverse()
      .slice(1)
    const rows = [first, ...list.map(ring)]
    first = rows[rows.length - 1]
    lay(rows, true)
  }
  mouth()
  apron(sheet, stage)
}

/** Rows in the order that is right for whoever comes from the ship. */
function farFirst(sheet: Sheet, rows: number[][], flip = false) {
  const way = flip ? rows.map((r) => [...r].reverse()) : rows
  for (let j = way.length - 2; j >= 0; j--) sheet.grid([way[j], way[j + 1]])
  sheet.cut()
}

/** The cuts through its outside: closer together where it changes quickly. */
const slices = () => [
  ...stations(RISE, SHUT, 1.3),
  ...stations(SHUT + 2.8, OPEN - 2.8, 2.8),
  ...stations(OPEN, FALL, 1.3),
]

/**
 * All of it that you see from outside. Returns what draws the mouth where you
 * go in, which stands before the hollow for whoever comes from the ship.
 */
function shell(sheet: Sheet, stage: Stage) {
  const { track } = stage
  const put = (list: readonly Spot[], s: number, kind: number) =>
    list.map(({ p, k, v }) => sheet.vert(...p, s, v, kind, k))
  const all = slices().map((s) => {
    const c = crossing(track, s)
    const landed = s > SHUT && s < OPEN
    return {
      s,
      face: landed ? [] : put(c.face, s, FLOW.barrel),
      roof: landed ? [] : put(c.roof, s, FLOW.barrel),
      back: put(landed ? c.back.slice(LIP) : c.back, s, FLOW.swell),
      rain: c.rain.length
        ? c.rain.map(({ p, k, v }) =>
            sheet.vert(...p, v * 9 + s * 3, s * 5, FLOW.fall, k),
          )
        : [],
    }
  })
  type Part = (typeof all)[number]
  const lay = (list: readonly Part[]) => {
    for (const key of ['face', 'roof', 'back'] as const) {
      const rows = list.map((c) => c[key])
      // The lip ends where it lands, so two rows may differ in length.
      for (let j = rows.length - 2; j >= 0; j--) {
        const n = Math.min(rows[j].length, rows[j + 1].length)
        if (n) sheet.grid([rows[j].slice(-n), rows[j + 1].slice(-n)])
      }
      sheet.cut()
    }
    const rain = list.map((c) => c.rain).filter((c) => c.length)
    if (rain.length > 1) farFirst(sheet, rain)
  }
  const cut = (s0: number, s1: number) =>
    all.filter((c) => c.s >= s0 - 1e-3 && c.s <= s1 + 1e-3)
  const between = (s0: number, s1: number) => {
    const list = cut(s0, s1)
    const more = all[all.indexOf(list[list.length - 1]) + 1]
    return more ? [...list, more] : list
  }
  // Where the lip lands, all is white.
  const foot = (s0: number, s1: number) => {
    const list = stations(s0, s1 + 0.2, 1.3)
    for (let i = list.length - 1; i > 0; i -= 24)
      farFirst(
        sheet,
        list
          .slice(Math.max(0, i - 24), i + 1)
          .map((s) => put(roller(track, s), s, FLOW.swell)),
        true,
      )
  }
  const [A, B] = [SHUT + 1.3 * 4, SHUT + 1.3 * 144]
  const cuts = stations(SHUT + 1, OPEN - 1, 34)
  for (let c = cuts.length - 2; c >= 0; c--) lay(between(cuts[c], cuts[c + 1]))
  foot(A, B)
  // The way out lies behind the bend, so the wall must cover it.
  floor(sheet, stage, PIPE1, OPEN)
  lay(cut(OPEN - 1, FALL))
  foot(B, OPEN + 14)
  return () => {
    foot(SHUT - 20, A)
    floor(sheet, stage, PIPE0, SHUT)
    lay(between(RISE, SHUT))
  }
}

/**
 * The road where the pipe is open, from its mouth `s0` to `s1`, and the slope
 * from there down to the harbor.
 */
function floor(sheet: Sheet, stage: Stage, s0: number, s1: number) {
  const { track } = stage
  const list = stations(Math.min(s0, s1), Math.max(s0, s1) + 0.01, 1.6)
  const rows = list.map((s) => {
    const p = sampleAt(track, s, {} as GpSample)
    const wide = reach(p, 1)
    const h = Math.hypot(p.nx, p.nz) || 1
    const left = Math.min(8, reach(p, -1))
    const inside = Math.abs(s - s0)
    const torn = 1 - ease(0, 20, inside)
    const row: number[] = []
    const vert = (at: P3, lat: number, white: number) =>
      row.push(
        sheet.vert(
          ...at,
          s,
          p.pipe ? lat / p.pipe : lat / 30,
          FLOW.barrel,
          clamp(white, 0, 1),
        ),
      )
    // Down to the sea, round like the shoulder of a swell.
    const e = onMag(track, s, -left, 0)
    const N = 9
    for (let i = 0; i < N; i++) {
      const u = 1 - i / N
      const out = u * (13 + 4 * noise2(s * 0.12, 3))
      const fall = (0.5 + 0.5 * Math.cos(Math.PI * u)) ** 0.9
      vert(
        [
          e.x + (p.nx / h) * out,
          -0.6 + (e.y + 0.6) * fall + (noise2(s * 0.3, i) - 0.5) * 0.5 * u,
          e.z + (p.nz / h) * out,
        ],
        -left - out,
        0.24 + 0.4 * noise2(s * 0.23, out * 0.35) * (1 - u * 0.4),
      )
    }
    const M = 26
    for (let i = 0; i <= M; i++) {
      const lat = -left + ((left + wide) * i) / M
      const f = onMag(track, s, lat, 0)
      const land = 1 - ease(-8, -4.4, lat)
      const patch = noise2(s * 0.21, lat * 0.3)
      vert(
        [f.x, f.y, f.z],
        lat,
        torn * (0.24 + 0.36 * patch) + 0.34 * land * (0.5 + patch),
      )
    }
    return row
  })
  farFirst(sheet, rows)
}

/** The swell that lifts whoever comes off the bow, and the wash on the sand. */
function apron(sheet: Sheet, stage: Stage) {
  const p = stage.sample(PIPE0)
  const h = Math.hypot(p.tx, p.tz) || 1
  const [fx, fz] = [p.tx / h, p.tz / h]
  const rows = [
    [-26, -0.4, 0],
    [-20, 0.1, 0.1],
    [-14, 0.8, 0.22],
    [-9, 1.6, 0.34],
    [-3.5, p.y - 0.35, 0.5],
    [0.6, p.y - 0.03, 0.62],
  ].map(([ahead, y, k]) =>
    Array.from({ length: 21 }, (_, i) => {
      const wide = 10.5 + Math.max(0, -ahead) * 0.45
      const lat = ((i / 20) * 2 - 1) * wide
      const edge = Math.abs(lat) / wide
      const low = y * (1 - ease(0.62, 1, edge)) - ease(0.62, 1, edge) * 0.5
      return sheet.vert(
        p.x + fx * ahead - p.nx * lat,
        low + (noise2(lat * 0.3, ahead) - 0.5) * 0.3,
        p.z + fz * ahead - p.nz * lat,
        ahead,
        lat,
        FLOW.swell,
        k * (0.6 + 0.8 * noise2(lat * 0.4, ahead * 0.2)),
      )
    }),
  )
  sheet.grid(rows)
  sheet.cut()
}

/** Kelp and fish in the wall of the wave: you see them through the water. */
export function* inTheWave(stage: Stage) {
  const { track } = stage
  for (let i = 0, s = PIPE0 + 30; s < PIPE1 - 34; s += 7.5, i++) {
    const turn = [0.42, -0.55, 0.66, 0.3, -0.72, 0.52][i % 6]
    const p = stage.sample(s)
    const lat = turn * reach(p, 1)
    const [near] = stage.plot.at(s)
    if (i % 3 === 0) kelp(stage, near, s, lat, i)
    else
      for (let k = 0; k < 5; k++) {
        const f = onMag(
          track,
          s + hash(i + k) * 6,
          lat + k * 1.4,
          -1.5 - hash(k) * 0.8,
        )
        fish(near, f, i * 5 + k)
      }
  }
  yield 'kelp'
  secret(stage)
  yield* froth(stage)
}

/**
 * The secret of the course: on the roof of the wave, where only those come who
 * drive upside down, somebody has kept a place for a nap.
 */
function secret(stage: Stage) {
  const { track } = stage
  const s0 = PIPE0 + 128
  const roof = Math.PI * BARREL
  const [near] = stage.plot.at(s0 + 8)
  near.kind = MAT.foam
  near.glow = 0.25
  const text = (words: string, d: number, high: number, wide: number) => {
    for (const line of strokes(words))
      pipe(
        near,
        '#ffffff',
        line.map(([x, y]): P3 => {
          const f = onMag(track, s0 + d + y * high, roof + x * wide, 0.06)
          return [f.x, f.y, f.z]
        }),
        0.13,
        7,
      )
  }
  text('RESERVED', 0, 3.4, 2)
  text('FOR JOJO', 5, 3.4, 2)
  near.glow = 0
  // Her basket, with a cushion. It is not empty for long.
  const f = onMag(track, s0 + 14, roof, 0)
  const from = near.pos.length
  near.kind = MAT.straw
  const rim: [number, number][] = [
    [0, 0.06],
    [1.3, 0.06],
    [1.62, 0.3],
    [1.72, 0.66],
    [1.56, 0.8],
    [1.44, 0.62],
    [1.3, 0.36],
  ]
  lathe(near, (j) => (j % 2 ? '#b9843f' : '#d9a85e'), 0, 0, 0, rim, 36)
  near.kind = MAT.fabric
  near.lump('#ff5f86', 0, 0.42, 0, 1.3, 0.24, 1.3, 4, 3)
  near.kind = MAT.plain
  near.rework(from, (v) => {
    const [x, y, z] = [v.x, v.y, -v.z]
    v.set(
      f.x + f.rx * x + f.ux * y + f.fx * z,
      f.y + f.ry * x + f.uy * y + f.fy * z,
      f.z + f.rz * x + f.uz * y + f.fz * z,
    )
  })
}

const FOAM = ['#f4fbfd', '#e3f3f8', '#ffffff', '#d3eaf2']
/** Four heaps of foam. Hundreds of them stand along the wave. */
const HEAPS = [0, 1, 2, 3].map((seed): Model => ({
  key: `foam ${seed}`,
  size: 1.2,
  hues: ['#ffffff'],
  reach: [16, 45, 130, Infinity],
  draw(b, level) {
    b.kind = MAT.foam
    b.slot = 1
    // White water glows with all the light inside it.
    b.glow = 0.34
    const [n, fine] = [
      [26, 2],
      [16, 1],
      [8, 0],
      [3, 0],
    ][level]
    b.crisp = level > 0
    // Low and ragged: bubbles on bubbles, or it would be a boulder.
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + seed * 1.3
      const out = Math.sqrt((i + 0.4) / n) * 0.95
      const k = (1.2 - out) * 0.42 + hash(i * 3 + seed) * 0.13
      const wide = level > 1 ? k * 1.6 : k
      const y = (1 - out * out) * 0.5 * (0.5 + hash(i + seed * 7) * 0.7)
      const [x, z] = [Math.cos(a) * out, Math.sin(a) * out]
      b.lump('#ffffff', x, y, z, wide, wide * 0.8, wide, i + seed, fine)
    }
    b.glow = 0
    b.crisp = false
    b.kind = MAT.plain
  },
}))

/** Heaps of foam: along the crest, where the lip lands, and at both ends. */
function* froth(stage: Stage) {
  const { track } = stage
  const heap = (s: number, [x, y, z]: P3, r: number, seed: number) => {
    const w = r * (0.9 + hash(seed) * 0.5)
    const h = r * (0.62 + hash(seed * 3) * 0.3)
    const at = {
      x,
      y,
      z,
      turn: seed * 1.9,
      size: [w, h, r] as const,
      hues: [FOAM[seed % 4]],
    }
    for (const b of stage.plot.at(Math.min(PIPE1 - 1, s)))
      b.stamp(HEAPS[seed % 4], at)
  }
  const on = (s: number, turn: number, up: number): P3 => {
    const p = stage.sample(s)
    const lat = turn * reach(p, turn < 0 ? -1 : 1)
    const f = onMag(track, s, lat, up)
    return [f.x, f.y, f.z]
  }
  // Outside, the foot of the falling water boils.
  for (let s = SHUT - 14, i = 0; s < OPEN + 7; s += 0.9, i++) {
    const list = roller(track, s)
    const u = hash(i * 1.7)
    const { p } = list[2 + Math.floor(u * (list.length - 4))]
    heap(s, p, (0.95 - u * 0.4) * (0.4 + hash(i * 5) * 0.75), i)
  }
  yield 'boil'
  for (let i = 0; i < 40; i++) {
    const side = i % 2 ? 1 : -1
    const p = stage.sample(PIPE1 + hash(i) * 12 - 4)
    const lat = side * (10.5 + hash(i * 3) * 12)
    const r = 0.35 + hash(i * 7) * 0.8
    const [x, z] = [p.x - p.nx * lat, p.z - p.nz * lat]
    heap(
      PIPE1 - 2,
      [x, Math.max(0.1, stage.land.height(x, z) + 0.1), z],
      r,
      i + 600,
    )
  }
  yield 'ends'
}

/**
 * Water does not hide what is behind it, so the outside of the wave would be
 * painted over its hollow, and its far side over its near one. These sheets
 * do hide: they lie just behind the water, face the same way, and have no
 * colour.
 */
export function veil(track: Stage['track'], b: Bag, home: P3) {
  const c = ink('#ffffff')
  const vert = ([x, y, z]: P3) =>
    b.vert(x - home[0], y - home[1], z - home[2], c)
  const lay = (rows: number[][]) => {
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i + 1 < rows[j].length; i++)
        b.quad(rows[j][i], rows[j][i + 1], rows[j + 1][i], rows[j + 1][i + 1])
  }
  // Inside, the lip.
  lay(
    stations(SHUT, OPEN, 4).map((s) =>
      Array.from({ length: 15 }, (_, i) => {
        const p = sampleAt(track, s, {} as GpSample)
        const turn = -1 + (i / 14) * 0.98
        const f = onMag(track, s, turn * reach(p, -1), -0.55)
        return vert([f.x, f.y, f.z])
      }),
    ),
  )
  // Outside, all of it, cut where the water itself is cut.
  lay(
    slices()
      .filter((s) => s > RISE + 6 && s < FALL - 2)
      .map((s) =>
        crossing(track, s, 0.4)
          .back.slice(LIP)
          .map(({ p }) => vert([p[0], p[1] - 0.12, p[2]])),
      ),
  )
}

function kelp(stage: Stage, b: Bag, s: number, lat: number, seed: number) {
  const { track } = stage
  const c = ink('#8f7a24')
  const leaf = ['#a08a2a', '#7d6d1e', '#b59b38']
  b.kind = MAT.gloss
  b.crisp = true
  for (let j = 0; j < 3; j++) {
    let old: P3 | null = null
    for (let i = 0; i <= 14; i++) {
      const f = onMag(
        track,
        s + j * 1.7 + Math.sin(i * 0.6 + seed) * 0.7,
        lat + (i - 7) * 1.1,
        -1.4 - 0.4 * Math.sin(i * 0.5 + j),
      )
      const p: P3 = [f.x, f.y, f.z]
      if (old) b.tube(c, ...old, 0.07, ...p, 0.07, 4, false)
      if (i % 2)
        b.lump(
          leaf[(i + j) % 3],
          p[0] + f.fx * 0.6,
          p[1] + f.fy * 0.6 + 0.1,
          p[2] + f.fz * 0.6,
          0.24 + Math.abs(f.fx) * 0.7,
          0.16,
          0.24 + Math.abs(f.fz) * 0.7,
          i + seed,
          0,
        )
      old = p
    }
  }
  b.crisp = false
  b.kind = MAT.plain
}

function fish(b: Bag, f: ReturnType<typeof onMag>, seed: number) {
  const c = ['#ff7a1f', '#ff9a35', '#ffd24a', '#4a7de0'][seed % 4]
  const from = b.pos.length
  b.kind = MAT.gloss
  ball(b, c, 0, 0, 0, 0.42, 0.3, 10, 7)
  b.cone(c, 0, -0.18, 0.62, 0.32, 0.5, 4)
  b.kind = MAT.plain
  b.rework(from, (v) => {
    const [x, y, z] = [v.x * 0.45, v.y, v.z * 1.3]
    v.set(
      f.x + f.rx * y + f.ux * x + f.fx * -z,
      f.y + f.ry * y + f.uy * x + f.fy * -z,
      f.z + f.rz * y + f.uz * x + f.fz * -z,
    )
  })
}
