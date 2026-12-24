import type * as T from 'three'
import {
  CABLES,
  franciscoCourse,
  JAPANTOWN,
} from '../../../../gp/courses/francisco'
import type { GpRail } from '../../../../gp/rides/types'
import { withDetail } from '../../../geometry'
import { blend, egg, pill } from '../../../cast/anatomy'
import { type Clay, limb, type Rib, split } from '../../../cast/clay'
import { MAT } from '../../../cast/mats'
import { onLine } from '../../cables'
import { type Actor, actor, part } from '../../cast'
import { type Bag, ease, hash, ink, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import type { Act, Frame } from '../../theme'
import { ISLAND, onBridge } from './coast'
import { traffic } from './machines'
import { CREAM, DUSK, GOLD, INK, ORANGE, PAPER, RED } from './palette'

/**
 * Everything that lives under and around the bridge, and that nobody runs into:
 * traffic on the deck, ships, painters, sea lions and the golden cable.
 */

const { lip: LIP, leap, cables: DOWN, deck: DECK } = JAPANTOWN
const ON = LIP + leap
const wave = Math.sin
const clamp = (v: number) => Math.max(0, Math.min(1, v))

/** Where the karts are. The effects write it down once a frame. */
export const SEEN: number[] = []

type Life = { a: Actor; play(f: Frame): boolean | void }
type P3 = readonly [number, number, number]

/** A skin over rings of points, which run round the shape clockwise. */
function loft(
  b: Bag,
  color: (ring: number, k: number) => string,
  rings: P3[][],
) {
  for (let r = 0; r + 1 < rings.length; r++) {
    const n = rings[r].length
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n
      const c = ink(color(r, k))
      const at = (p: P3) => b.vert(p[0], p[1], p[2], c)
      b.quad(
        at(rings[r][k]),
        at(rings[r][m]),
        at(rings[r + 1][k]),
        at(rings[r + 1][m]),
      )
    }
  }
}

const BOXES = [
  '#d9482f',
  '#2f6fae',
  '#e7b23a',
  '#3f8f6a',
  '#8b5bb0',
  '#e8e4da',
  '#e27a34',
  '#4aa3b8',
]

/** The EVER LATE, 84 m of other people's shopping. Her bow points along -z. */
export function freighter(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    // Hull: fine at the bow, square at the stern.
    const n = far ? 7 : 16
    const ring = (z: number): P3[] => {
      const u = (z + 43) / 85
      const wide = 7.4 * Math.min(1, (u * 3.4) ** 0.55)
      const sheer = 4.6 + 2.2 * Math.max(0, 1 - u * 5) ** 1.6
      const keel = 0.62 + 0.38 * Math.min(1, u * 4)
      return [
        [-wide, sheer, z],
        [wide, sheer, z],
        [wide * 0.98, 1.2, z],
        [wide * keel, -2, z],
        [-wide * keel, -2, z],
        [-wide * 0.98, 1.2, z],
      ]
    }
    const zs = Array.from(
      { length: n + 1 },
      (_, i) => -43 + 85 * (i / n) ** 1.4,
    )
    b.kind = KIND.gloss
    loft(
      b,
      (_, k) =>
        k === 0 ? '#6d5a52' : k === 2 || k === 4 ? '#a8372a' : '#20506e',
      zs.map(ring),
    )
    b.box('#20506e', 0, 1.6, 42, 14.6, 6.4, 0.6)
    // A white line along each side.
    for (const s of [-1, 1]) b.box(PAPER, s * 7.42, 3.4, 12, 0.12, 0.36, 58)
    // Containers, stacked by somebody who was in a hurry.
    b.kind = KIND.metal
    let i = 0
    for (let row = 0; row < 8; row++)
      for (let col = 0; col < 5; col++) {
        const high = 1 + Math.floor(hash(row * 7 + col * 3 + 1) * 3.2)
        for (let k = 0; k < high; k++, i++) {
          const z = -31 + row * 6.6
          if (row === 0 && Math.abs(col - 2) > 1) continue
          b.box(
            BOXES[Math.floor(hash(i * 5 + 2) * BOXES.length)],
            (col - 2) * 2.7,
            5.95 + k * 2.55,
            z,
            2.56,
            2.45,
            6.2,
          )
        }
      }
    // The bridge at the stern, with wings and a funnel.
    b.kind = KIND.gloss
    b.box(PAPER, 0, 8, 28, 12.4, 7, 7)
    b.box(PAPER, 0, 12.1, 26.6, 15.4, 1.3, 4)
    b.box(ORANGE, 0, 11.3, 28, 12.6, 0.4, 7.2)
    b.box('#20506e', 0, 11.4, 35, 5, 6, 4)
    b.box(GOLD, 0, 13, 35, 5.1, 1.2, 4.1)
    b.kind = KIND.glass
    b.box('#ffe2a0', 0, 12.3, 24.7, 14.6, 0.7, 0.4)
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 6; x++) {
        b.phase = hash(y * 9 + x)
        b.box('#ffd98a', (x - 2.5) * 1.9, 6 + y * 1.9, 24.45, 1, 0.8, 0.12)
      }
    b.phase = 0
    b.kind = KIND.steel
    b.tube(PAPER, 0, 12.6, 27, 0.18, 0, 15.2, 27, 0.1, 6)
    b.tube(PAPER, 0, 6, -38, 0.2, 0, 11, -38, 0.12, 6)
    b.kind = KIND.plain
    b.glow = 1
    ball(b, '#ff4a3a', -7.8, 12.4, 26, 0.3, 0.3, 8, 5)
    ball(b, '#4aff8a', 7.8, 12.4, 26, 0.3, 0.3, 8, 5)
    ball(b, '#fff3c8', 0, 11.2, -38, 0.34, 0.34, 8, 5)
    b.glow = 0
  })
  return root
}

/** Little junks with red sails. Their lanterns are lit, their crews asleep. */
export const junks = (count: number) => (far: boolean) => {
  const root = joint(null, 0, 0, 0)
  const n = far ? 6 : 14
  for (let i = 0; i < count; i++)
    joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.wood
      const hull = (z: number): P3[] => {
        const u = (z + 5) / 10
        const wide = 1.7 * Math.sin(Math.PI * (0.12 + 0.8 * u)) ** 0.7
        const top = 0.9 + 1.5 * (2 * u - 1) ** 2 * (u > 0.5 ? 1.3 : 0.8)
        return [
          [-wide, top, z],
          [wide, top, z],
          [wide * 0.6, -0.5, z * 0.9],
          [-wide * 0.6, -0.5, z * 0.9],
        ]
      }
      loft(
        b,
        (_, k) => (k === 0 ? '#b9824c' : '#7a3f2a'),
        Array.from({ length: n + 1 }, (_, k) => hull(-5 + (10 * k) / n)),
      )
      b.box('#7a3f2a', 0, 1.6, 4.9, 2.2, 1.7, 0.3)
      b.box('#5b3322', 0, 2, 2.9, 2, 1.4, 2.2)
      for (const [z, high, wide] of [
        [-1.2, 9.4, 3],
        [2.4, 7, 2.2],
      ]) {
        b.kind = KIND.wood
        b.tube('#8a5a34', 0, 0.6, z, 0.16, 0, high, z, 0.09, 7)
        // Battened sails, like the wings of a bat.
        b.kind = KIND.fabric
        const rows = 6
        const edge = (v: number) =>
          [-wide * (0.42 + 0.1 * v), wide * (1.02 - 0.62 * v * v)] as const
        for (let k = 0; k < rows; k++) {
          const [v0, v1] = [k / rows, (k + 1) / rows]
          const [a0, a1] = edge(v0)
          const [c0, c1] = edge(v1)
          const y = (v: number) => 1.9 + (high - 2.2) * v
          plate(
            b,
            i % 3 === 2 ? '#f0d9a8' : k % 2 ? '#c93a28' : '#d9482f',
            [
              [a0, y(v0)],
              [a1, y(v0)],
              [c1, y(v1)],
              [c0, y(v1)],
            ],
            z - 0.14,
            z - 0.08,
          )
          if (!far) b.tube('#6b3a22', a0, y(v0), z, 0.05, a1, y(v0), z, 0.05, 4)
        }
      }
      b.kind = KIND.plain
      b.glow = 1
      lathe(
        b,
        '#ffb04a',
        0,
        2.6,
        5.2,
        [
          [0.16, 0],
          [0.36, 0.3],
          [0.36, 0.6],
          [0.16, 0.9],
        ],
        far ? 6 : 12,
      )
      b.glow = 0
    }).name = `junk${i}`
  return root
}

/** Whoever drives below looks up now and then. */
const CARS = 9
export function jam(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < CARS; i++) {
    const one = traffic(i)(far)
    one.name = `car${i}`
    root.add(one)
  }
  return root
}

/** Two painters in overalls. Local -z is where the karts come from. */
export const painters = (count: number) => (far: boolean) => {
  const root = joint(null, 0, 0, 0)
  const n = far ? 8 : 18
  for (let i = 0; i < count; i++) {
    const one = joint(root, 0, 0, 0)
    one.name = `painter${i}`
    const skin = ['#d99a6c', '#8a5636'][i % 2]
    const body = joint(one, 0, 0, 0, (b) => {
      b.kind = KIND.fabric
      for (const s of [-1, 1]) {
        lathe(
          b,
          '#f4f1e8',
          s * 0.17,
          0.1,
          0,
          [
            [0.12, 0],
            [0.14, 0.4],
            [0.17, 0.86],
          ],
          n,
        )
        b.kind = KIND.rubber
        ball(b, '#4a3a34', s * 0.18, 0.09, -0.07, 0.13, 0.1, n, 6)
        b.kind = KIND.fabric
      }
      lathe(
        b,
        (j) => (j < 3 ? '#f4f1e8' : i ? '#4fa3d8' : '#e8b23a'),
        0,
        0.86,
        0,
        [
          [0.3, 0],
          [0.34, 0.2],
          [0.33, 0.42],
          [0.31, 0.5],
          [0.27, 0.68],
          [0.1, 0.76],
        ],
        n,
      )
      // The bib of the overalls, and paint all over it.
      b.box('#f4f1e8', 0, 1.36, -0.27, 0.36, 0.34, 0.1)
      for (let k = 0; k < 5; k++)
        ball(
          b,
          ORANGE,
          (hash(k + i * 9) - 0.5) * 0.4,
          0.9 + hash(k * 3) * 0.6,
          -0.31,
          0.05,
          0.04,
          7,
          4,
        )
      b.kind = KIND.plain
    })
    body.name = `body${i}`
    joint(body, 0, 1.62, 0, (b) => {
      ball(b, skin, 0, 0.24, 0, 0.27, 0.29, n, far ? 6 : 12)
      ball(b, skin, 0, 0.2, -0.28, 0.06, 0.06, 8, 5)
      for (const s of [-1, 1]) {
        ball(b, PAPER, s * 0.105, 0.3, -0.225, 0.075, 0.085, 10, 7)
        ball(b, '#2a2030', s * 0.105, 0.3, -0.29, 0.035, 0.04, 8, 5)
      }
      // A round mouth: oh!
      ball(b, '#7a2f30', 0, 0.09, -0.24, 0.07, 0.08, 9, 6)
      // A cap folded from newspaper.
      b.kind = KIND.fabric
      plate(
        b,
        '#f1ead6',
        [
          [-0.36, 0.4],
          [0.36, 0.4],
          [0, 0.84],
        ],
        -0.12,
        0.12,
      )
      b.box('#d8cfb8', 0, 0.42, 0, 0.74, 0.1, 0.42)
      b.kind = KIND.plain
    }).name = `head${i}`
    for (const s of [-1, 1])
      joint(body, s * 0.3, 1.5, 0, (b) => {
        b.kind = KIND.fabric
        pipe(
          b,
          i ? '#4fa3d8' : '#e8b23a',
          [
            [0, 0, 0],
            [s * 0.08, -0.16, -0.04],
            [s * 0.1, -0.3, -0.1],
          ],
          0.1,
          far ? 5 : 10,
        )
        b.kind = KIND.plain
        pipe(
          b,
          skin,
          [
            [s * 0.1, -0.28, -0.08],
            [s * 0.08, -0.44, -0.2],
            [s * 0.05, -0.54, -0.34],
          ],
          0.065,
          far ? 5 : 9,
        )
        ball(b, skin, s * 0.05, -0.56, -0.38, 0.09, 0.09, 9, 6)
        if (s > 0) {
          // A brush, loaded with international orange.
          b.kind = KIND.wood
          b.tube('#c98d52', 0.05, -0.56, -0.36, 0.03, 0.05, -0.5, -0.8, 0.03, 6)
          b.kind = KIND.gloss
          b.box(ORANGE, 0.05, -0.49, -0.92, 0.22, 0.07, 0.24)
          b.kind = KIND.plain
        }
      }).name = `arm${i}${s < 0 ? 'l' : 'r'}`
  }
  return root
}

const PIECES = 14
/** A fifth cable, all of gold, that comes down from the sky on the last lap. */
function golden(stage: Stage) {
  const ride = franciscoCourse.rides!.find(
    (r) => r.kind === 'rail' && r.look === 'bridge',
  ) as GpRail
  const line = ride.lines[CABLES.length]
  const from = line.at[0][0]
  const step = (line.at[line.at.length - 1][0] - from) / PIECES
  const make = (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < PIECES; i++) {
      const s0 = from + i * step
      const o = onLine(stage.track, line, s0, 0, -0.16)
      const { x, y, z } = o
      joint(root, x, y, z, (b) => {
        const rows = far ? 3 : 9
        const at = (k: number) => {
          const p = onLine(stage.track, line, s0 + (step * k) / rows, 0, -0.16)
          return [p.x - x, p.y - y, p.z - z] as const
        }
        b.kind = KIND.gloss
        b.glow = 0.55
        pipe(
          b,
          GOLD,
          Array.from({ length: rows + 1 }, (_, k) => at(k)),
          0.36,
          far ? 6 : 14,
        )
        // A ribbon of light winds round it.
        b.glow = 1
        if (!far)
          pipe(
            b,
            '#ff5a2a',
            Array.from({ length: 55 }, (_, k) => {
              const p = at((k / 54) * rows)
              const a = (k / 54) * Math.PI * 6
              return [
                p[0] + Math.cos(a) * 0.41,
                p[1] + Math.sin(a) * 0.41,
                p[2],
              ] as const
            }),
            0.06,
            5,
          )
        b.glow = 0
        b.kind = KIND.plain
      }).name = `piece${i}`
    }
    return root
  }
  return { make, line }
}

const FUR = '#7a5238'
const WET = '#5b3a28'

/** A sea lion, 2.4 m of opinion, nose up. It faces -z. */
function lion(c: Clay, tone: string, k: number) {
  const p = c.at(0, 0, 0, {}, k)
  const body = blend(
    0.3,
    pill([0, 0.24, 1.5], [0, 0.46, 0.3], 0.14, 0.44),
    pill([0, 0.46, 0.3], [0, 0.95, -0.3], 0.44, 0.34),
    pill([0, 0.95, -0.3], [0, 1.5, -0.5], 0.32, 0.22),
    egg(0, 1.62, -0.58, 0.25, 0.23, 0.32),
    egg(0, 1.58, -0.84, 0.13, 0.11, 0.16),
  )
  p.as(MAT.fur, 0.75, 0.012, 1).sculpt(
    (_x, y, z) => split(tone, '#c79a6c', (0.3 - y - z * 0.4) * 3),
    body,
    [0, 0.85, -0.12],
    1.9,
    { fine: 1.2 },
  )
  p.both((q) => {
    const fin: Rib[] = [
      [0.26, 0.55, -0.12, 0.17, 0.09],
      [0.5, 0.3, -0.2, 0.2, 0.06],
      [0.78, 0.07, -0.34, 0.17, 0.04],
      [0.96, 0.03, -0.5, 0.05, 0.02],
    ]
    q.as(MAT.skin, 0.6).skin(WET, fin, { across: [0.3, 0, 1], steps: 10 })
    q.as(MAT.skin, 0.6).skin(
      WET,
      [
        [0.04, 0.2, 1.4, 0.08, 0.05],
        [0.2, 0.1, 1.7, 0.15, 0.04],
        [0.36, 0.06, 1.95, 0.05, 0.02],
      ],
      { across: [1, 0, -0.5], steps: 7 },
    )
    q.as(MAT.glass, 0.9).ball('#1a1216', 0.13, 1.7, -0.79, 0.045)
    q.as(MAT.skin, 0.5).ball(tone, 0.24, 1.63, -0.5, 0.03, 0.06, 0.03)
    for (let i = 0; i < 3; i++)
      q.as(MAT.plain, 0.4).rod(
        '#e8ddcc',
        [0.07, 1.54 - i * 0.02, -0.95],
        [0.3, 1.5 - i * 0.05, -0.9 + i * 0.05],
        0.006,
        0.002,
      )
  })
  p.as(MAT.skin, 0.95).ball('#241a1c', 0, 1.62, -0.99, 0.06, 0.045, 0.04)
  p.as(MAT.skin, 0.3).ball('#7a2f38', 0, 1.49, -0.9, 0.06, 0.04, 0.07)
}

type Berth = { x: number; y: number; z: number; yaw: number; k: number }
const herd = (berths: readonly Berth[]) => (far: boolean) => {
  const make = () => {
    const root = limb(null, 0, 0, 0)
    berths.forEach((p, i) => {
      const one = limb(root, p.x, p.y, p.z, (c) =>
        lion(c, i % 3 ? FUR : '#94694a', p.k),
      )
      one.name = `lion${i}`
      one.rotation.y = -p.yaw
    })
    return root as T.Group
  }
  const root = withDetail(far ? 3 : 1, make)
  root.userData.doll = { weave: 1.2 }
  return root
}

/** Rafts at which sea lions meet: station and metres right of the bridge. */
const RAFTS = [
  { s: 1196, lat: 21, turn: 0.4 },
  { s: 1222, lat: -21, turn: -0.5 },
  { s: 1236, lat: 20, turn: 0.2 },
] as const
const raftAt = (stage: Stage, r: (typeof RAFTS)[number]) => {
  const p = stage.sample(r.s)
  return {
    x: p.x - p.nx * r.lat,
    y: 0.5,
    z: p.z - p.nz * r.lat,
    yaw: p.yaw + r.turn,
    s: r.s,
    p,
  }
}

/** On the island: a lighthouse in red and white, and the keeper's house. */
const LIGHT = { x: ISLAND.x + 15, z: ISLAND.z + 13, high: 27 } as const
/** The lamp of the lighthouse. Its height is known once it stands. */
export const BEACON = { x: LIGHT.x as number, y: 0, z: LIGHT.z as number }

function lighthouse(stage: Stage) {
  const y = stage.land.height(LIGHT.x, LIGHT.z) - 0.6
  const s = 1140
  BEACON.y = y + LIGHT.high
  const at = { x: LIGHT.x, y, z: LIGHT.z, yaw: 0.5, s, p: stage.sample(s) }
  stage.stand(at, (b, far) => {
    const n = far ? 10 : 28
    const H = LIGHT.high
    b.kind = KIND.stucco
    lathe(
      b,
      '#c9c3b6',
      0,
      0,
      0,
      [
        [5.2, 0],
        [4.6, 1.6],
        [3.9, 2],
      ],
      n,
    )
    const bands = 6
    const r = (v: number) => 3.6 - 1.5 * v ** 0.8
    for (let k = 0; k < bands; k++)
      lathe(
        b,
        k % 2 ? RED : PAPER,
        0,
        2 + ((H - 4) * k) / bands,
        0,
        [
          [r(k / bands), 0],
          [r((k + 1) / bands), (H - 4) / bands],
        ],
        n,
      )
    // The gallery, its rail and the lamp room.
    b.kind = KIND.steel
    lathe(
      b,
      DUSK,
      0,
      H - 2.2,
      0,
      [
        [2.1, 0],
        [3, 0.6],
        [3, 0.9],
        [0, 0.9],
      ],
      n,
    )
    if (!far)
      for (const h of [0.5, 1])
        hoop(b, PAPER, 0, H - 1.3 + h, 0, 2.86, 0.05, 0.05, 28)
    b.kind = KIND.plain
    b.glow = 1
    lathe(
      b,
      '#fff0b8',
      0,
      H - 1.3,
      0,
      [
        [1.5, 0],
        [1.5, 2.6],
      ],
      n,
    )
    b.glow = 0
    b.kind = KIND.gloss
    lathe(
      b,
      RED,
      0,
      H + 1.3,
      0,
      [
        [2.1, 0],
        [1.8, 0.5],
        [0.5, 1.6],
        [0.3, 2.3],
        [0, 2.4],
      ],
      n,
    )
    // Small windows that climb with the stairs.
    b.kind = KIND.glass
    for (let k = 0; k < 4; k++) {
      const v = (k + 0.5) / 4.6
      const a = 1.2 + k * 0.9
      b.box(
        '#ffd98a',
        Math.sin(a) * (r(v) - 0.05),
        3 + (H - 5) * v,
        Math.cos(a) * (r(v) - 0.05),
        0.8,
        1.2,
        0.8,
        { y: a },
      )
    }
    // The keeper's house, with a red door: he knows Jake.
    b.kind = KIND.stucco
    b.box(CREAM, -8.4, 2.6, 1, 7, 3.6, 5)
    b.kind = KIND.roof
    for (const q of [-1, 1])
      b.box('#b4442f', -8.4, 5.2, 1 + q * 1.5, 7.8, 0.3, 3.7, { x: q * 0.62 })
    b.kind = KIND.gloss
    b.box(RED, -8.4, 1.9, -1.56, 1.1, 2.1, 0.14)
    b.kind = KIND.glass
    for (const x of [-10.6, -6.2])
      b.box('#ffd98a', x, 2.7, -1.54, 1.2, 1.2, 0.12)
    b.kind = KIND.plain
  })
  stage.lamp(
    { x: LIGHT.x, y, z: LIGHT.z },
    '#fff0c0',
    34,
    1.6,
    LIGHT.high * 0.8,
  )
}

/** Planks on barrels. Somebody has put up a sign. */
function rafts(stage: Stage) {
  for (const r of RAFTS) {
    const at = raftAt(stage, r)
    stage.stand(at, (b, far) => {
      b.kind = KIND.wood
      for (let i = 0; i < 9; i++)
        b.box(
          ['#a9825a', '#b98f64', '#9c774f'][i % 3],
          (i - 4) * 1.02,
          0,
          0,
          0.98,
          0.24,
          7.4,
        )
      if (far) return
      b.kind = KIND.metal
      for (const x of [-3.6, 0, 3.6])
        b.tube(INK, x, -0.5, -3.3, 0.5, x, -0.5, 3.3, 0.5, 14)
      b.kind = KIND.plain
    })
  }
  stage.notice(1212, 11.4, 'SEA LIONS: THEY STARTED IT', 6.4, 1.4, 'warn', 3)
}

export const bay: Act = [lighthouse, rafts]

/** What lives here, for the cast. */
export function bayLife(stage: Stage, phone: boolean): Life[] {
  const out: Life[] = []
  const mid = onBridge(stage, 960, 0, 10)

  // Cars on the deck, far below whoever grinds. Those on the left come back.
  const cars = actor(jam, phone, 170)
  cars.at.set(mid.x, DECK, mid.z)
  const [IN, OUT] = [LIP + 6, DOWN - 6]
  out.push({
    a: cars,
    play(f) {
      for (let i = 0; i < CARS; i++) {
        const back = i % 2 === 0
        const lane = [-5.4, 5.4, -2, 2][i % 4]
        const v = [11, 13, 14, 16][i % 4]
        const u = (hash(i * 5 + 1) + (f.t * v) / (OUT - IN)) % 1
        const at = onBridge(
          stage,
          back ? OUT - u * (OUT - IN) : IN + u * (OUT - IN),
          lane,
          DECK + 0.05,
        )
        const o = part(cars.rig.root, `car${i}`)
        o.position.set(at.x, at.y, at.z)
        o.rotation.y = -at.yaw + (back ? Math.PI : 0)
        o.scale.setScalar(clamp(u * 24) * clamp((1 - u) * 24) + 0.001)
      }
    },
  })

  // A freighter passes under mid-span. She has right of way, and knows it.
  const ship = actor(freighter, phone, 46)
  const under = onBridge(stage, 958, 0, 0)
  out.push({
    a: ship,
    play(f) {
      const u = (f.t / 74 + 0.3) % 1
      const lat = -210 + u * 380
      const at = onBridge(stage, 958 + wave(u * 3) * 6, lat, 0)
      const o = ship.rig.root
      o.position.set(
        at.x,
        wave(f.t * 0.7) * 0.25 - (1 - clamp(u * 9)) * 22,
        at.z,
      )
      o.position.y -= (1 - clamp((1 - u) * 9)) * 22
      o.rotation.set(wave(f.t * 0.5) * 0.006, -under.yaw - Math.PI / 2, 0)
      ship.at.copy(o.position)
    },
  })

  const FLEET = 5
  const boats = actor(junks(FLEET), phone, 150)
  const moor = [
    [900, 34],
    [936, -44],
    [1004, 30],
    [1040, -32],
    [1088, 40],
  ].map(([s, lat]) => onBridge(stage, s, lat, 0))
  boats.at.set(mid.x, 4, mid.z)
  out.push({
    a: boats,
    play(f) {
      moor.forEach((m, i) => {
        const o = part(boats.rig.root, `junk${i}`)
        const w = f.t * 0.05 + i * 1.7
        o.position.set(
          m.x + Math.cos(w) * 9,
          0.2 + wave(f.t * 0.9 + i) * 0.22,
          m.z + wave(w) * 9,
        )
        o.rotation.set(
          wave(f.t * 0.8 + i) * 0.05,
          -w - Math.PI,
          wave(f.t * 0.7 + i * 2) * 0.07,
          'YXZ',
        )
      })
    },
  })

  // Painters: hard at work until somebody comes along the cable.
  const track = stage.track
  const ride = track.rides!.find(
    (r) => r.kind === 'rail' && r.look === 'bridge',
  ) as GpRail
  const spots = (ride.snags ?? [])
    .filter((g) => g.look === 'painter')
    .map((g) => ({
      s: g.s,
      ...onLine(track, ride.lines[g.line], g.s, -0.45, 0.42),
      start: 0,
    }))
  if (spots.length) {
    const crew = actor(painters(spots.length), phone, 70)
    crew.at.set(
      (spots[0].x + spots[spots.length - 1].x) / 2,
      spots[0].y,
      (spots[0].z + spots[spots.length - 1].z) / 2,
    )
    out.push({
      a: crew,
      play(f) {
        spots.forEach((p, i) => {
          const near = SEEN.some((s) => s > p.s - 34 && s < p.s + 5)
          p.start += ((near ? 1 : 0) - p.start) * Math.min(1, f.dt * 9)
          const u = p.start
          const o = part(crew.rig.root, `painter${i}`)
          const hop = Math.abs(wave(f.t * 11 + i))
          o.position.set(p.x, p.y + hop * 0.5 * u, p.z)
          // Back to the traffic while painting, then a quick look round.
          const yaw = Math.atan2(p.fx, -p.fz)
          o.rotation.set(0, -yaw + Math.PI * u, 0)
          for (const side of ['l', 'r']) {
            const q = side === 'l' ? -1 : 1
            part(o, `arm${i}${side}`).rotation.set(
              (side === 'r' ? 1.1 + wave(f.t * 3.4 + i) * 0.5 : 0.3) * (1 - u) +
                (2.7 + wave(f.t * 23 + q) * 0.35) * u,
              0,
              q * 0.5 * u,
            )
          }
          part(o, `head${i}`).rotation.set(
            0.12 * (1 - u) - 0.1 * u,
            wave(f.t * 0.8 + i) * 0.4 * (1 - u) + wave(f.t * 19) * 0.12 * u,
            0,
          )
        })
      },
    })
  }

  // The golden cable, piece by piece, as if somebody unrolled it.
  {
    const { make, line } = golden(stage)
    const cable = actor(make, phone, 140)
    const p = onLine(track, line, (line.at[0][0] + line.at.at(-1)![0]) / 2)
    cable.at.set(p.x, p.y, p.z)
    cable.rig.shine.value = 1
    const rest = cable.rig.root.children.map((o) => o.position.y)
    let since = -1
    out.push({
      a: cable,
      play(f) {
        if (f.lap < 3) {
          since = -1
          return false
        }
        if (since < 0) since = f.t
        cable.rig.root.children.forEach((o, i) => {
          const u = ease(0, 1, (f.t - since) * 1.5 - i * 0.22)
          const w = (1 - u) ** 2
          o.position.y = rest[i] + w * 34
          o.scale.setScalar(u > 0.02 ? 1 : 0.001)
        })
      },
    })
  }

  // Sea lions, all of them talking at once.
  const berths: Berth[] = RAFTS.flatMap((r, i) => {
    const at = raftAt(stage, r)
    return Array.from({ length: 4 }, (_, k) => {
      const [x, z] = [
        [-3, -1.6],
        [0.2, 0.9],
        [2.9, -1.2],
        [-1.2, 2.2],
      ][k]
      const [cos, sin] = [Math.cos(at.yaw), Math.sin(at.yaw)]
      return {
        x: at.x + x * cos - z * sin,
        y: 0.62,
        z: at.z + x * sin + z * cos,
        // They watch the road, more or less.
        yaw:
          at.yaw +
          (r.lat > 0 ? -Math.PI / 2 : Math.PI / 2) +
          (hash(i * 9 + k) - 0.5) * 1.7,
        k: 1.05 + hash(i * 4 + k * 3) * 0.55,
      }
    })
  })
  const lions = actor(herd(berths), phone, 42)
  const mean = (get: (b: Berth) => number) =>
    berths.reduce((sum, b) => sum + get(b), 0) / berths.length
  lions.at.set(
    mean((b) => b.x),
    1,
    mean((b) => b.z),
  )
  lions.reach = 150
  out.push({
    a: lions,
    play(f) {
      berths.forEach((b, i) => {
        const o = part(lions.rig.root, `lion${i}`)
        // Three barks and a think.
        const t = f.t * 1.1 + hash(i * 7) * 4
        const bark = t % 4 < 2.2 ? Math.max(0, wave(t * 9)) : 0
        o.rotation.set(
          0.05 * wave(f.t * 1.3 + i) + bark * 0.13,
          -b.yaw + wave(f.t * 0.5 + i * 2) * 0.35,
          0,
          'YXZ',
        )
        o.position.y = b.y + 0.05 + bark * 0.07
      })
    },
  })
  return out
}
