// Christmas at the airport, in orbit and on the beach.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { onMag } from '../../mag'
import { type Bag, hash, KIND } from '../../mesh'
import { PLANTS } from '../../foliage'
import type { GpTrack } from '../../../../gp/types'
import { person } from '../../people'
import { ball, hang, hoop, lathe, pipe } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { across, anywhere, bedOf, between, C, FIR } from './draw'
import { FLEET, parked } from './planes'
import { otto } from './things'
import { fronts } from './town'

/** Tracks in their Christmas clothes: Santa flies by only there. */
export const dressed = new WeakSet<GpTrack>()

const TAU = Math.PI * 2
const HUES = ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4']
const RED = '#d9202c'
const GOLD = '#ffd24a'
const SNOW = '#f7fbff'
type P3 = readonly [number, number, number]

const bulb = (b: Bag, far: boolean, i: number, [x, y, z]: P3, r: number) => {
  b.kind = KIND.bulb
  b.phase = hash(i * 1.7) * 0.5
  b.glow = 1
  ball(b, HUES[i % 5], x, y - r * 1.2, z, r, r * 1.3, far ? 6 : 12, far ? 4 : 8)
  b.glow = 0
  b.phase = 0
  b.kind = KIND.plain
}

/** Round bulbs on a wire that sags. */
function string(
  b: Bag,
  far: boolean,
  p: P3,
  q: P3,
  sag = 0.5,
  gap = 0.9,
  r = 0.13,
) {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
  const n = Math.max(2, Math.round(long / (far ? gap * 2.5 : gap)))
  const line = hang(p, q, sag, n)
  if (!far) pipe(b, '#1c4a36', line, 0.03, 5)
  line.forEach((o, i) => bulb(b, far, i, o, far ? r * 1.7 : r))
}

/** Twigs of fir along a line, with berries, bulbs and now and then a cone. */
function garland(b: Bag, far: boolean, line: readonly P3[], r: number) {
  const n = far ? 1 : 3
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]]
    b.kind = KIND.hedge
    b.tube(
      FIR[i % 2],
      p[0],
      p[1],
      p[2],
      r * 0.62,
      q[0],
      q[1],
      q[2],
      r * 0.62,
      far ? 5 : 9,
      false,
    )
    b.kind = KIND.foliage
    if (!far)
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4 + i
        const u = k / 9
        const [x, y, z] = [0, 1, 2].map((e) => p[e] + (q[e] - p[e]) * u)
        b.box(
          FIR[(k + i) % 3],
          x + Math.cos(a) * r * 0.62,
          y + Math.sin(a) * r * 0.62,
          z + Math.sin(a * 1.7) * r * 0.5,
          r * 0.9,
          r * 0.13,
          r * 0.2,
          { z: a, y: a * 0.7 },
        )
      }
    b.kind = KIND.gloss
    for (let k = 0; k < n; k++) {
      const a = (i * 3 + k) * 2.1
      if ((i + k) % 2)
        bulb(
          b,
          far,
          i + k,
          [
            p[0] + Math.cos(a) * r * 0.8,
            p[1] + Math.sin(a) * r * 0.8,
            p[2] + r * 0.6,
          ],
          r * 0.26,
        )
      else
        ball(
          b,
          RED,
          p[0] + Math.cos(a) * r * 0.86,
          p[1] + Math.sin(a) * r * 0.8,
          p[2] + r * 0.55,
          r * 0.17,
          r * 0.17,
          9,
          6,
        )
    }
    b.kind = KIND.plain
  }
}

/** Two loops, two tails and a knot, facing +z. */
function bow(b: Bag, x: number, y: number, z: number, r: number, color = RED) {
  b.kind = KIND.fabric
  for (const s of [-1, 1]) {
    pipe(
      b,
      color,
      [
        [x, y, z],
        [x + s * r * 0.6, y + r * 0.5, z + r * 0.15],
        [x + s * r * 1.05, y + r * 0.12, z + r * 0.1],
        [x + s * r * 0.6, y - r * 0.2, z + r * 0.12],
        [x, y, z],
      ],
      (u) => r * (0.1 + 0.16 * Math.sin(u * Math.PI)),
      9,
    )
    pipe(
      b,
      color,
      [
        [x, y, z],
        [x + s * r * 0.3, y - r * 0.6, z + r * 0.12],
        [x + s * r * 0.55, y - r * 1.25, z],
      ],
      (u) => r * (0.1 + 0.1 * u),
      8,
    )
  }
  b.kind = KIND.gloss
  ball(b, color, x, y, z + r * 0.08, r * 0.22, r * 0.2, 14, 8)
  b.kind = KIND.plain
}

const circle = (x: number, y: number, z: number, r: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i): P3 => {
    const a = (i / n) * TAU
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]
  })

/** A ring of fir with berries and a bow, facing +z. */
function wreath(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  garland(b, far, circle(x, y, z, r, far ? 9 : 18), r * 0.34)
  bow(b, x, y - r, z + r * 0.3, r * 0.6)
}

/** A gift that stands on y. */
function gift(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  w: number,
  i: number,
) {
  const c = [RED, '#2f6fe0', GOLD, '#1fa7a0', '#ff7ac4', '#31b56b'][i % 6]
  const tie = i % 6 === 2 ? RED : '#fff6dc'
  const h = w * (0.6 + hash(i * 3) * 0.7)
  const turn = { y: hash(i * 7) * 3 }
  b.kind = KIND.gloss
  b.box(c, x, y + h / 2, z, w, h, w, turn)
  b.box(tie, x, y + h / 2, z, w * 1.02, h * 1.01, w * 0.16, turn)
  b.box(tie, x, y + h / 2, z, w * 0.16, h * 1.01, w * 1.02, turn)
  b.kind = KIND.plain
  if (!far) bow(b, x, y + h + w * 0.1, z, w * 0.32, tie)
}

/** A star with five points, facing both ways. */
function star(b: Bag, x: number, y: number, z: number, r: number) {
  b.kind = KIND.gloss
  b.glow = 1
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + Math.PI / 2
    b.cone(GOLD, x, y, z, r * 0.42, 0.01, 5)
    b.tube(
      GOLD,
      x,
      y,
      z,
      r * 0.36,
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
      z,
      0.02,
      8,
    )
  }
  b.glow = 0
  b.kind = KIND.plain
}

/** A fir made of real branches, wound with light. */
function tree(
  b: Bag,
  far: boolean,
  tall: number,
  top: 'star' | 'plane' = 'star',
  /** A great one is drawn in two steps: its branches, then its finery. */
  part?: 'branches' | 'finery',
) {
  const wide = tall * 0.3
  const tiers = part === 'finery' ? 0 : far ? 6 : 13
  b.kind = KIND.bark
  b.tube(
    '#6e4630',
    0,
    -0.4,
    0,
    tall * 0.03,
    0,
    tall * 0.9,
    0,
    tall * 0.008,
    far ? 6 : 12,
  )
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    const y = tall * (0.1 + u * 0.84)
    const r = wide * (1 - u) ** 0.85 + tall * 0.012
    b.kind = KIND.hedge
    b.cone(
      FIR[i % 3],
      0,
      y - r * 0.1,
      0,
      r * 0.74,
      (tall / tiers) * 1.9,
      far ? 9 : 26,
      i,
    )
    if (far) continue
    b.kind = KIND.foliage
    const n = Math.round(12 + 26 * (1 - u))
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + i * 0.7
      const long = r * (0.85 + hash(k + i * 31) * 0.26)
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const sink = r * 0.3
      // A branch, broad where it leaves the trunk, that tips up at its end.
      b.tube(
        FIR[(k + i) % 3],
        c * long * 0.42,
        y + sink * 0.1,
        s * long * 0.42,
        r * 0.09,
        c * long * 0.86,
        y - sink * 0.6,
        s * long * 0.86,
        r * 0.07,
        5,
      )
      b.tube(
        FIR[(k + i + 1) % 3],
        c * long * 0.86,
        y - sink * 0.6,
        s * long * 0.86,
        r * 0.07,
        c * long,
        y - sink * 0.5,
        s * long,
        0.01,
        5,
      )
      if (hash(k * 3 + i) > 0.7) {
        b.kind = KIND.snow
        b.lump(
          SNOW,
          c * long * 0.8,
          y - sink * 0.42,
          s * long * 0.8,
          r * 0.09,
          r * 0.035,
          r * 0.09,
          k,
          1,
        )
        b.kind = KIND.foliage
      }
    }
  }
  b.kind = KIND.plain
  if (part === 'branches') return
  const at = (u: number, a: number): P3 => {
    const r = wide * (1 - u) ** 0.88 * 1.02 + 0.1
    return [Math.cos(a) * r, tall * (0.09 + u * 0.85), Math.sin(a) * r]
  }
  const beads = far ? 40 : 170
  for (let i = 0; i < beads; i++) {
    const u = i / beads
    bulb(b, far, i, at(u, Math.sqrt(u) * 62), tall * (far ? 0.014 : 0.0085))
  }
  b.kind = KIND.gloss
  for (let i = 0; i < (far ? 12 : 52); i++) {
    const [x, y, z] = at(hash(i * 3.1) * 0.9, i * 2.4)
    const r = tall * 0.018 * (0.8 + hash(i) * 0.6)
    ball(
      b,
      [RED, GOLD, C.teal, C.orange, '#ffffff'][i % 5],
      x,
      y,
      z,
      r,
      r,
      far ? 6 : 16,
      far ? 4 : 10,
    )
  }
  b.kind = KIND.plain
  if (top === 'star') star(b, 0, tall * 1.02, 0, tall * 0.06)
  else {
    // The angel had a connecting flight.
    const from = b.pos.length
    parked(b, far, FLEET[0])
    const k = tall * 0.0042
    b.rework(from, (v) => v.set(v.x * k, tall * 0.99 + v.y * k, v.z * k))
  }
  for (let i = 0; i < (far ? 5 : 16); i++) {
    const a = i * 2.1 + 0.4
    const r = wide * (0.72 + hash(i * 5) * 0.44)
    gift(
      b,
      far,
      Math.cos(a) * r,
      0,
      Math.sin(a) * r,
      tall * (0.045 + hash(i * 7) * 0.035),
      i,
    )
  }
}

/** A striped cane that lights the way. */
function cane(b: Bag, far: boolean, tall: number, tone = RED) {
  const r = tall * 0.05
  const n = far ? 8 : 22
  const path = (u: number): P3 => {
    const stem = 0.74
    if (u < stem) return [0, u * tall, 0]
    const a = Math.PI * (1 - ((u - stem) / (1 - stem)) * 1.05)
    const w = tall * 0.15
    return [w + Math.cos(a) * w, stem * tall + Math.sin(a) * w, 0]
  }
  b.kind = KIND.gloss
  b.glow = 0.25
  for (let i = 0; i < n; i++) {
    const [p, q] = [path(i / n), path((i + 1) / n)]
    b.tube(
      i % 2 ? tone : '#ffffff',
      ...p,
      r,
      ...q,
      r,
      far ? 6 : 14,
      i === n - 1,
    )
  }
  b.glow = 0
  b.kind = KIND.plain
  if (!far)
    bow(b, 0, tall * 0.5, r, tall * 0.09, tone === RED ? '#1f9d57' : RED)
}

/** Three round balls of snow, or of sand with a bucket on top. Faces +z. */
function snowman(b: Bag, far: boolean, sand = false, helmet = false) {
  const tone = sand ? '#e8cd97' : SNOW
  const n = far ? 10 : 30
  b.kind = sand ? KIND.sand : KIND.snow
  for (const [y, r] of [
    [0.8, 1],
    [2.02, 0.74],
    [2.98, 0.54],
  ])
    ball(b, tone, 0, y, 0, r, r * 0.94, n, far ? 6 : 18)
  b.kind = KIND.fabric
  hoop(b, RED, 0, 2.5, 0, 0.5, 0.24, 0.24, n)
  b.box(RED, 0.32, 2.06, 0.62, 0.28, 0.86, 0.12, { z: 0.14, x: 0.2 })
  b.kind = KIND.gloss
  b.tube('#ff8a2a', 0, 2.98, 0.46, 0.11, 0, 2.94, 1.15, 0.01, 12)
  for (const s of [-1, 1]) {
    ball(b, '#1c2338', s * 0.2, 3.14, 0.46, 0.07, 0.09, 10, 6)
    b.kind = KIND.bark
    b.tube('#6e4630', s * 0.62, 2.2, 0, 0.06, s * 1.4, 2.9, 0.1, 0.04, 6)
    b.tube('#6e4630', s * 1.2, 2.7, 0.08, 0.04, s * 1.6, 2.66, 0.1, 0.025, 5)
    b.kind = KIND.gloss
  }
  if (!far)
    for (let i = 0; i < 5; i++) {
      const a = -0.6 + i * 0.3
      ball(
        b,
        '#1c2338',
        Math.sin(a) * 0.27,
        2.84 - Math.cos(a) * 0.09,
        0.47,
        0.045,
        0.045,
        8,
        5,
      )
    }
  for (let i = 0; i < 3; i++)
    ball(
      b,
      sand ? '#fff3dc' : '#1c2338',
      0,
      1.68 + i * 0.32,
      0.7 - i * 0.03,
      0.08,
      0.08,
      10,
      6,
    )
  if (helmet) {
    b.kind = KIND.chrome
    hoop(b, '#dfe5ec', 0, 2.62, 0, 0.62, 0.1, 0.16, n)
    b.kind = KIND.gloss
    pipe(
      b,
      '#f2f4f7',
      [
        [0, 3.78, -0.1],
        [0.5, 3.6, -0.2],
        [0.66, 3, -0.2],
        [0.6, 2.66, -0.1],
      ],
      0.05,
      8,
    )
    b.tube('#f2f4f7', 0.4, 3.6, 0, 0.02, 0.5, 4.3, 0, 0.02, 5)
    b.glow = 1
    ball(b, '#ff4636', 0.5, 4.34, 0, 0.08, 0.08, 8, 5)
    b.glow = 0
  } else if (sand)
    lathe(
      b,
      (j) => (j === 1 ? '#fffaf0' : RED),
      0,
      3.36,
      0,
      [
        [0.5, 0],
        [0.48, 0.1],
        [0.4, 0.5],
        [0.38, 0.56],
        [0, 0.56],
      ],
      n,
    )
  else
    lathe(
      b,
      (j) => (j === 2 ? RED : '#1c2338'),
      0,
      3.4,
      0,
      [
        [0.7, 0],
        [0.7, 0.08],
        [0.42, 0.08],
        [0.43, 0.24],
        [0.46, 0.8],
        [0, 0.8],
      ],
      n,
    )
  b.kind = KIND.plain
}

/** Main Street: every shop, garlands across it, and the great tree. */
function* street(stage: Stage) {
  for (const [i, { at, w, h }] of fronts(stage).entries()) {
    stage.stand(at, (b, far) => {
      string(
        b,
        far,
        [-w / 2, h + 0.5, 0.36],
        [-w * 0.3, h + 0.5, 0.36],
        0.1,
        0.6,
      )
      string(b, far, [w * 0.3, h + 0.5, 0.36], [w / 2, h + 0.5, 0.36], 0.1, 0.6)
      string(
        b,
        far,
        [-w * 0.3, h + 1.6, 0.4],
        [w * 0.3, h + 1.6, 0.4],
        0.15,
        0.6,
      )
      garland(
        b,
        far,
        hang(
          [-w / 2 + 0.3, 3.9, 1.1],
          [w / 2 - 0.3, 3.9, 1.1],
          0.4,
          far ? 6 : 14,
        ),
        0.22,
      )
      wreath(b, far, w * 0.33, 2.1, -0.3, 0.44)
      b.kind = KIND.snow
      // Snow from a can, as every year.
      for (let k = 0; k < (far ? 4 : 12); k++)
        b.lump(
          SNOW,
          -w * 0.28 + (k / (far ? 3 : 11)) * w * 0.56,
          h + 1.92,
          0,
          w * 0.045,
          0.16,
          0.42,
          k,
          2,
        )
      b.kind = KIND.plain
      if (i % 3 === 0 && !far) snowman(b, far)
    })
    yield 'dressed shop'
  }
  for (const s of [20, 40, S.dunes + 25]) {
    stage.stand(across(stage, s, 0), (b, far) => {
      const y = 8.2
      garland(
        b,
        far,
        hang([-13.2, y, 0], [13.2, y, 0], 1.6, far ? 12 : 34),
        0.32,
      )
      string(
        b,
        far,
        [-13.2, y - 0.4, 0.2],
        [13.2, y - 0.4, 0.2],
        2.4,
        0.8,
        0.15,
      )
      star(b, 0, y - 2.7, 0, 1.05)
    })
    yield 'garlands'
    stage.stand(across(stage, s, 0), (b, far) => {
      for (const x of [-13.2, 13.2]) {
        b.kind = KIND.gloss
        for (let k = 0; k < 9; k++)
          b.tube(
            k % 2 ? RED : '#ffffff',
            x,
            k,
            0,
            0.17,
            x,
            k + 1,
            0,
            0.17,
            far ? 6 : 14,
            k === 8,
          )
        b.kind = KIND.plain
        wreath(b, far, x, 6, 0.3, 0.7)
      }
    })
    stage.lamp(across(stage, s, 0), '#ffd08a', 15, 1.1, 6)
    yield 'garlands'
  }
  const square = { ...anywhere(stage, -31, null, 22), s: S.lap - 8 }
  for (const part of ['branches', 'finery'] as const) {
    stage.stand(square, (b, far) => tree(b, far, 17, 'plane', part))
    yield 'great tree'
  }
  stage.lamp(square, '#ffd9a0', 24, 1.5, 7)
  stage.lamp(square, '#ff8a6a', 16, 1, 3)
}

/** The hall, the cabin and the field. */
function* airport(stage: Stage) {
  // Lights along the aisle, and stockings for the crew.
  for (const lat of [-10.4, 10.4])
    for (let s = S.cabin[0] + 6; s < S.cabin[1] - 8; s += 9) {
      const [p, q] = [between(stage, s), between(stage, s + 9)]
      const at = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, s, p }
      const long = Math.hypot(q.x - p.x, q.z - p.z)
      stage.stand(at, (b, far) => {
        string(b, far, [lat, 8.4, 0], [lat, 8.4, -long], 0.7, 0.8, 0.13)
        if (far) return
        b.kind = KIND.fabric
        for (let k = 0; k < 3; k++) {
          const z = -2 - k * 2.4
          const c = [RED, '#1f9d57', C.orange][k]
          b.tube(c, lat * 0.985, 7.1, z, 0.2, lat * 0.985, 6.3, z, 0.18, 10)
          b.tube(
            c,
            lat * 0.985,
            6.3,
            z,
            0.19,
            lat * 0.985,
            6.16,
            z - 0.42,
            0.16,
            10,
          )
          b.tube(
            '#ffffff',
            lat * 0.985,
            7.06,
            z,
            0.24,
            lat * 0.985,
            7.3,
            z,
            0.24,
            10,
          )
        }
        b.kind = KIND.plain
      })
    }
  yield 'stockings'
  // Whoever lands at night needs lamps. Whoever lands with reindeer needs these.
  for (let s = S.nose + 26; s < S.runway - 4; s += 21)
    for (const side of [-1, 1])
      stage.stand(
        across(stage, s, side * 16.3),
        (b, far) => cane(b, far, 4.2, s % 2 ? RED : '#1f9d57'),
        1,
        side > 0 ? Math.PI : 0,
      )
  yield 'canes'
  const lip = across(stage, S.lip - 12, 0)
  stage.stand(lip, (b, far) => {
    for (const side of [-1, 1]) {
      const x = side * 13.8
      for (let k = 0; k < 5; k++)
        string(
          b,
          far,
          [x, 2 + k * 6, 2.7],
          [x + side * 5, 5 + k * 6, 2.7],
          0.2,
          0.8,
          0.17,
        )
    }
    string(b, far, [-14, 30, 1.8], [14, 30, 1.8], 1, 0.9, 0.2)
    wreath(b, far, 0, 28.6, 2.2, 2.3)
  })
  yield 'gantry lights'
}

/** A row of lamps along one side of the road, wherever that leads. */
function* rails(stage: Stage) {
  const run = (s0: number, s1: number, up: number) => {
    for (let s = s0; s < s1; s += 8)
      for (const side of [-1, 1]) {
        const e = Math.min(s1, s + 8)
        const ends = [s, e].map((q) => {
          const p = between(stage, q)
          const lat = side * ((side < 0 ? p.leftW : p.rightW) + 0.75)
          return [
            p.x - p.nx * lat,
            p.y - p.ny * lat + up,
            p.z - p.nz * lat,
          ] as const
        })
        stage.plot
          .at(s + 0.1)
          .forEach((b, level) =>
            string(b, !!level, ends[0], ends[1], 0.25, 1, 0.14),
          )
      }
  }
  run(S.up + 6, S.dock - 2, 1.25)
  run(S.gap - 34, S.gap - 8, 1.25)
  run(S.dish + 4, S.solar - 2, 1.25)
  yield 'lit rails'
  // The great wheel wears one wreath on its hub side of every spoke.
  const { track } = stage
  for (let k = 0; k < 10; k++) {
    const s = S.lab + 12 + (k / 10) * (S.wheel - S.lab - 24)
    const f = onMag(track, s)
    stage.plot.at(s).forEach((b, level) => {
      for (const lat of [-8.6, 8.6]) {
        const from = b.pos.length
        wreath(b, !!level, 0, 0, 0, 1.1)
        b.rework(from, (v) => {
          const { x, y, z } = v
          v.set(
            f.x + f.rx * (lat + x) + f.ux * (0.4 + y) + f.fx * -z,
            f.y + f.ry * (lat + x) + f.uy * (0.4 + y) + f.fy * -z,
            f.z + f.rz * (lat + x) + f.uz * (0.4 + y) + f.fz * -z,
          )
        })
      }
    })
    yield 'wreaths on the wheel'
  }
}

/** Station Mary: a tree that nobody could decide which way up to put. */
function* station(stage: Stage) {
  const dock = across(stage, S.up + 24, -13.6)
  stage.stand(dock, (b, far) => snowman(b, far, false, true), 1.15, 0.5)
  const tip = across(stage, S.dock + 14, 27, 6)
  stage.stand(tip, (b, far) => {
    const from = b.pos.length
    tree(b, far, 13)
    // It floats, a little askew, on a line of its own.
    b.rework(from, (v) => {
      const { x, y } = v
      v.set(
        x * Math.cos(0.4) - y * Math.sin(0.4),
        y * Math.cos(0.4) + x * Math.sin(0.4),
        v.z,
      )
    })
    b.kind = KIND.gloss
    pipe(
      b,
      C.yellow,
      [
        [0, 0, 0],
        [-6, -4, 1],
        [-12, -5, 0],
        [-16.5, -5, 0],
      ],
      0.06,
      6,
    )
    b.kind = KIND.plain
  })
  stage.lamp(tip, '#ffd9a0', 22, 1.4, 6)
  yield 'tree adrift'
  const sign = across(stage, S.up + 34, 0, 9.6)
  stage.signs.add(
    'NORTH POLE: STRAIGHT DOWN, THEN LEFT',
    { slim: true, back: '#a8160e', edge: GOLD, ink: '#ffffff', lit: true },
    sign.x,
    sign.y,
    sign.z,
    sign.yaw,
    14,
    1.5,
  )
  yield* rails(stage)
}

/** The beach: a tree of surfboards, a man of sand, lights on every palm. */
function* shore(stage: Stage) {
  const bed = bedOf(stage)
  const spot = (s: number, lat: number): Site => {
    const at = stage.site(s, lat)
    return { ...at, y: bed(at.x, at.z) }
  }
  const at = spot(S.down + 34, -20.5)
  for (let ring = 0; ring < 3; ring++) {
    stage.stand(at, (b, far) => {
      const n = 11
      for (let i = 0; i < n - ring * 3; i++) {
        const a = (i / (n - ring * 3)) * TAU + ring * 0.4
        const r = 3.4 - ring * 0.95
        const c = ['#1f9d57', '#2bb36a', '#187a45', '#ffffff', '#1f9d57'][
          (i + ring) % 5
        ]
        const y = ring * 3
        const [cs, sn] = [Math.cos(a), Math.sin(a)]
        const from = b.pos.length
        b.kind = KIND.gloss
        lathe(
          b,
          (_, k) => (k % 12 < 1 ? RED : c),
          0,
          0,
          0,
          [
            [0.06, 0],
            [0.4, 0.5],
            [0.56, 1.6],
            [0.52, 3.2],
            [0.3, 4.3],
            [0.02, 4.9],
          ],
          far ? 8 : 24,
        )
        b.rework(from, (v) => {
          // Flat boards that lean in to one another.
          const u = v.y / 4.9
          const out = r * (1 - u * 0.5) + v.z * 0.13
          v.set(cs * out - sn * v.x, y + v.y * 0.94, sn * out + cs * v.x)
        })
      }
      b.kind = KIND.plain
    })
    yield 'ring of boards'
  }
  stage.stand(at, (b, far) => {
    for (let i = 0; i < (far ? 30 : 110); i++) {
      const u = i / (far ? 30 : 110)
      const r = 3.7 * (1 - u * 0.86)
      bulb(
        b,
        far,
        i,
        [Math.cos(u * 40) * r, 0.7 + u * 10, Math.sin(u * 40) * r],
        far ? 0.22 : 0.14,
      )
    }
    star(b, 0, 11.6, 0, 1.1)
    b.kind = KIND.plain
    for (let i = 0; i < 9; i++)
      gift(
        b,
        far,
        Math.cos(i * 1.4) * (4.2 + (i % 2)),
        0,
        Math.sin(i * 1.4) * (4.2 + (i % 2)),
        0.7 + hash(i) * 0.5,
        i,
      )
    if (far) return
    person(b, 90, { x: 6.4, z: -1, turn: -1.2, who: 'dress', shirt: RED })
    person(b, 91, {
      x: 6,
      z: 1.4,
      turn: -1.6,
      who: 'lad',
      shirt: GOLD,
      size: 0.7,
    })
  })
  stage.lamp(at, '#ffd9a0', 20, 1.4, 5)
  yield 'tree of boards'
  stage.stand(
    spot(S.down + 12, -18.4),
    (b, far) => snowman(b, far, true),
    1.2,
    0.7,
  )
  stage.stand(
    spot(S.down + 9, -20.4),
    (b, far) => {
      if (far) return
      otto(b, far, 0, 0, 0, 1.1)
      b.cone(RED, 0, 1.5, 0, 0.24, 0.5, 12)
    },
    1,
    0.4,
  )
  yield 'sandman'
  // Up through the dunes, from post to post.
  for (let s = S.beach + 6; s < S.dunes - 12; s += 9)
    for (const side of [-1, 1]) {
      const [p, q] = [s, s + 9].map((e) => {
        const o = between(stage, e)
        const lat = side * (o.rightW + 2.2)
        return [
          o.x - o.nx * lat,
          o.y - o.ny * lat + 3.1,
          o.z - o.nz * lat,
        ] as const
      })
      stage.plot.at(s + 0.1).forEach((b, level) => {
        string(b, !!level, p, q, 0.6, 0.8, 0.14)
        b.kind = KIND.wood
        b.tube(
          '#a87a4c',
          p[0],
          p[1] - 4.4,
          p[2],
          0.12,
          p[0],
          p[1] + 0.1,
          p[2],
          0.09,
          level ? 5 : 9,
        )
        b.kind = KIND.plain
      })
    }
  yield 'lights in the dunes'
  const box = stage.site(S.dunes + 11, -11.9)
  stage.stand(box, (b, far) => {
    if (far) return
    for (let i = 0; i < 5; i++)
      b.stamp(PLANTS.fern, { x: i * 0.7 - 1.4, y: 0, z: 0, size: 0.5, turn: i })
  })
  yield 'done'
}

export function* festive(stage: Stage) {
  dressed.add(stage.track)
  yield* street(stage)
  yield* airport(stage)
  yield* station(stage)
  yield* shore(stage)
}
