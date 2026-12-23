// What lies, stands and hangs on Orange Hill: the mess that a lost load of
// oranges makes, and the old trees whose branches meet above the road.
import { sampleAt } from '../../course'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { hayBale } from '../../town'
import { folk } from './folk'
import { crate } from './models'
import { ORANGE, PEEL, pickOf, WHITE } from './place'

/** Somewhere on the road, `up` metres above its surface. */
function onto(stage: Stage, s: number, lat: number, up = 0.045) {
  const p = sampleAt(stage.track, s)
  return [p.x - p.nx * lat, p.y - p.ny * lat + up, p.z - p.nz * lat] as const
}

/** A painted line, or a rut, along the road. */
export function strip(
  stage: Stage,
  s0: number,
  s1: number,
  line: (s: number) => number,
  wide: number | ((s: number) => number),
  tone: (s: number) => string,
  up = 0.045,
  kind: number = KIND.rock,
) {
  const half = (s: number) => (typeof wide === 'number' ? wide : wide(s)) / 2
  for (let s = s0; s < s1; s += 2) {
    const t = Math.min(s1, s + 2)
    const c = ink(tone(s))
    stage.plot.both(s, (b) => {
      b.kind = kind
      const v = [
        onto(stage, s, line(s) - half(s), up),
        onto(stage, s, line(s) + half(s), up),
        onto(stage, t, line(t) - half(t), up),
        onto(stage, t, line(t) + half(t), up),
      ].map((o) => b.vert(...o, c))
      b.quad(v[0], v[1], v[2], v[3])
      b.kind = KIND.plain
    })
  }
}

/** A flat puddle with a ragged edge. */
function pool(
  b: Bag,
  stage: Stage,
  s: number,
  lat: number,
  long: number,
  wide: number,
  color: string,
  seed: number,
  n: number,
  up: number,
) {
  const c = ink(color)
  const hub = b.vert(...onto(stage, s, lat, up), c)
  const rim = Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2
    const r = 0.82 + 0.3 * hash(seed + k * 1.7) - (k % 3 ? 0 : 0.14)
    return b.vert(
      ...onto(
        stage,
        s + Math.cos(a) * long * r,
        lat + Math.sin(a) * wide * r,
        up,
      ),
      c,
    )
  })
  for (let k = 0; k < n; k++) b.tri(hub, rim[(k + 1) % n], rim[k])
}

/** An orange that did not get out of the way in time. */
export function splat(stage: Stage, s: number, lat: number, r: number) {
  const seed = s * 1.3 + lat
  stage.plot.at(s).forEach((b, level) => {
    b.kind = KIND.plain
    b.glow = 0.05
    pool(b, stage, s, lat, r * 1.25, r, '#f27a12', seed, level ? 7 : 15, 0.05)
    pool(b, stage, s, lat, r * 0.6, r * 0.5, '#ffae2e', seed + 9, 6, 0.065)
    if (level) return
    for (let i = 0; i < 4; i++) {
      const a = seed + i * 1.9
      const d = r * (1.2 + hash(a) * 0.7)
      const [ds, dl] = [Math.cos(a) * d, Math.sin(a) * d]
      const q = r * 0.16
      pool(b, stage, s + ds, lat + dl, q, q, '#f27a12', a, 5, 0.05)
    }
    b.kind = KIND.plain
    // Its flattened peel.
    const [x, y, z] = onto(stage, s + r * 0.2, lat - r * 0.1, 0.06)
    ball(b, PEEL, x, y, z, r * 0.44, r * 0.16, 7, 3)
    b.glow = 0
  })
}

export type Crown = {
  leaf: readonly string[]
  light: string
  bark: string
  fruit: string
  size: number
}
export const CITRUS: Crown = {
  leaf: ['#1d5a2b', '#2b7734', '#256a31'],
  light: '#55a743',
  bark: '#7b5a3c',
  fruit: ORANGE,
  size: 0.52,
}
export const OLIVES: Crown = {
  leaf: ['#7d9468', '#8aa176', '#728a62'],
  light: '#b9c9a0',
  bark: '#8d7a68',
  fruit: '#5f7a22',
  size: 0.34,
}

/** Two old trees that have grown together above the road. */
export function boughs(stage: Stage, s: number, look = CITRUS) {
  const p = stage.sample(s)
  const seed = s * 0.37
  stage.plot.at(s).forEach((b, level) => {
    const far = level === 1
    b.place(p.x, p.y, p.z, p.yaw)
    const lumps: [number, number, number, number][] = []
    for (const side of [-1, 1]) {
      const x = side * (reach(p, side) + 3)
      const foot = stage.site(s, x).y - p.y
      b.kind = KIND.wood
      pipe(
        b,
        look.bark,
        [
          [x, foot - 1, 0],
          [x * 1.03, foot + 2.6, 0.3],
          [x * 0.94, 7.4, 0],
          [x * 0.62, 10.4, -0.3],
          [x * 0.3, 11.6, 0],
        ],
        (u) => 1.05 - u * 0.75,
        far ? 4 : 8,
      )
      if (!far)
        pipe(
          b,
          look.bark,
          [
            [x * 0.96, 6.6, 0],
            [x * 1.2, 9, 1.6],
          ],
          0.4,
          5,
        )
      // Whitewash keeps the ants off.
      b.kind = KIND.plain
      b.tube(
        WHITE,
        x,
        foot - 0.6,
        0,
        1.16,
        x * 1.01,
        foot + 1.3,
        0.1,
        1.1,
        far ? 5 : 9,
        false,
      )
      lumps.push(
        [x * 1.24, 10.4, 1.2, 3.9],
        [x * 0.9, 12.8, -1.4, 4.2],
        [x * 0.52, 13.4, 1.1, 3.9],
      )
    }
    lumps.push([0.4, 13.1, -0.5, 3.6])
    b.phase = hash(seed)
    lumps.forEach(([x, y, z, r], i) => {
      b.kind = KIND.leaf
      b.sway = 0.05
      b.lump(
        look.leaf[i % 3],
        x,
        y,
        z,
        r,
        r * 0.74,
        r,
        seed + i * 3,
        far ? 0 : 1,
        look.light,
      )
      // Fruit hangs from the underside, where drivers look.
      b.kind = KIND.plain
      b.glow = 0.16
      const many = far ? 2 : 7
      for (let k = 0; k < many; k++) {
        const a = seed + i + k * 2.399
        const down = 0.15 + 0.6 * ((k * 0.618) % 1)
        const w = Math.sqrt(1 - down * down)
        ball(
          b,
          k % 3 || look !== CITRUS ? look.fruit : PEEL,
          x + Math.cos(a) * w * r * 1.0,
          y - down * r * 0.8,
          z + Math.sin(a) * w * r * 1.0,
          look.size,
          look === CITRUS ? undefined : look.size * 1.4,
          far ? 5 : 8,
          far ? 3 : 5,
        )
      }
      b.glow = 0
    })
    b.sway = 0
    b.home()
    b.kind = KIND.plain
  })
  stage.land.cast(p.x, p.z, 9, 6, 0.35)
  stage.lamp(stage.onRoad(s), '#ffb35a', 13, 0.9, 8)
}

/** A ladder against a trunk, with a picker on it. */
function ladder(stage: Stage, s: number, side: number) {
  const p = stage.sample(s)
  const at = stage.site(s, side * (reach(p, side) + 3))
  stage.stand(at, (b, far) => {
    b.kind = KIND.wood
    const n = far ? 0 : 9
    for (const x of [-0.45, 0.45])
      b.tube('#e8bd7c', x, 0, 3, 0.09, x * 0.8, 6, 0.9, 0.08, 4)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.7) / 10
      b.box('#f0cb90', 0, u * 6, 3 - u * 2.1, 0.86, 0.1, 0.12)
    }
    b.kind = KIND.plain
    const from = b.pos.length
    folk(b, far, {
      seed: s,
      pose: 'wave',
      hat: '#e9cf8a',
      brim: 0.45,
      size: 1.25,
    })
    b.rework(from, (v) => v.set(v.x, v.y + 3.3, v.z + 2.1))
  })
}

/** Pickers at work: crates, bales and spilled fruit behind the fence. */
function harvest(stage: Stage, s: number, side: number, seed: number) {
  const p = stage.sample(s)
  const lat = side * (reach(p, side) + 1.9)
  for (let i = 0; i < 3; i++) {
    const at = stage.site(s + i * 2, lat + side * (i % 2) * 0.8)
    stage.stand(at, (b, far) => {
      crate(b, far, 1.4, i !== 1, seed + i)
      if (i !== 1) return
      const from = b.pos.length
      crate(b, far, 1.4, true, seed + 7)
      b.rework(from, (v) => v.set(v.x + 0.12, v.y + 1.3, v.z))
    })
  }
}

/** Two bales and a third on top of them, at the edge of the road. */
export function bales(stage: Stage, s: number, lat: number) {
  const at = stage.onRoad(s, lat)
  stage.stand(at, (b, far) => {
    const from = b.pos.length
    hayBale(b, far, 0, 0, 0)
    hayBale(b, far, 0, 0, 2.3)
    hayBale(b, far, 0, 1.15, 1.2)
    b.rework(from, (v) => v.set(v.x * 0.86, v.y, v.z - 1.2))
  })
}

/**
 * Old wheel marks in a dirt road. The road's own surface has ruts on the line
 * that racers take; these wander, come and go, and are hardly darker.
 */
export function tracks(stage: Stage, s0: number, s1: number) {
  const ruts = [
    (s: number) => -3.4 + Math.sin(s / 27) * 1.1,
    (s: number) => 2.6 + Math.sin(s / 21 + 2) * 1.4,
  ]
  ruts.forEach((line, k) => {
    for (let s = s0, i = 0; s < s1; i++) {
      const long = 12 + hash(i * 3.3 + k) * 22
      const end = Math.min(s1, s + long)
      for (const off of [-0.95, 0.95])
        strip(
          stage,
          s,
          end,
          (t) => line(t) + off,
          // Narrow at both ends.
          (t) => 0.46 * Math.min(1, (t - s) / 5, (end - t) / 5),
          (t) => (hash(Math.floor(t / 2) * 1.7) < 0.5 ? '#b5824c' : '#bd8a53'),
        )
      s = end + 7 + hash(i * 5.1 + k) * 12
    }
  })
}

export function* litter(stage: Stage) {
  tracks(stage, 274, 508)
  yield 'wheel marks'

  // Squashed and spilled oranges, all the way up to the truck.
  for (let i = 0; i < 26; i++) {
    const s = 296 + i * 7.6 + hash(i * 3.1) * 4
    const lat = (hash(i * 5.7) - 0.5) * 15
    splat(stage, s, lat, 0.75 + hash(i * 2.3) * 0.75)
  }
  for (let i = 0; i < 46; i++) {
    const s = 292 + hash(i * 1.9) * 206
    const p = stage.sample(s)
    const side = i % 2 ? 1 : -1
    const wall = Math.min(9.4, reach(p, side))
    const lat = side * (wall - 0.3 - hash(i * 4.3) * 1.5)
    const r = 0.24 + hash(i * 8.1) * 0.2
    const [x, y, z] = onto(stage, s, lat, r * 0.85)
    stage.plot.at(s).forEach((b, level) => {
      if (level && i % 2) return
      b.glow = 0.1
      ball(
        b,
        i % 3 ? ORANGE : PEEL,
        x,
        y,
        z,
        r,
        undefined,
        level ? 5 : 8,
        level ? 3 : 5,
      )
      b.glow = 0
    })
  }
  yield 'spilled oranges'
  // Leaves that the wind has swept together.
  for (let i = 0; i < 90; i++) {
    const s = 290 + hash(i * 2.7) * 210
    const lat = (hash(i * 6.1) - 0.5) * 18
    const a = hash(i) * 6
    const [b] = stage.plot.at(s)
    const c = ink(pickOf(['#2b7734', '#4f9a3a', '#c9a04f'], i))
    const v = [
      onto(stage, s + Math.cos(a) * 0.3, lat + Math.sin(a) * 0.3, 0.05),
      onto(stage, s - Math.sin(a) * 0.13, lat + Math.cos(a) * 0.13, 0.05),
      onto(stage, s + Math.sin(a) * 0.13, lat - Math.cos(a) * 0.13, 0.05),
      onto(stage, s - Math.cos(a) * 0.3, lat - Math.sin(a) * 0.3, 0.05),
    ].map((o) => b.vert(...o, c))
    b.quad(v[2], v[0], v[3], v[1])
  }

  yield 'leaves'
  for (const s of [312, 390, 452]) {
    boughs(stage, s)
    yield 'old trees'
  }
  ladder(stage, 312, -1)
  ladder(stage, 390, 1)
  ladder(stage, 452, -1)
  for (const [s, side] of [
    [304, -1],
    [360, -1],
    [398, 1],
    [440, 1],
    [476, 1],
  ])
    harvest(stage, s, side, s)
  yield 'harvest'
}
