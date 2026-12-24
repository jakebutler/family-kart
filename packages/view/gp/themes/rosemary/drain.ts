// The drain: a rusty pipe that a kart can drive all the way round, and the
// concrete that leads to it.
import type { Color } from 'three'
import type { GpMag } from '../../../../gp/rides/types'
import { blankFrame, frameOf, sampleAt as sampleTo } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { onMag } from '../../mag'
import { type Bag, ease, hash, ink, KIND, noise2 } from '../../mesh'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { pick, put, sampleAt } from '../../course'
import { FLOW, type Sheet } from '../../water'
import { face, halo, prop } from './draw'
import { earth } from './ground'
import { R } from './layout'
import { STONE } from './jungle'
import { BULBS, rubberDuck } from './models'
import { CONCRETE, CREAM, GOLD, RED, ROYAL } from './palette'
import { words } from './room'

const { sin, cos, PI, abs, max } = Math
const [S0, S1] = R.pipe
const RAD = 7.4
/** Where daylight falls in through a grating: stations from the mouth. */
export const GRATES = [828, 862, 896, 924] as const

const SLIME = ['#66783f', '#718446', '#5b6d3a']

const [A0, A1] = [ink('#ffffff').clone(), ink('#ffffff').clone()]
const FR = blankFrame()
/** How far up the wall it is wet: 0 is the floor, 1 the top. */
const FLOOR = 0.22
const TONES = {
  dark: ink('#5d3420').clone(),
  rust: ink('#a8623a').clone(),
  fire: ink('#cf8748').clone(),
  lime: ink('#cdbfa4').clone(),
  slime: ink('#6c8437').clone(),
  algae: ink('#a3b84a').clone(),
  mud: ink('#3b352a').clone(),
  tin: ink('#8d8a86').clone(),
}

/** Rust that ran down for forty years, and a green line where the water was. */
function wallTone(s: number, lat: number, g: number, out: Color) {
  // It runs on over the floor without a seam, and meets itself at the top.
  const half = 0.5 * ease(0.78, 1, g)
  const stain2 = (a: number, k: number, o = 0) => {
    const n = noise2(a, lat * k + o)
    return half ? n + (noise2(a, -lat * k + o) - n) * half : n
  }
  const broad = stain2(s * 0.09, 0.35)
  const fine = stain2(s * 0.8, 0.9)
  out.copy(TONES.dark).lerp(TONES.rust, 0.25 + broad * 0.75)
  out.lerp(TONES.fire, ease(0.55, 0.9, fine) * 0.55)
  // Bare zinc that nothing has eaten yet, in islands.
  out.lerp(TONES.tin, ease(0.66, 0.74, stain2(s * 0.16 + 9, 0.3)) * 0.8)
  // Streaks from the top toward the floor: narrow along, long around.
  const run = stain2(s * 1.5, 0.13)
  out.lerp(TONES.dark, ease(0.6, 0.8, run) * 0.7)
  const drip = stain2(s * 1.1 + 50, 0.1, 7)
  out.lerp(TONES.lime, ease(0.72, 0.86, drip) * 0.6 * ease(0.2, 0.5, g))
  // Under the line it is wet: mud, iron worn bare in the middle, and somebody's
  // garden in tufts along the edge.
  const line = FLOOR + 0.05 * sin(s * 0.3) + 0.05 * (fine - 0.5)
  const wet = 1 - ease(line - 0.03, line + 0.015, g)
  const silt = noise2(s * 0.42, lat * 0.6 + 20)
  out.lerp(TONES.mud, wet * (0.45 + 0.5 * silt))
  out.lerp(
    TONES.tin,
    wet * ease(0.6, 0.75, noise2(s * 0.3 + 70, lat * 0.9)) * 0.4,
  )
  const tuft = noise2(s * 0.55, lat * 1.1 + 40) + (g / line - 0.8) * 0.55
  out.lerp(TONES.slime, wet * ease(0.5, 0.68, tuft) * 0.8)
  const edge = Math.max(0, 1 - abs(g - line) / 0.022)
  return out.lerp(TONES.algae, edge * 0.8)
}

/** Half the way round at a station, to one side: less where it opens. */
const halfAt = (p: GpSample, side: number) =>
  Math.min(p.pipe ? PI * abs(p.pipe) : Infinity, reach(p, side))

/** A pipe of corrugated iron, as one sees it from within. */
export function iron(stage: Stage, ride: GpMag): true {
  const { track, plot } = stage
  const q: GpSample[] = [{} as GpSample, {} as GpSample]
  const WAVE = 1.5
  const inHole = (s: number, g: number) =>
    g > 0.86 && GRATES.some((at) => abs(s - at) < 3.3)
  for (const level of [0, 1]) {
    const far = level === 1
    const step = far ? 3 : WAVE / 4
    const cols = far ? 20 : 56
    const row = (s: number, bag: Bag, i: number) => {
      const p = sampleTo(track, s, q[i % 2])
      const [l, r] = [halfAt(p, -1), halfAt(p, 1)]
      const wave = far ? 0.5 : 0.5 + 0.5 * cos((s / WAVE) * PI * 2)
      return Array.from({ length: cols + 1 }, (_, k) => {
        const lat = -l + ((l + r) * k) / cols
        const g = abs(lat) / (PI * RAD)
        // The floor has been worn smooth by water.
        const deep = 0.24 * ease(0.03, 0.12, g)
        const f = frameOf(p, lat, -deep * (1 - wave), FR)
        const tone = wallTone(s, lat, g, A0)
        // Light finds its way in at the gratings and at the end.
        let day = 0
        for (const at of GRATES)
          day = max(day, 1 - Math.hypot(s - at, (1 - g) * 16) / 13)
        bag.glow = max(0.07, day * 0.34)
        return {
          v: bag.vert(f.x, f.y, f.z, tone, 0.62 + 0.38 * wave),
          lat,
          g,
        }
      })
    }
    for (let s = ride.s0, i = 0; s < ride.s1 - 1e-6; s += step, i++) {
      const [bag] = [plot.at(s)[level]]
      bag.home()
      for (const wet of [true, false]) {
        bag.kind = wet ? KIND.wet : KIND.dirt
        const a = row(s, bag, 0)
        const b = row(Math.min(ride.s1, s + step), bag, 1)
        for (let k = 0; k < cols; k++) {
          const g = (a[k].g + a[k + 1].g) / 2
          if (g < FLOOR - 0.03 !== wet || inHole(s + step / 2, g)) continue
          bag.quad(a[k].v, a[k + 1].v, b[k].v, b[k + 1].v)
        }
      }
      bag.glow = 0
    }
    // The sky over the gratings.
    for (const at of GRATES) {
      const bag = plot.at(at)[level]
      bag.kind = KIND.bulb
      bag.glow = 1
      const c = ink('#d8f0fa')
      // Bent like the pipe: a flat pane would hang down into it.
      const rib = (u: number) =>
        [-3.4, 3.4].map((ds) => {
          const f = onMag(track, at + ds, u * PI * RAD, -0.6)
          return bag.vert(f.x, f.y, f.z, c)
        })
      const v = Array.from({ length: 7 }, (_, k) => rib(0.84 + (0.32 * k) / 6))
      for (let k = 0; k < 6; k++) {
        bag.sheet(v[k][0], v[k + 1][0], v[k][1])
        bag.sheet(v[k + 1][0], v[k + 1][1], v[k][1])
      }
      bag.glow = 0
    }
    // Flanges, where one length was bolted to the next.
    for (let s = ride.s0 + 9; s < ride.s1 - 6; s += 13.5) {
      if (GRATES.some((at) => abs(at - s) < 4)) continue
      const bag = plot.at(s)[level]
      bag.kind = KIND.dirt
      const n = far ? 20 : 48
      const profile: [number, number, number][] = [
        [-0.5, -0.24, 0.5],
        [-0.42, 0.1, 0.9],
        [0.42, 0.1, 1],
        [0.5, -0.24, 0.5],
      ]
      const ringAt = (k: number, [ds, up, shade]: [number, number, number]) => {
        const p = sampleTo(track, s + ds, q[0])
        const lat = PI * RAD * (-1 + (2 * k) / n)
        const f = frameOf(p, lat, up, FR)
        const tone = wallTone(s * 0.3, lat, abs(lat) / (PI * RAD), A1)
        return bag.vert(f.x, f.y, f.z, tone.lerp(TONES.dark, 0.35), shade)
      }
      for (let j = 0; j + 1 < profile.length; j++) {
        const a = Array.from({ length: n + 1 }, (_, k) => ringAt(k, profile[j]))
        const b = Array.from({ length: n + 1 }, (_, k) =>
          ringAt(k, profile[j + 1]),
        )
        for (let k = 0; k < n; k++) bag.quad(a[k], a[k + 1], b[k], b[k + 1])
      }
      if (far) continue
      for (let k = 0; k < 22; k++) {
        const lat = PI * RAD * (-1 + (2 * (k + 0.5)) / 22)
        if (abs(lat) < 2.4) continue
        const f = onMag(track, s, lat, 0.08)
        ball(bag, '#8a5a3a', f.x, f.y, f.z, 0.17, undefined, 8, 5)
      }
    }
    // Its own cut edges, where it opens.
    for (const end of [ride.s0, ride.s1]) {
      const p = sampleTo(track, end, q[0])
      const [l, r] = [halfAt(p, -1), halfAt(p, 1)]
      const n = far ? 14 : 40
      const bag = plot.at(end === ride.s0 ? end : end - 1)[level]
      bag.kind = KIND.dirt
      let old: number[] | null = null
      for (let k = 0; k <= n; k++) {
        const lat = -l + ((l + r) * k) / n
        const now = [0.02, -0.5].map((up) => {
          const f = frameOf(p, lat, up, FR)
          return bag.vert(f.x, f.y, f.z, ink('#8a5232'), up < 0 ? 0.7 : 1)
        })
        if (old) {
          bag.sheet(old[0], now[0], now[1])
          bag.sheet(old[0], now[1], old[1])
        }
        old = now
      }
      bag.kind = KIND.plain
    }
  }
  return true
}

/** What is left of the storm runs along the bottom. */
export function trickle(sheet: Sheet, stage: Stage) {
  let rows: number[][] = []
  // Broad bends and soft edges, lying on the iron and not above it.
  for (let s = S0 - 1; s <= S1; s += 0.8) {
    const mid = 0.7 * sin(s * 0.21) + 0.45 * sin(s * 0.53)
    const row: number[] = []
    for (let k = 0; k <= 8; k++) {
      const u = (k / 8) * 2 - 1
      const wide =
        1.5 +
        0.35 * sin(s * 0.33 + 1) +
        0.7 * noise2(s * 0.24, u < 0 ? 3 : 11) +
        0.12 * noise2(s * 1.1, u < 0 ? 30 : 50) +
        ease(S1 - 26, S1, s) * 2.4
      const f = onMag(
        stage.track,
        s,
        mid + u * wide,
        0.03 + 0.17 * (1 - u ** 4),
      )
      const foam =
        0.8 * ease(0.72, 1, abs(u)) * (0.4 + 0.6 * noise2(s * 0.7, u * 2 + 8)) +
        0.4 * max(0, noise2(s * 0.4, k * 0.6) - 0.6) * 2
      row.push(
        sheet.vert(
          f.x,
          f.y,
          f.z,
          s,
          u * wide,
          FLOW.creek,
          abs(u) === 1 ? -1 : Math.min(1, foam) - ease(S1 - 4, S1 + 1, s) * 1.6,
        ),
      )
    }
    rows.push(row)
    if (rows.length > 10) {
      sheet.grid(rows)
      sheet.cut()
      rows = rows.slice(-1)
    }
  }
  sheet.grid(rows)
  sheet.cut()
  // The same water on its way in, from the car park to the mouth.
  const o = { x: 0, y: 0, z: 0 }
  const wash: number[][] = []
  for (let s = 772; s <= S0; s += 1) {
    const p = sampleAt(stage.track, Math.min(s, S0 - 0.5))
    const mid = 0.7 * sin(s * 0.21) + 0.45 * sin(s * 0.53)
    // It wells up from a crack, and is a brook by the time it reaches the iron.
    const wide =
      (1 + 0.4 * sin(s * 0.33 + 1) + 0.8 * noise2(s * 0.24, 3)) *
      ease(772, 786, s) ** 0.6
    wash.push(
      Array.from({ length: 7 }, (_, k) => {
        const u = (k / 6) * 2 - 1
        put(p, mid + u * wide, 0.02 + 0.07 * (1 - u ** 4), o)
        const foam = 0.7 * max(0, abs(u) - 0.55) + 0.3 * noise2(s * 0.4, k)
        const thin = abs(u) === 1 ? 1.6 : 1.4 * (1 - ease(772, 783, s))
        return sheet.vert(o.x, o.y, o.z, s, u * wide, FLOW.creek, foam - thin)
      }),
    )
  }
  sheet.grid(wash)
  sheet.cut()
  // Shafts of daylight below the gratings, two that cross.
  for (const s of GRATES)
    for (const [along, across] of [
      [3, 0],
      [0, 2.8],
      [2.4, 2.2],
    ]) {
      const f = onMag(stage.track, s, 0)
      const ray = (k: number, y: number, wide: number, u: number, a: number) =>
        sheet.vert(
          f.x + (f.fx * along + f.rx * across) * k * wide,
          f.y + y,
          f.z + (f.fz * along + f.rz * across) * k * wide,
          u,
          s + k * 3,
          FLOW.shaft,
          a,
        )
      sheet.grid([
        [ray(-1, 2 * RAD - 0.4, 1, 0, 1), ray(1, 2 * RAD - 0.4, 1, 0, 1)],
        [ray(-1, 0.3, 1.5, 8, 0.12), ray(1, 0.3, 1.5, 8, 0.12)],
      ])
      sheet.cut()
    }
}

/** Draws on the wall of the pipe: +y points inward, +z back to the drivers. */
function onWall(
  stage: Stage,
  s: number,
  lat: number,
  draw: (b: Bag, far: boolean) => void,
  scale = 1,
) {
  const f = onMag(stage.track, s, lat)
  stage.plot.at(s).forEach((b, level) => {
    b.home()
    const from = b.pos.length
    draw(b, level === 1)
    b.rework(from, (v) => {
      const [x, y, z] = [v.x * scale, v.y * scale, v.z * scale]
      v.set(
        f.x + f.rx * x + f.ux * y - f.fx * z,
        f.y + f.ry * x + f.uy * y - f.fy * z,
        f.z + f.rz * x + f.uz * y - f.fz * z,
      )
    })
    b.kind = KIND.plain
    b.glow = 0
  })
}

const TOP = PI * RAD

function gratings(stage: Stage) {
  for (const s of GRATES)
    onWall(stage, s, TOP - 0.01, (b, far) => {
      b.kind = KIND.steel
      const c = '#3f444b'
      for (let k = -3; k <= 3; k++) b.box(c, k * 0.92, 0.32, 0, 0.3, 0.42, 6.6)
      for (const z of [-3.2, -1.1, 1.1, 3.2])
        b.box(c, 0, 0.4, z, 6.4, 0.34, 0.34)
      if (far) return
      for (const x of [-3.1, 3.1])
        for (const z of [-3.2, 3.2])
          ball(b, '#8a6a4a', x, 0.62, z, 0.2, undefined, 8, 5)
      // What fell through and stayed.
      b.kind = KIND.foliage
      for (let k = 0; k < 9; k++) {
        const x = -2.8 + k * 0.7
        b.box(
          pick(SLIME, k),
          x,
          0.8 + hash(k + s) * 0.6,
          -2.4 + hash(k * 3 + s) * 4.6,
          0.09,
          1 + hash(k * 7) * 1.6,
          0.05,
          {
            z: (hash(k * 5) - 0.5) * 0.5,
          },
        )
      }
    })
}

/** Holes in the wall. Somebody is at home. */
function holes(stage: Stage) {
  const spots: [number, number, number][] = [
    [816, 12.5, 2.1],
    [838, -13, 1.8],
    [872, 14, 2.2],
    [884, -11.5, 1.6],
    [908, 11, 1.9],
    [932, -14, 2],
  ]
  spots.forEach(([s, lat, r], i) =>
    onWall(stage, s, lat, (b, far) => {
      const n = far ? 10 : 28
      b.kind = KIND.metal
      lathe(
        b,
        (_r, k) => (k % 5 ? '#7a4a30' : '#9a5a34'),
        0,
        -0.3,
        0,
        [
          [r * 1.24, 0],
          [r * 1.24, 0.9],
          [r * 1.05, 1.05],
          [r, 0.9],
          [r, 0.42],
        ],
        n,
      )
      b.kind = KIND.plain
      lathe(
        b,
        '#14100e',
        0,
        0.1,
        0,
        [
          [r * 1.02, 0],
          [0, 0.02],
        ],
        n,
      )
      // Eyes that were there first.
      b.glow = 0.9
      b.kind = KIND.bulb
      b.phase = 0.62 + hash(i) * 0.3
      for (const x of [-0.36, 0.36])
        ball(
          b,
          i % 2 ? '#ffe27a' : '#b8ff9a',
          x * r * 0.6,
          0.55,
          -0.1,
          0.3,
          undefined,
          far ? 5 : 12,
          far ? 4 : 8,
        )
      b.glow = 0
      b.kind = KIND.gloss
      for (const x of [-0.36, 0.36])
        ball(b, '#14100e', x * r * 0.6, 0.8, -0.1, 0.12, undefined, 8, 5)
      // A tongue of slime under the hole, down to the water.
      b.kind = KIND.wet
      const side = lat > 0 ? -1 : 1
      for (let k = 0; k < (far ? 2 : 5); k++)
        b.box(
          pick(SLIME, k + i),
          side * (r + 1.3 + k * 0.5),
          0.1,
          (k - 2) * 0.5,
          3 + hash(k + i) * 2.5,
          0.12,
          0.44,
        )
    }),
  )
}

/** Toadstools, a sock, a marble or two: what the rain brought. */
function finds(stage: Stage) {
  const caps = ['#ff7a5a', '#ffb84a', '#7fd6c4', '#c79af0']
  for (let i = 0; i < 16; i++) {
    const s = 812 + i * 8.1
    const lat = (i % 2 ? 1 : -1) * (8.6 + hash(i * 3.3) * 5)
    onWall(stage, s, lat, (b, far) => {
      for (let k = 0; k < (far ? 2 : 4); k++) {
        const [x, z] = [
          (hash(i + k * 5) - 0.5) * 2.4,
          (hash(i * 2 + k * 3) - 0.5) * 2.4,
        ]
        const h = 0.7 + hash(i * 7 + k) * 1.1
        const r = 0.34 + hash(i + k * 11) * 0.42
        b.kind = KIND.plain
        lathe(
          b,
          '#fff0d8',
          x,
          0,
          z,
          [
            [0.16, 0],
            [0.1, h * 0.6],
            [0.12, h],
          ],
          far ? 5 : 10,
        )
        // They glow, or nobody would find them.
        b.glow = 0.5
        b.kind = KIND.gloss
        lathe(
          b,
          caps[(i + k) % 4],
          x,
          h,
          z,
          [
            [0.1, -0.06],
            [r, -0.1],
            [r * 0.92, 0.12],
            [r * 0.5, 0.34],
            [0, 0.4],
          ],
          far ? 6 : 18,
        )
        b.glow = 0.7
        if (!far)
          for (let j = 0; j < 5; j++) {
            const a = j * 1.4
            ball(
              b,
              '#ffffff',
              x + sin(a) * r * 0.6,
              h + 0.22,
              z + cos(a) * r * 0.6,
              0.06,
              undefined,
              6,
              4,
            )
          }
        b.glow = 0
      }
    })
  }
  // One sock: see the boards in the stadium.
  onWall(stage, 856, -9.4, (b, far) => {
    b.kind = KIND.fabric
    pipe(
      b,
      RED,
      [
        [0, 0.5, 2.4],
        [0, 0.56, 0.8],
        [0.1, 0.5, -0.4],
        [0.9, 0.42, -1.2],
        [2.1, 0.4, -1.4],
      ],
      (u) => 0.72 - 0.16 * abs(u - 0.4),
      far ? 7 : 18,
    )
    if (far) return
    for (const z of [1.9, 1.2, 0.5]) b.box(CREAM, 0, 1.18, z, 1.0, 0.1, 0.3)
    ball(b, CREAM, 2.2, 0.42, -1.4, 0.6, undefined, 14, 8)
  })
  const marbles: [number, number, string][] = [
    [823, 9.4, '#ff5a4d'],
    [868, 8.8, '#46b4ff'],
    [902, -9.2, '#9be36a'],
    [916, 9.8, '#ffc531'],
  ]
  for (const [s, lat, tone] of marbles)
    onWall(stage, s, lat, (b, far) => {
      b.kind = KIND.glass
      b.phase = 0
      ball(
        b,
        (r, k) => ((k + r * 2) % 9 < 2 ? '#ffffff' : tone),
        0,
        0.9,
        0,
        0.95,
        undefined,
        far ? 8 : 26,
        far ? 5 : 16,
      )
    })
  // Paint that was wet in 1987.
  const paint: [number, number, string, string][] = [
    [822, -9.5, 'ECHO!', '#ffd24a'],
    [842, 10, 'ECHO!', '#ffb84a'],
    [880, 10.5, 'MIND THE DUCK', '#7fd6c4'],
    [912, -10.5, 'NEARLY OUT', '#ff9ad0'],
  ]
  for (const [s, lat, text, tone] of paint)
    onWall(stage, s, lat, (b, far) => {
      if (far) return
      b.glow = 0.3
      const from = b.pos.length
      words(b, text, 0, 0, 0, 1.7, tone, 0.05)
      // They lie along the wall, to be read on the way past.
      const side = lat > 0 ? 1 : -1
      b.rework(from, (v) =>
        v.set(side * (v.y - 0.8), 0.12 + v.z * 0.2, side * v.x),
      )
      b.glow = 0
    })
}

type Point = [number, number]
/** One stroke of a fat brush on the wall: x along the pipe, y up. */
function brush(b: Bag, color: string, path: Point[], w = 0.22, up = 0.1) {
  const c = ink(color)
  let old: number[] | null = null
  for (let i = 0; i < path.length; i++) {
    const [p, q] = [
      path[Math.max(0, i - 1)],
      path[Math.min(path.length - 1, i + 1)],
    ]
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    const [nx, ny] = [-(q[1] - p[1]) / long, (q[0] - p[0]) / long]
    const [x, y] = path[i]
    const now = [w, -w].map((o) => b.vert(x + nx * o, y + ny * o, up, c))
    if (old) {
      b.sheet(old[0], now[0], now[1])
      b.sheet(old[0], now[1], old[1])
    }
    old = now
  }
}
const loop = (x: number, y: number, r: number, k = 1, n = 28): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * PI * 2
    return [x + cos(a) * r, y + sin(a) * r * k]
  })

const [PINK, BLUE, LEMON, MINT, WHITE, ORANGE] = [
  '#ff5fae',
  '#3fb6ff',
  '#ffe04a',
  '#4fe09a',
  '#ffffff',
  '#ff8a2e',
]
const ART: ((b: Bag) => void)[] = [
  // A kart, a driver and a great deal of smoke.
  (b) => {
    brush(
      b,
      PINK,
      [
        [-2.4, 0.6],
        [-2.4, 1.5],
        [-0.6, 1.6],
        [0.4, 0.95],
        [2.4, 0.8],
        [2.4, 0.4],
        [-2.4, 0.4],
        [-2.4, 0.9],
      ],
      0.16,
    )
    for (const x of [-1.6, 1.5]) {
      brush(b, WHITE, loop(x, 0.3, 0.55), 0.14)
      brush(b, WHITE, loop(x, 0.3, 0.14, 1, 10), 0.1)
    }
    brush(b, LEMON, loop(-1.2, 2.2, 0.55), 0.15)
    brush(
      b,
      BLUE,
      [
        [-1.7, 2.5],
        [-1.2, 2.9],
        [-0.7, 2.5],
      ],
      0.14,
    )
    for (let k = 0; k < 3; k++)
      brush(
        b,
        WHITE,
        loop(-3.3 - k * 0.95, 0.7 + k * 0.35, 0.36 + k * 0.12, 1, 14),
        0.1,
      )
  },
  // The sun, who has seen it all.
  (b) => {
    brush(b, LEMON, loop(0, 1.8, 1.1), 0.2)
    for (let k = 0; k < 11; k++) {
      const a = (k / 11) * PI * 2
      brush(
        b,
        ORANGE,
        [
          [cos(a) * 1.5, 1.8 + sin(a) * 1.5],
          [cos(a) * 2.2, 1.8 + sin(a) * 2.2],
        ],
        0.15,
      )
    }
    for (const x of [-0.4, 0.4])
      brush(b, WHITE, loop(x, 2.05, 0.1, 1.5, 8), 0.08)
    brush(
      b,
      WHITE,
      [
        [-0.5, 1.5],
        [-0.25, 1.3],
        [0.2, 1.28],
        [0.5, 1.5],
      ],
      0.09,
    )
  },
  // A dinosaur, or a dog. It depends on whom one asks.
  (b) => {
    brush(
      b,
      MINT,
      [
        [-3, 0.6],
        [-2, 1.1],
        [-1.4, 2],
        [-0.2, 2.2],
        [0.6, 2],
        [1, 2.9],
        [1.7, 3.3],
        [2.6, 3.1],
        [2.7, 2.6],
        [1.8, 2.4],
        [1.7, 1.4],
        [1.3, 0.9],
        [1.3, 0.1],
        [0.8, 0.1],
        [0.7, 0.8],
        [-0.7, 0.8],
        [-0.8, 0.1],
        [-1.3, 0.1],
        [-1.5, 0.8],
        [-3, 0.6],
      ],
      0.16,
    )
    brush(b, WHITE, loop(2, 2.95, 0.1, 1, 8), 0.08)
    for (let k = 0; k < 5; k++)
      brush(
        b,
        PINK,
        [
          [-1.5 + k * 0.52, 2.3],
          [-1.24 + k * 0.52, 2.8],
          [-1 + k * 0.52, 2.3],
        ],
        0.1,
      )
  },
  // Hearts and one star.
  (b) => {
    for (const [x, y, r, c] of [
      [-1.8, 1.4, 1, PINK],
      [1.7, 1.1, 0.7, ORANGE],
    ] as const)
      brush(
        b,
        c,
        Array.from({ length: 27 }, (_, k): Point => {
          const a = (k / 26) * PI * 2
          return [
            x + r * sin(a) ** 3,
            y +
              r *
                (0.8 * cos(a) -
                  0.32 * cos(2 * a) -
                  0.12 * cos(3 * a) -
                  0.05 * cos(4 * a)),
          ]
        }),
        0.17,
      )
    brush(
      b,
      BLUE,
      Array.from({ length: 11 }, (_, k): Point => {
        const a = PI / 2 + (k / 10) * PI * 2
        const r = k % 2 ? 0.5 : 1.15
        return [0.3 + cos(a) * r, 2.6 + sin(a) * r]
      }),
      0.14,
    )
  },
]

/** What three children paint when somebody leaves the cans lying about. */
function graffiti(stage: Stage) {
  const spots: [number, number, number][] = [
    [832, 7.4, 0],
    [851, -12.2, 1],
    [866, -7.2, 2],
    [890, 7.6, 3],
    [899, -7.4, 0],
    [907, 13.6, 1],
    [921, -12.4, 3],
    [929, 7.8, 2],
  ]
  for (const [s, lat, kind] of spots)
    onWall(stage, s, lat, (b) => {
      b.kind = KIND.gloss
      b.glow = 0.42
      const from = b.pos.length
      ART[kind](b)
      const side = lat > 0 ? 1 : -1
      b.rework(from, (v) => v.set(side * v.y, v.z, side * v.x))
      b.glow = 0
    })
}

/** A web between the ribs, for the spider at 848. */
function web(stage: Stage) {
  const f = onMag(stage.track, 851, 0)
  prop(stage, 851, f.x, f.y + RAD, f.z, stage.sample(851).yaw, (b, far) => {
    b.kind = KIND.plain
    b.glow = 0.35
    const c = '#e8f2f6'
    const n = 13
    const at = (k: number, r: number) => {
      // It hangs in the upper half only, with a hole for karts.
      const a = PI * (0.06 + (k / (n - 1)) * 0.88)
      return [cos(a) * r, sin(a) * r, 0] as const
    }
    for (let k = 0; k < n; k++) {
      const [x0, y0] = at(k, 7.3)
      const [x1, y1] = at(k, 3.1)
      b.tube(c, x0, y0, 0, 0.035, x1, y1, 0, 0.028, 4)
    }
    for (let r = 3.1; r < 7.2; r += far ? 1.4 : 0.62)
      for (let k = 0; k + 1 < n; k++) {
        const [x0, y0] = at(k, r)
        const [x1, y1] = at(k + 1, r)
        const [mx, my] = [((x0 + x1) / 2) * 0.965, ((y0 + y1) / 2) * 0.965]
        b.tube(c, x0, y0, 0, 0.022, mx, my, 0, 0.022, 3)
        b.tube(c, mx, my, 0, 0.022, x1, y1, 0, 0.022, 3)
        if (!far && hash(k * 7 + r * 3) > 0.62) {
          b.kind = KIND.glass
          ball(b, '#dff4ff', mx, my, 0, 0.09, undefined, 7, 5)
          b.kind = KIND.plain
        }
      }
    b.glow = 0
  })
}

const WALL = {
  dry: ink('#cbc6ba').clone(),
  damp: ink('#8e8b80').clone(),
  moss: ink('#7d9140').clone(),
  rust: ink('#b8703a').clone(),
}
/** Poured concrete after thirty winters: its colour at a place, and its shade. */
function stain(x: number, y: number, top: number): [Color, number] {
  const c = A1.copy(WALL.dry)
  // Water runs down from the edge in fingers of different length.
  const long = 3 + 11 * noise2(x * 0.75 + 40, 2) ** 1.4
  const run = ease(0.35, 0.62, noise2(x * 1.9, y * 0.07 + 3))
  c.lerp(WALL.damp, run * ease(top - long, top - long * 0.3, y) * 0.85)
  // Rust below the ring, where it has wept.
  const weep = ease(0.5, 0.75, noise2(x * 2.4 + 9, y * 0.1))
  c.lerp(WALL.rust, weep * ease(9.4, 7.4, abs(x)) * ease(8, 2, y) * 0.7)
  // Where the water stood in the great rain there is a line, and moss below.
  const line = 2.6 + 0.7 * noise2(x * 0.5, 8)
  c.lerp(WALL.damp, ease(line + 0.3, line, y) * 0.6)
  c.lerp(
    WALL.moss,
    ease(line + 0.2, 0.4, y) * ease(0.35, 0.6, noise2(x * 1.3, y * 1.1 + 5)),
  )
  // Joints of the boards it was poured between.
  const joint = abs(((y + 100) % 2.35) - 1.17) > 1.08 ? 0.86 : 1
  return [c, joint * (0.93 + 0.12 * noise2(x * 0.4, y * 0.4))]
}

/** The mouth: concrete, a bent grating, and a sign that says do not. */
function mouth(stage: Stage) {
  const s = S0 - 3
  const p = stage.onRoad(s)
  prop(stage, s - 4, p.x, p.y, p.z, p.yaw, (b, far) => {
    const tone = (k: number) => pick(CONCRETE, k)
    const [W, H] = [17, 19]
    const mid = RAD
    b.kind = KIND.concrete
    // A wall with a round hole in it.
    const n = far ? 16 : 40
    const outer = (a: number) => {
      const [x, y] = [cos(a), sin(a)]
      const k = Math.min(
        W / max(1e-3, abs(x)),
        (y > 0 ? H - mid : mid + 1.4) / max(1e-3, abs(y)),
      )
      return [x * k, mid + y * k] as const
    }
    const lanes = far ? 2 : 9
    const around = far ? n : 132
    const stained = (a: number, u: number) => {
      const [ox, oy] = outer(a)
      const r = RAD + 0.35
      const x = cos(a) * r + (ox - cos(a) * r) * u
      const y = mid + sin(a) * r + (oy - mid - sin(a) * r) * u
      const [c, shade] = stain(x, y, H)
      return b.vert(x, y, 0, c, shade)
    }
    for (let k = 0; k < around; k++)
      for (let j = 0; j < lanes; j++) {
        const [a, e] = [k, k + 1].map((i) => (i / around) * PI * 2)
        const [u, w] = [j / lanes, (j + 1) / lanes]
        const v = [stained(a, u), stained(e, u), stained(a, w), stained(e, w)]
        b.tri(v[0], v[2], v[3])
        b.tri(v[0], v[3], v[1])
      }
    b.box(tone(4), 0, H + 0.4, -0.6, W * 2 + 1.2, 1, 2.4)
    for (const x of [-W, W]) {
      b.box(tone(6), x, H / 2 - 1, 5, 1, H + 2, 11, { x: 0 })
      b.box(tone(8), x, H + 0.4, 5, 1.6, 0.8, 11)
    }
    b.kind = KIND.metal
    halo(b, '#8c4f2d', 0, mid, 0.5, RAD + 0.55, 0.9, 1.9, far ? 16 : 44)
    b.kind = KIND.steel
    // Bars, bent apart by something in a hurry.
    for (const [x, lean] of [
      [-6.3, -0.14],
      [-5.1, -0.22],
      [5.1, 0.2],
      [6.2, 0.12],
    ]) {
      const h = Math.sqrt(RAD * RAD - x * x)
      pipe(
        b,
        '#6b4a34',
        [
          [x, mid - h, 1.4],
          [x + lean * 6, mid, 1.9],
          [x, mid + h, 1.4],
        ],
        0.24,
        far ? 5 : 10,
      )
    }
    b.kind = KIND.gloss
    b.box(GOLD, 0, H - 1.4, 0.3, 24.6, 2.6, 0.3)
    b.box('#1d2333', 0, H - 1.4, 0.36, 24.1, 2.1, 0.3)
    b.kind = KIND.plain
    words(b, 'NO KARTS IN DRAIN', 0, H - 1.95, 0.56, 1.15, GOLD, 0.08)
    if (far) return
    b.glow = 0.1
    words(b, 'WELL...', -12, 5.4, 0.12, 1.5, '#ff7ac4', 0.05)
    words(b, 'OK', 12.4, 6, 0.12, 2.2, '#46b4ff', 0.05)
    for (const [kind, x, y] of [
      [1, 12.2, 9.4],
      [2, -12.6, 9.2],
      [3, 12.6, 2],
      [0, -12.2, 1.6],
    ]) {
      const from = b.pos.length
      ART[kind](b)
      b.rework(from, (v) => v.set(x + v.x * 1.15, y + v.y * 1.15, v.z + 0.02))
    }
    b.glow = 0
    // Moss in the corners.
    for (let k = 0; k < 14; k++) {
      b.kind = KIND.leaf
      b.lump(
        pick(SLIME, k),
        -W + 1.4 + hash(k) * 4 + (k % 2 ? W * 2 - 6 : 0),
        hash(k * 3) * 1.4,
        0.6 + hash(k * 5) * 5,
        0.9,
        0.5,
        0.9,
        k,
      )
    }
    b.kind = KIND.plain
  })
}

/** Concrete that runs out into the grass, where the fly balls come down. */
function apron(stage: Stage) {
  const { land, track } = stage
  const LAT = Array.from({ length: 41 }, (_, k) => (k - 20) * 1.6)
  const [A, Z] = [748, 773]
  const n = 18
  const at = (i: number, lat: number) => {
    const s = A + ((Z - A) * i) / n
    const p = sampleAt(track, s)
    const [x, z] = [p.x - p.nx * lat, p.z - p.nz * lat]
    const side = lat < 0 ? -1 : 1
    const w = side < 0 ? p.leftW + p.leftShoulder : p.rightW + p.rightShoulder
    const out = abs(lat) - w
    const end = sampleAt(track, 772)
    const bank = land.bank(end, side)
    // Where the wash begins, its sides stand already.
    const high =
      out < 0
        ? end.y - 0.12
        : end.y - 0.14 + (bank - end.y) * ease(0, 7, out) - ease(12, 22, out)
    const u = ease(0, 1, i / n)
    const wild = land.height(x, z) - (out > 12 ? 0.5 : 0.1) - (i ? 0 : 0.5)
    // Never below the meadow, or grass would grow out of the slab.
    const ground = land.height(x, z)
    const slab = u > 0.24 && out > 0 && out < 13 ? ground + 0.16 : -1e9
    return [x, max(slab, wild + (high - wild) * u), z] as const
  }
  stage.plot.at(760).forEach((b, level) => {
    b.home()
    for (let i = 0; i < n; i += 1)
      for (let k = 0; k + 1 < LAT.length; k++) {
        const wide = abs(LAT[k] + LAT[k + 1]) / 2
        const grass = wide > 13 || i < n * 0.28
        b.kind = grass ? KIND.leaf : KIND.concrete
        face(
          b,
          pick(
            grass ? ['#8cb457', '#7fae52', '#97bd5c'] : CONCRETE,
            Math.floor(i / 5) * 3 + Math.floor(k / 6) * 2,
          ),
          at(i, LAT[k]),
          at(i, LAT[k + 1]),
          at(i + 1, LAT[k]),
          at(i + 1, LAT[k + 1]),
        )
      }
    b.kind = KIND.plain
    void level
  })
  // Boulders round its edge, as the county likes it, hide where it was cut.
  const greys = ['#a8a39a', '#968f85', '#b8ae9c', '#8b8a88']
  const heap = (i: number, lat: number, size: number, seed: number) => {
    const j = Math.min(n - 1e-3, Math.max(0, i))
    const [a, c] = [at(Math.floor(j), lat), at(Math.floor(j) + 1, lat)]
    const u = j - Math.floor(j)
    stage.plot.both(760, (b) =>
      b.stamp(STONE, {
        x: a[0] + (c[0] - a[0]) * u,
        y: a[1] + (c[1] - a[1]) * u + size * 0.2,
        z: a[2] + (c[2] - a[2]) * u,
        turn: hash(seed) * 6.3,
        size: [size, size * 0.9, size],
        hues: [pick(greys, seed), pick(greys, seed)],
      }),
    )
  }
  for (let k = 0; k < 46; k++) {
    const h = (m: number) => hash(k * 3.3 + m * 7.1)
    // Along the front in a bow, and up both sides.
    const u = (k / 45) * 2 - 1
    heap(
      n * (0.243 + 0.07 * abs(u) ** 2 + h(1) * 0.07),
      u * 14,
      0.7 + h(2) * 1.1,
      k,
    )
    const side = k % 2 ? 1 : -1
    heap(
      n * (0.286 + (k / 46) * 0.714),
      side * (13.6 + h(3) * 2),
      0.8 + h(4) * 1.2,
      k + 50,
    )
  }
}

/** What the town sees of the pipe: rings that end in the dark, and eyes. */
function dark(stage: Stage) {
  const p = stage.onRoad(S0 - 2)
  // It stands with the things that vanish as the karts shrink.
  prop(stage, 1284, p.x, p.y, p.z, p.yaw, (b, far) => {
    const n = far ? 14 : 36
    const rings = [
      [RAD + 0.4, 0.62],
      [6.2, 0.42],
      [5, 0.3],
      [3.8, 0.2],
      [2.6, 0.12],
      [0, 0.05],
    ]
    b.kind = KIND.metal
    for (let k = 0; k + 1 < rings.length; k++) {
      const [r, light] = rings[k]
      const [q, less] = rings[k + 1]
      const c = ink(k % 2 ? '#8c4f2d' : '#6b4632')
      for (let i = 0; i < n; i++) {
        const [a, e] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2]
        const z = -k * 0.25
        const v = [
          b.vert(cos(a) * r, RAD + sin(a) * r, z, c, light),
          b.vert(cos(e) * r, RAD + sin(e) * r, z, c, light),
          b.vert(cos(a) * q, RAD + sin(a) * q, z - 0.25, c, less),
          b.vert(cos(e) * q, RAD + sin(e) * q, z - 0.25, c, less),
        ]
        b.tri(v[0], v[1], v[3])
        b.tri(v[0], v[3], v[2])
      }
    }
    b.kind = KIND.plain
    b.glow = 1
    for (const [x, y, r] of [
      [-1.6, 8.4, 0.34],
      [2.2, 6.6, 0.22],
      [0.6, 9.6, 0.16],
    ])
      for (const d of [-1, 1])
        ball(
          b,
          '#ffe27a',
          x + d * r * 1.5,
          y,
          -0.5,
          r,
          undefined,
          far ? 6 : 14,
          far ? 4 : 9,
        )
    b.glow = 0
  })
}

/** The dark room between the mouth and the pipe itself. */
function chamber(stage: Stage) {
  const R0 = 12.6
  const [A, Z] = [S0 - 2.6, 828]
  const parts = 6
  const n = 22
  const ring = (s: number, k: number, r = R0) => {
    const p = sampleAt(stage.track, s)
    const a = -0.72 + (k / n) * (PI + 1.44)
    const [x, y] = [cos(a) * r, RAD + sin(a) * r]
    return [p.x - p.nx * x, p.y + y, p.z - p.nz * x] as const
  }
  for (const b of stage.plot.at(812)) {
    b.home()
    b.kind = KIND.concrete
    for (let i = 0; i < parts; i++) {
      const [s, e] = [i, i + 1].map((k) => A + ((Z - A) * k) / parts)
      for (let k = 0; k < n; k++)
        face(
          b,
          pick(['#8f8b82', '#9a968c', '#85817a'], i + Math.floor(k / 4)),
          ring(s, k),
          ring(s, k + 1),
          ring(e, k),
          ring(e, k + 1),
          0.62 - 0.05 * i,
        )
    }
    // Its far wall, round the pipe.
    for (let k = 0; k < n; k++)
      face(
        b,
        '#7f7b73',
        ring(Z, k),
        ring(Z, k + 1),
        ring(Z, k, RAD),
        ring(Z, k + 1, RAD),
        0.5,
      )
    b.kind = KIND.plain
  }
  for (const [s, lat, up, c] of [
    [808, -7, 11, '#ffc27a'],
    [820, 5, 13, '#ff9a5a'],
  ] as const) {
    const l = stage.onRoad(s, lat)
    stage.lamps.add(l.x, l.y + up, l.z, c, 16, 1.2)
  }
}

/** Earth on both sides, where the pipe opens and lets the river out. */
function banks(stage: Stage) {
  const { track, land } = stage
  const [A, Z] = [908, 942]
  const n = 9
  const mud = ['#7a5c3c', '#6b5034', '#866644', '#745838']
  const profile = (i: number, side: number) => {
    const u = i / n
    const p = sampleAt(track, A + (Z - A) * u)
    const end = sampleAt(track, Z)
    const high = land.bank(end, side) - end.y
    const own = 10.3 + (reach(end, side) - 10.3) * u ** 3
    // The numbers of the samples, so that it runs on into the creek's banks.
    return earth(p.i, side, 0, high).map(([out, up, color, kind], k) => {
      const lat = side * (own + out)
      const y = p.y + (k ? up : -1.2)
      return {
        at: [p.x - p.nx * lat, y, p.z - p.nz * lat] as const,
        color,
        kind,
      }
    })
  }
  for (let i = 0; i < n; i++)
    stage.plot.at(A + ((Z - A) * i) / n).forEach((b) => {
      b.home()
      for (const side of [-1, 1]) {
        const [p, q] = [profile(i, side), profile(i + 1, side)]
        for (let k = 0; k + 1 < p.length; k++) {
          b.kind = p[k + 1].kind ?? KIND.dirt
          const [a, c] = side > 0 ? [k, k + 1] : [k + 1, k]
          face(b, p[k + 1].color, p[a].at, p[c].at, q[a].at, q[c].at)
        }
      }
      b.kind = KIND.plain
    })
  // The wall that the pipe comes out of, for whoever looks back.
  const p = stage.onRoad(A + 2)
  prop(stage, A + 2, p.x, p.y, p.z, p.yaw, (b) => {
    b.kind = KIND.dirt
    const m = 24
    for (let k = 0; k < m; k++) {
      const [a, e] = [(k / m) * PI * 2, ((k + 1) / m) * PI * 2]
      const at = (t: number, r: number) =>
        [cos(t) * r, RAD + sin(t) * r, 0] as const
      face(b, pick(mud, k), at(a, RAD), at(e, RAD), at(a, 19), at(e, 19), 0.9)
    }
    b.kind = KIND.plain
  })
}

/** Two strings of lights along the walls: the children do not do dark drains. */
function lights(stage: Stage) {
  const LEN = 13.5
  for (const side of [-1, 1])
    for (let s0 = S0 + 9; s0 + LEN < S1 - 8; s0 += LEN) {
      // It hangs from flange to flange.
      const n = 12
      const spot = (k: number, off: number) => {
        const u = k / n
        const s = s0 + LEN * u
        const f = onMag(
          stage.track,
          s,
          side * (15.6 - 3.4 * 4 * u * (1 - u)),
          off,
        )
        return [f.x, f.y, f.z] as [number, number, number]
      }
      stage.plot.at(s0 + 2).forEach((b, level) => {
        const far = level === 1
        b.home()
        b.kind = KIND.gloss
        const path = Array.from({ length: n + 1 }, (_, k) => spot(k, 0.22))
        pipe(b, '#1f3b2c', path, 0.07, far ? 3 : 5)
        b.kind = KIND.bulb
        for (let k = 0; k < n; k += far ? 2 : 1) {
          b.glow = 1
          b.phase = hash(k + s0) * 0.9
          const [x, y, z] = spot(k + 0.5, 0.42)
          ball(b, BULBS[k % 5], x, y, z, 0.27, 0.34, far ? 6 : 12, far ? 4 : 8)
        }
        b.glow = b.phase = 0
        b.kind = KIND.plain
      })
      for (const [k, c] of [
        [3, Math.round(s0)],
        [9, Math.round(s0) + 2],
      ]) {
        const [x, y, z] = spot(k, 2)
        stage.lamps.add(x, y, z, BULBS[(c + (side > 0 ? 1 : 0)) % 5], 11, 1.1)
      }
    }
}

/** Ducks have been getting lost in here for years. */
function lost(stage: Stage) {
  for (const [s, lat, size] of [
    [835, 11, 0.9],
    [903, -13, 0.7],
  ] as const)
    onWall(stage, s, lat, (b, far) => rubberDuck(b, far), size)
}

export function* drain(stage: Stage): Generator<string, void> {
  mouth(stage)
  apron(stage)
  dark(stage)
  yield 'mouth of the drain'
  chamber(stage)
  banks(stage)
  yield 'chamber of the drain'
  gratings(stage)
  holes(stage)
  yield 'gratings'
  finds(stage)
  graffiti(stage)
  lights(stage)
  web(stage)
  lost(stage)
  yield 'drain'
  void ROYAL
}
