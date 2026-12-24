// What drifts about in the laboratory and the greenhouse because nobody tied
// it down: lunch, somebody's bath toy, juice, and the one who should be on duty.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { type Actor, actor, part } from '../../cast'
import { type Bag, hash, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Show } from './cast'
import { between } from './draw'
import { astronaut } from './things'

const TAU = Math.PI * 2

type Pen = (b: Bag, n: number, far: boolean) => void

/** A slice of bread, with a crust: two rounds that share one loaf. */
function slice(b: Bag, y: number, n: number) {
  const ring = (r: number, h: number): [number, number][] => [
    [0, h],
    [r, h],
    [r + 0.05, h + 0.06],
    [r + 0.05, h + 0.16],
    [r, h + 0.22],
    [0, h + 0.22],
  ]
  b.kind = KIND.peel
  const from = b.pos.length
  lathe(
    b,
    (k) => (k === 0 || k === 4 ? '#f6e2b4' : '#b9743a'),
    0,
    y,
    0,
    ring(0.95, 0),
    n,
  )
  // Square it off, as a tin does.
  b.rework(from, (v) => {
    const a = Math.atan2(v.z, v.x)
    const k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.75
    v.set(v.x * k, v.y, v.z * k)
  })
}

/** A sandwich whose parts no longer see why they should stay together. */
const LUNCH: Pen[] = [
  (b, n) => slice(b, 0, n),
  (b) => {
    b.kind = KIND.foliage
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU
      b.lump(
        '#6fbf3f',
        Math.cos(a) * 0.72,
        0,
        Math.sin(a) * 0.72,
        0.46,
        0.07,
        0.4,
        i,
        1,
      )
    }
  },
  (b) => {
    b.kind = KIND.gloss
    b.box('#ffc52e', 0, 0, 0, 1.9, 0.09, 1.9, { y: 0.5 })
  },
  (b, n) => {
    b.kind = KIND.gloss
    for (const [x, z] of [
      [-0.45, -0.4],
      [0.5, -0.2],
      [0, 0.5],
    ]) {
      b.tube('#e8382a', x, -0.05, z, 0.46, x, 0.05, z, 0.46, n)
      for (let i = 0; i < 5; i++)
        b.tube(
          '#ff8a5a',
          x + Math.cos(i * 1.26) * 0.24,
          0.045,
          z + Math.sin(i * 1.26) * 0.24,
          0.1,
          x + Math.cos(i * 1.26) * 0.24,
          0.06,
          z + Math.sin(i * 1.26) * 0.24,
          0.1,
          8,
        )
    }
  },
  (b, n) => {
    slice(b, 0, n)
    // An olive on a stick, for the look of it.
    b.kind = KIND.gloss
    b.tube('#d9b27c', 0, 0.2, 0, 0.025, 0, 0.8, 0, 0.02, 5)
    ball(b, '#7f9a34', 0, 0.62, 0, 0.17, 0.2, 14, 9)
    ball(b, '#e5382f', 0, 0.8, 0, 0.07, 0.05, 8, 5)
  },
]

/** A rubber duck, on duty. She has been given a helmet. */
const duck: Pen = (b, n, far) => {
  b.kind = KIND.gloss
  const from = b.pos.length
  ball(b, '#ffcf1e', 0, 0, 0, 1, 0.74, n, 14)
  // The tail is drawn up out of the body, the breast pushed out.
  b.rework(from, (v) => {
    const t = Math.max(0, v.z)
    v.set(v.x * (1 - 0.25 * t), v.y + t * t * 0.5, v.z * 1.24)
  })
  for (const s of [-1, 1])
    ball(b, '#f5b90e', s * 0.86, 0.12, 0.16, 0.3, 0.36, 14, 9)
  ball(b, '#ffd630', 0, 1.02, -0.72, 0.62, 0.6, n, 14)
  b.tube('#ff7a1e', 0, 0.96, -1.2, 0.3, 0, 0.9, -1.66, 0.12, 14)
  b.tube('#e8601a', 0, 0.86, -1.2, 0.24, 0, 0.82, -1.56, 0.1, 14)
  for (const s of [-1, 1]) {
    ball(b, '#20262f', s * 0.32, 1.18, -1.2, 0.11, 0.14, 12, 8)
    ball(b, '#ffffff', s * 0.35, 1.24, -1.29, 0.04, 0.04, 6, 4)
  }
  if (far) return
  b.kind = KIND.steel
  const collar = Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * TAU
    return [Math.cos(a) * 0.66, 0.56, -0.6 + Math.sin(a) * 0.66] as const
  })
  pipe(b, '#c9d3de', collar, 0.09, 8)
}

const mug: Pen = (b, n) => {
  b.kind = KIND.gloss
  lathe(
    b,
    (k) => (k > 2 ? '#7a4a2a' : k === 1 ? '#fffaf0' : '#e5382f'),
    0,
    -0.4,
    0,
    [
      [0.34, 0],
      [0.38, 0.2],
      [0.38, 0.62],
      [0.38, 0.8],
      [0.32, 0.8],
      [0.3, 0.3],
      [0, 0.3],
    ],
    n,
  )
  pipe(
    b,
    '#e5382f',
    [
      [0.36, 0.2, 0],
      [0.64, 0.14, 0],
      [0.62, -0.14, 0],
      [0.36, -0.2, 0],
    ],
    0.06,
    8,
  )
  // The tea has left it as one round drop.
  b.kind = KIND.gloss
  ball(b, '#9a5a2a', 0.1, 1.15, 0, 0.4, 0.4, n, 12)
  ball(b, '#b06a34', -0.4, 1.7, 0.2, 0.16, 0.16, 12, 8)
}

/** One sock. The other one is thought to be on Mars. */
const sock: Pen = (b, n) => {
  b.kind = KIND.fabric
  const path = [
    [0, 0.9, 0],
    [0, 0.5, 0],
    [0, 0.05, 0.02],
    [0, -0.3, -0.16],
    [0, -0.42, -0.6],
    [0, -0.4, -0.95],
  ] as const
  const r = (u: number) => 0.27 + 0.03 * Math.sin(u * 5)
  pipe(b, '#7a55c4', path, r, n)
  for (const [y, z] of [
    [0.8, 0],
    [0.5, 0],
    [0.2, 0],
  ])
    b.tube('#ffffff', 0, y - 0.07, z, 0.31, 0, y + 0.07, z, 0.31, n)
  ball(b, '#ffc42e', 0, -0.4, -0.98, 0.29, 0.28, n, 10)
}

const alarm: Pen = (b, n, far) => {
  b.kind = KIND.gloss
  b.tube('#1fa7a0', 0, 0, 0.2, 0.62, 0, 0, -0.2, 0.62, n)
  b.tube('#fffaf0', 0, 0, -0.2, 0.52, 0, 0, -0.23, 0.52, n)
  b.box('#20262f', 0, 0.16, -0.25, 0.06, 0.34, 0.03)
  b.box('#20262f', 0.13, 0, -0.25, 0.26, 0.06, 0.03)
  for (const s of [-1, 1]) {
    ball(b, '#ffc42e', s * 0.4, 0.62, 0, 0.24, 0.2, 14, 9)
    b.tube('#c9d3de', s * 0.34, -0.5, 0, 0.05, s * 0.5, -0.76, 0, 0.05, 6)
  }
  if (far) return
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    b.box(
      '#20262f',
      Math.cos(a) * 0.43,
      Math.sin(a) * 0.43,
      -0.24,
      0.05,
      0.05,
      0.02,
    )
  }
}

/** Spaghetti with one meatball in the middle, like a small planet. */
const pasta: Pen = (b, n, far) => {
  b.kind = KIND.gloss
  ball(b, '#7a3f22', 0, 0, 0, 0.42, 0.42, n, 12)
  for (let k = 0; k < (far ? 4 : 11); k++) {
    const tilt = hash(k * 3.3) * 2.6
    const turn = hash(k * 7.1) * TAU
    const r = 0.62 + hash(k) * 0.4
    const line = Array.from({ length: far ? 9 : 26 }, (_, i) => {
      const a = (i / (far ? 8 : 25)) * TAU * 0.86
      const w = r + 0.06 * Math.sin(a * 5 + k)
      const [x, y, z] = [
        Math.cos(a) * w,
        Math.sin(a) * w * Math.cos(tilt),
        Math.sin(a) * w * Math.sin(tilt),
      ]
      return [
        x * Math.cos(turn) + z * Math.sin(turn),
        y,
        z * Math.cos(turn) - x * Math.sin(turn),
      ] as const
    })
    pipe(b, k % 4 ? '#f6dc8a' : '#e0552f', line, 0.05, far ? 4 : 6)
  }
}

type Bit = {
  draw?: Pen
  /** Station, metres to the right, metres up, size. */
  at: readonly [number, number, number, number]
}

const A = S.solar
const BITS: readonly Bit[] = [
  { draw: duck, at: [A + 27, 9.4, 4.7, 1.15] },
  { draw: mug, at: [A + 16, 3.6, 4.3, 1.1] },
  { draw: sock, at: [A + 41, 10.6, 5.2, 1] },
  { draw: alarm, at: [A + 46, 4, 4.8, 1] },
  { draw: pasta, at: [A + 31, 3.9, 5.4, 1.15] },
  { draw: duck, at: [A + 36, -10.4, 5.6, 0.7] },
  { draw: mug, at: [A + 48, -4.4, 5, 1] },
  { draw: sock, at: [A + 18, -11, 5.2, 0.9] },
]
const SANDWICH = [A + 22, 6.4, 5.2] as const
const SLEEPER = [A + 39, 7.4, 6.4] as const

/** Juice in free fall. `hit` is when somebody last drove through one. */
export type Juice = {
  x: number
  y: number
  z: number
  color: string
  hit: number
}
export const juices: Juice[] = []
const JUICES = [
  [A + 14, 9.6, 1.7, '#ff9a1e', 1.05],
  [A + 26, 4.2, 1.6, '#ff4f7a', 0.9],
  [A + 43, 9.9, 1.8, '#ffb52e', 1.1],
  [A + 50, 4.6, 1.5, '#8a4fd0', 0.85],
  [A + 30, -10.6, 1.7, '#ff4f7a', 0.95],
  [A + 47, -10.2, 1.7, '#8a4fd0', 1],
] as const

function larder(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const n = far ? 9 : 24
  BITS.forEach(({ draw }, i) => {
    joint(root, 0, 0, 0, (b) => {
      draw?.(b, n, far)
      b.kind = KIND.plain
    }).name = `b${i}`
  })
  const lunch = joint(root, 0, 0, 0)
  lunch.name = 'lunch'
  LUNCH.forEach((draw, i) => {
    joint(lunch, 0, 0, 0, (b) => {
      draw(b, n, far)
      b.kind = KIND.plain
    }).name = `l${i}`
  })
  JUICES.forEach(([, , , color, r], i) => {
    joint(root, 0, 0, 0, (b) => {
      b.kind = KIND.gloss
      b.lump(color, 0, 0, 0, r, r * 0.92, r, i + 2, far ? 1 : 3)
      for (let k = 0; k < 5; k++) {
        const a = k * 2.4 + i
        const size = 0.1 + 0.08 * hash(k + i * 3)
        ball(
          b,
          color,
          Math.cos(a) * r * 1.45,
          (k - 2) * 0.34,
          Math.sin(a) * r * 1.45,
          size,
          size,
          10,
          7,
        )
      }
      b.kind = KIND.plain
      b.glow = 0.5
      ball(
        b,
        '#ffffff',
        -r * 0.4,
        r * 0.55,
        -r * 0.66,
        r * 0.14,
        r * 0.09,
        10,
        6,
      )
      b.glow = 0
    }).name = `j${i}`
  })
  return root
}

/** All of it, turning slowly over the heads of whoever drives below. */
export function drifters(stage: Stage, phone: boolean): Show[] {
  const mid = between(stage, A + 32)
  const spot = (s: number, lat: number, up: number) => {
    const p = between(stage, s)
    return [
      p.x - p.nx * lat - mid.x,
      p.y + up - mid.y,
      p.z - p.nz * lat - mid.z,
    ] as const
  }
  const a: Actor = actor(larder, phone, 34)
  a.at.set(mid.x, mid.y, mid.z)
  a.rig.root.position.copy(a.at)
  a.reach = 120
  juices.length = 0
  for (const [s, lat, up, color] of JUICES) {
    const [x, y, z] = spot(s, lat, up)
    juices.push({ x: x + mid.x, y: y + mid.y, z: z + mid.z, color, hit: -9 })
  }
  const places = BITS.map(({ at }) => spot(at[0], at[1], at[2]))
  const plate = spot(...SANDWICH)
  const drops = JUICES.map(([s, lat, up]) => spot(s, lat, up))
  const show: Show = {
    a,
    play(f) {
      a.live = true
      const { root } = a.rig
      BITS.forEach(({ at }, i) => {
        const o = part(root, `b${i}`)
        const [x, y, z] = places[i]
        const w = f.t * (0.3 + 0.1 * hash(i)) + i * 2
        o.position.set(
          x + Math.sin(w * 0.7) * 0.4,
          y + Math.sin(w) * 0.35,
          z + Math.cos(w * 0.6) * 0.4,
        )
        o.rotation.set(
          Math.sin(w * 0.8) * 0.7,
          w * 0.8,
          Math.sin(w * 0.5) * 0.9,
        )
        o.scale.setScalar(at[3])
      })
      const lunch = part(root, 'lunch')
      const w = f.t * 0.3
      lunch.position.set(plate[0], plate[1] + Math.sin(w * 2) * 0.3, plate[2])
      lunch.rotation.set(0.45 + Math.sin(w) * 0.3, w, 0.3 * Math.cos(w * 1.3))
      // It breathes: together, and apart again.
      const wide = 0.3 + 0.26 * (0.5 + 0.5 * Math.sin(f.t * 0.7))
      LUNCH.forEach((_, i) => {
        const o = part(lunch, `l${i}`)
        o.position.set(
          Math.sin(i * 2.1) * (wide - 0.3) * 0.8,
          (i - 2) * (wide + 0.1),
          Math.cos(i * 1.7) * (wide - 0.3) * 0.8,
        )
        o.rotation.y = i * 0.3 + f.t * 0.1 * (i % 2 ? 1 : -1)
      })
      drops.forEach(([x, y, z], i) => {
        const o = part(root, `j${i}`)
        const ago = f.t - juices[i].hit
        const burst = ago < 0 ? 0 : Math.exp(-ago * 1.7)
        const slosh = 0.07 + 0.3 * burst
        const v = f.t * (3 + 8 * burst) + i
        o.position.set(x, y + Math.sin(f.t * 0.9 + i) * 0.2, z)
        o.rotation.y = f.t * 0.4 + i
        const size = 1 - 0.55 * burst
        o.scale.set(
          size * (1 + slosh * Math.sin(v)),
          size * (1 + slosh * Math.sin(v + 2.1)),
          size * (1 + slosh * Math.sin(v + 4.2)),
        )
      })
    },
  }
  // He was only going to close his eyes for a moment.
  const nap = actor(astronaut, phone, 4)
  const [x, y, z] = spot(...SLEEPER)
  nap.at.set(x + mid.x, y + mid.y, z + mid.z)
  nap.reach = 110
  const doze: Show = {
    a: nap,
    play(f) {
      nap.live = true
      const { root } = nap.rig
      root.position.copy(nap.at)
      root.position.y += Math.sin(f.t * 0.6) * 0.3
      root.rotation.set(-1.3, f.t * 0.12, 0.3 * Math.sin(f.t * 0.4))
      part(root, 'line').scale.setScalar(1e-4)
    },
  }
  return [show, doze]
}
