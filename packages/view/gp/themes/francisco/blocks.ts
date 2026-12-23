import type { GpBlock } from '../../../../gp/types'
import { LAMP } from '../../kit'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, plate } from '../../shapes'
import { sampleAt } from '../../course'
import type { Stage } from '../../stage'
import { lantern, type Rib, strip } from './draw'
import { hydrangea } from './flora'
import { CREAM, DEEP, GOLD, INK, LANTERN, PAPER, RED } from './palette'
import { RING } from './storeys'

/** A brick wall round a bed of hydrangeas. */
function bed(stage: Stage, b: GpBlock) {
  // Three beds in a row make one: only the last is as wide as it looks.
  for (let s = b.s0; s < b.s1; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, Math.min(b.s1, s + 2))
    const rib: Rib[] = [
      [b.lat0, -0.1, '#c98a74', KIND.brick],
      [b.lat0, 0.62, CREAM],
      [b.lat0 + 0.32, 0.66, '#4f8a4a', KIND.leaf],
      [b.lat1 - 0.32, 0.66, CREAM],
      [b.lat1, 0.62, '#c98a74', KIND.brick],
      [b.lat1, -0.1, CREAM],
    ]
    for (const bag of stage.plot.at(s)) strip(bag, p, q, rib)
  }
  // Both ends of the wall.
  for (const [s, front] of [
    [b.s0, true],
    [b.s1, false],
  ] as const) {
    const at = stage.onRoad(s, (b.lat0 + b.lat1) / 2)
    stage.stand(at, (bag) => {
      bag.kind = KIND.brick
      bag.box('#c98a74', 0, 0.25, front ? 0 : 0, b.lat1 - b.lat0, 0.78, 0.24)
      bag.kind = KIND.plain
    })
  }
  const wide = b.lat1 - b.lat0
  const rows = Math.max(1, Math.round(wide / 2.1))
  for (let s = b.s0 + 1.2; s < b.s1 - 0.6; s += 2.1)
    for (let k = 0; k < rows; k++) {
      const lat = b.lat0 + ((k + 0.5) * wide) / rows
      const seed = s * 1.7 + k * 5.1
      if (overlapped(stage, b, s, lat)) continue
      const at = stage.onRoad(s, lat)
      stage.stand({ ...at, y: at.y + 0.5 }, (bag, far) => {
        if (far && k % 2) return
        hydrangea(bag, far, 1.02 + hash(seed) * 0.35, seed, true)
      })
    }
}

/** Has an earlier, narrower bed planted this spot already? */
function overlapped(stage: Stage, me: GpBlock, s: number, lat: number) {
  for (const o of stage.track.blocks) {
    if (o === me) return false
    if (
      o.look === 'bed' &&
      s > o.s0 &&
      s < o.s1 &&
      lat > o.lat0 &&
      lat < o.lat1
    )
      return true
  }
  return false
}

/** A low white wall with stone caps between the lane and the stairs. */
function stairwall(stage: Stage, b: GpBlock) {
  for (let s = b.s0; s < b.s1; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    const rib: Rib[] = [
      [b.lat0, -0.1, CREAM, KIND.stucco],
      [b.lat0, 1, '#a9b0ba'],
      [b.lat0 - 0.06, 1.16, '#c3c9d1'],
      [b.lat1 + 0.06, 1.16, '#a9b0ba'],
      [b.lat1, 1, CREAM, KIND.stucco],
      [b.lat1, -0.1, CREAM],
    ]
    for (const bag of stage.plot.at(s)) strip(bag, p, q, rib)
  }
  for (const s of [b.s0, b.s1])
    stage.stand(stage.onRoad(s, (b.lat0 + b.lat1) / 2), (bag, far) => {
      bag.box(CREAM, 0, 0.7, 0, 1.5, 1.8, 0.9)
      bag.box('#a9b0ba', 0, 1.66, 0, 1.8, 0.2, 1.2)
      bag.glow = 0.5
      ball(bag, '#ffb84a', 0, 2.15, 0, 0.42, 0.42, far ? 5 : 8, 5)
      bag.glow = 0
      stage.lamp(stage.onRoad(s, 2.4), '#ffb84a', 9, 0.8, 2.2)
    })
  // Real steps on the right: treads that stand out of the slope.
  for (let s = b.s0 + 2; s < b.s1 - 2; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    const rise = (p.y - q.y) / 2
    if (rise < 0.03) continue
    const [near] = stage.plot.at(s)
    strip(
      near,
      p,
      q,
      [
        [3.05, 0, CREAM],
        [7.7, 0, CREAM],
      ].map(
        ([l, h]) =>
          [
            l as number,
            (h as number) + 0.02,
            (s / 2) % 2 ? '#e9dfcc' : '#d3c7b2',
            KIND.rock,
          ] as Rib,
      ),
      [
        [3.05, rise * 2 - 0.02, CREAM],
        [7.7, rise * 2 - 0.02, CREAM],
      ] as unknown as Rib[],
    )
    // The riser at the end of the tread.
    const at = stage.onRoad(s + 2, 5.38)
    stage.close(at, (bag) =>
      bag.box('#a4988a', 0, rise - 0.02, 0.03, 4.65, rise * 2, 0.06),
    )
  }
}

/** Red pillars with lattice between them: the lantern hall behind the balcony. */
function colonnade(stage: Stage, b: GpBlock) {
  const mid = (b.lat0 + b.lat1) / 2
  const [plum, dark] = ['#7a4cb8', '#4a2f72']
  for (let s = b.s0 + 1, k = 0; s < b.s1; s += 5, k++) {
    const at = stage.onRoad(s, mid)
    // Nothing stands between the balcony and the wrestlers but a low fence.
    const open = Math.abs(s - RING.s) < 11
    stage.stand(at, (bag, far) => {
      if (!open) {
        bag.glow = 0.08
        bag.tube(plum, 0, -0.3, 0, 0.62, 0, 12.7, 0, 0.55, far ? 5 : 9, false)
        bag.glow = 0
        bag.box(PAPER, 0, 8.6, 0, 1.3, 0.5, 1.3)
      } else bag.tube(plum, 0, -0.3, 0, 0.5, 0, 1.6, 0, 0.42, far ? 5 : 9)
      bag.box(dark, 0, 0.2, 0, 1.5, 0.8, 1.5)
      bag.box(GOLD, 0, 0.7, 0, 1.55, 0.14, 1.55)
      if (s + 5 >= b.s1) return
      bag.box(GOLD, 0, 1.15, -2.5, 0.26, 0.2, 4)
      // The curtain that hangs over every ring, white crests on violet.
      bag.sway = 0.1
      bag.phase = hash(k)
      bag.box('#8a5ad0', 0, 9.4, -2.5, 0.12, 2, 5)
      bag.sway = 0
      bag.phase = 0
      if (far) return
      bag.box(dark, 0, 0.35, -2.5, 0.26, 0.24, 4)
      for (const z of [-1.1, -2, -3, -3.9])
        bag.box(dark, 0, 0.7, z, 0.14, 0.7, 0.14)
      bag.box(PAPER, 0, 9.4, -2.5, 0.18, 0.9, 0.9, { x: Math.PI / 4 })
    })
  }
}

/** The biggest bowl of ramen in town. Karts go round it. */
function bowl(stage: Stage, b: GpBlock) {
  const at = stage.onRoad((b.s0 + b.s1) / 2, (b.lat0 + b.lat1) / 2)
  const r = (b.lat1 - b.lat0) / 2
  stage.stand(at, (bag, far) => {
    const n = far ? 10 : 24
    // Longer than wide, like the island it stands on.
    const from = bag.pos.length
    bag.kind = KIND.gloss
    lathe(
      bag,
      (j, k) =>
        j === 1
          ? k % 4 < 2
            ? RED
            : PAPER
          : j === 2
            ? GOLD
            : j === 0
              ? INK
              : '#b3261c',
      0,
      -0.2,
      0,
      [
        [r * 0.62, 0],
        [r * 0.74, 0.7],
        [r * 0.98, 2.2],
        [r * 1.02, 2.9],
        [r * 0.93, 2.9],
        [r * 0.86, 2.3],
      ],
      n,
    )
    bag.kind = KIND.plain
    bag.glow = 0.1
    lathe(
      bag,
      '#e8932f',
      0,
      2.25,
      0,
      [
        [r * 0.88, 0],
        [0, 0.02],
      ],
      n,
    )
    bag.glow = 0
    // Noodles, two halves of an egg, fish cake, seaweed and spring onion.
    for (let i = 0; i < (far ? 5 : 16); i++) {
      const a = i * 1.9
      const q = r * (0.2 + 0.42 * hash(i * 3))
      bag.tube(
        '#ffe08a',
        Math.cos(a) * q,
        2.3,
        Math.sin(a) * q,
        0.2,
        Math.cos(a + 1.3) * q,
        2.75 + hash(i) * 0.4,
        Math.sin(a + 1.3) * q,
        0.2,
        4,
        false,
      )
      bag.tube(
        '#ffd56a',
        Math.cos(a + 1.3) * q,
        2.75 + hash(i) * 0.4,
        Math.sin(a + 1.3) * q,
        0.2,
        Math.cos(a + 2.3) * q,
        2.25,
        Math.sin(a + 2.3) * q,
        0.2,
        4,
        false,
      )
    }
    for (const x of [-1, 1]) {
      const [ex, ez] = [x * r * 0.42, r * 0.36 * x]
      ball(bag, PAPER, ex, 2.5, ez, 1.05, 0.62, far ? 6 : 12, 6)
      lathe(
        bag,
        '#ff9f2e',
        ex,
        3.04,
        ez,
        [
          [0.55, 0],
          [0.42, 0.14],
          [0, 0.18],
        ],
        far ? 5 : 10,
      )
    }
    plate(
      bag,
      '#1f4a3a',
      [
        [-1.3, 2],
        [1.3, 2],
        [1.3, 5],
        [-1.3, 5],
      ],
      -r * 0.6,
      -r * 0.6 - 0.16,
    )
    if (!far)
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4
        bag.box(
          i % 2 ? '#7fc84a' : '#b8e07a',
          Math.cos(a) * r * 0.62,
          2.42,
          Math.sin(a) * r * 0.62,
          0.42,
          0.18,
          0.42,
          { y: a },
        )
      }
    const long = (b.s1 - b.s0) / (b.lat1 - b.lat0)
    bag.rework(from, (v) => v.setZ(v.z * long))
  })
  stage.lamp(at, '#ffb04a', 14, 1.4, 4)
}

/** A stone gate that sank into the pond long ago. */
function gate(stage: Stage, b: GpBlock) {
  const mid = (b.lat0 + b.lat1) / 2
  const at = stage.onRoad((b.s0 + b.s1) / 2, mid)
  stage.stand({ ...at, y: 0 }, (bag, far) => {
    const low = at.p.y - 0.5
    bag.kind = KIND.rock
    bag.wet = 1
    for (const z of [-2.2, 2.2])
      bag.tube(
        '#7f929a',
        0,
        low,
        z,
        1.7,
        0,
        6.6,
        z * 0.9,
        1.35,
        far ? 6 : 10,
        false,
      )
    bag.box('#6b7d86', 0, low + 0.8, 0, 4, 2, 8)
    bag.box('#8a9ca2', 0, 3.4, 0, 1.5, 1.1, 8)
    bag.wet = 0
    // Moss where the water stood.
    bag.kind = KIND.leaf
    if (!far)
      for (const z of [-2.2, 2.2])
        bag.tube('#5f8f5a', 0, 0.1, z, 1.62, 0, 0.9, z, 1.5, 10, false)
    bag.kind = KIND.plain
  })
  if (mid < 0) return
  for (const x of [-4.6, 4.6]) {
    const o = stage.onRoad((b.s0 + b.s1) / 2 - 1, x)
    stage.stand({ ...o, y: 0 }, (bag, far) =>
      lantern(bag, far, 0, 5.9, 1.4, 0.8, LANTERN[x < 0 ? 0 : 2]),
    )
    stage.lamp({ ...o, y: 0 }, '#ff9a55', 15, 1.5, 4)
  }
  // One lintel spans both pillars, high above every wave.
  const top = stage.onRoad((b.s0 + b.s1) / 2, 0)
  stage.stand({ ...top, y: 0 }, (bag, far) => {
    bag.kind = KIND.rock
    const n = far ? 2 : 8
    for (const [y, h, d, wide] of [
      [6.6, 1.2, 6, 11.4],
      [7.9, 1.5, 7.2, 12.6],
    ])
      for (let i = 0; i < n; i++) {
        const at = (u: number) =>
          [u * wide, y + 1.3 * Math.abs(u) ** 2.6] as const
        const [x0, y0] = at(-1 + (2 * i) / n)
        const [x1, y1] = at(-1 + (2 * (i + 1)) / n)
        bag.box(
          y > 7 ? '#75878f' : '#8a9ca2',
          (x0 + x1) / 2,
          (y0 + y1) / 2,
          0,
          Math.hypot(x1 - x0, y1 - y0) + 0.05,
          h,
          d,
          { z: Math.atan2(y1 - y0, x1 - x0) },
        )
      }
    bag.kind = KIND.leaf
    if (!far)
      for (const x of [-7, -2, 5, 9])
        bag.lump('#5f9a58', x, 8.9 + Math.abs(x) * 0.05, 1, 1.8, 0.4, 1.6, x)
    bag.kind = KIND.plain
  })
  void LAMP
}

const DRAW: Record<string, (stage: Stage, b: GpBlock) => void> = {
  bed,
  stairwall,
  colonnade,
  bowl,
  gate,
}

export function block(stage: Stage, b: GpBlock): boolean {
  const draw = DRAW[b.look ?? '']
  draw?.(stage, b)
  return !!draw
}
export type { Bag }
