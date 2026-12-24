// What drifts about in the laboratory and the greenhouse because nobody tied
// it down: lunch, somebody's bath toy, juice, and the one who should be on duty.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import type { Group, Object3D } from 'three'
import { actor, part } from '../../cast'
import { type Bag, hash, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import type { Frame } from '../../theme'
import type { Show } from './cast'
import { between } from './draw'
import { astronaut, globule } from './things'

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
  draw: Pen
  /** Metres from its middle to its furthest part, as large as it is drawn. */
  r: number
  /** Station, metres to the right, metres up, size. */
  at: readonly [number, number, number, number]
}

const A = S.solar
/**
 * All of it hangs along the walls, for whoever a blob of water throws up flies
 * through the middle, and the lens behind.
 */
const BITS: readonly Bit[] = [
  { draw: duck, r: 1.9, at: [A + 27, 11, 5, 1.15] },
  { draw: mug, r: 1.4, at: [A + 16, 2.8, 4.8, 1.1] },
  { draw: sock, r: 1.1, at: [A + 41, 11.6, 5.4, 1] },
  { draw: alarm, r: 0.9, at: [A + 46, 2.7, 5, 1] },
  { draw: pasta, r: 1.3, at: [A + 31, 3, 5.7, 1.15] },
  { draw: duck, r: 1.2, at: [A + 36, -10.8, 5.6, 0.7] },
  { draw: mug, r: 1.3, at: [A + 48, -2.8, 5, 1] },
  { draw: sock, r: 1, at: [A + 18, -11.2, 5.2, 0.9] },
]
const SANDWICH = [A + 20, 10.9, 5.4] as const
const SLEEPER = [A + 46, 7.4, 8] as const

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

function juice(b: Bag, far: boolean, i: number) {
  const [, , , color, r] = JUICES[i]
  b.kind = KIND.gloss
  globule(b, color, r, i + 2, far)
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
  ball(b, '#ffffff', -r * 0.4, r * 0.55, -r * 0.66, r * 0.14, r * 0.09, 10, 6)
  b.glow = 0
}

/**
 * All of it, turning slowly over the heads of whoever drives below. Each thing
 * is an actor of its own, and counts as half as large again as it is, so that
 * a lens goes without what comes between it and its kart.
 */
export function* drifters(stage: Stage, phone: boolean): Steps<Show[]> {
  const spot = (s: number, lat: number, up: number) => {
    const p = between(stage, s)
    return [p.x - p.nx * lat, p.y + up, p.z - p.nz * lat] as const
  }
  const thing = (
    [x, y, z]: readonly [number, number, number],
    r: number,
    make: (far: boolean) => Group,
    move: (o: Object3D, f: Frame) => void,
  ): Show => {
    const a = actor(make, phone, r * 1.5)
    a.at.set(x, y, z)
    a.reach = 120
    return {
      a,
      play(f) {
        a.live = true
        const { root } = a.rig
        root.position.set(x, y, z)
        move(root, f)
        a.at.copy(root.position)
      },
    }
  }
  const single = (draw: (b: Bag, far: boolean) => void) => (far: boolean) =>
    joint(null, 0, 0, 0, (b) => {
      draw(b, far)
      b.kind = KIND.plain
    })
  const shows: Show[] = []
  for (const [i, { draw, r, at }] of BITS.entries()) {
    shows.push(
      thing(
        spot(at[0], at[1], at[2]),
        r,
        single((b, far) => draw(b, far ? 9 : 24, far)),
        (o, f) => {
          const w = f.t * (0.3 + 0.1 * hash(i)) + i * 2
          o.position.x += Math.sin(w * 0.7) * 0.4
          o.position.y += Math.sin(w) * 0.35
          o.position.z += Math.cos(w * 0.6) * 0.4
          o.rotation.set(
            Math.sin(w * 0.8) * 0.7,
            w * 0.8,
            Math.sin(w * 0.5) * 0.9,
          )
          o.scale.setScalar(at[3])
        },
      ),
    )
    if (i % 3 === 2) yield 'larder'
  }
  const lunch = (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    LUNCH.forEach((draw, i) => {
      joint(root, 0, 0, 0, (b) => {
        draw(b, far ? 9 : 24, far)
        b.kind = KIND.plain
      }).name = `l${i}`
    })
    return root
  }
  shows.push(
    thing(spot(...SANDWICH), 1.7, lunch, (o, f) => {
      const w = f.t * 0.3
      o.position.y += Math.sin(w * 2) * 0.3
      o.rotation.set(0.45 + Math.sin(w) * 0.3, w, 0.3 * Math.cos(w * 1.3))
      // It breathes: together, and apart again.
      const wide = 0.3 + 0.26 * (0.5 + 0.5 * Math.sin(f.t * 0.7))
      LUNCH.forEach((_, i) => {
        const bit = part(o, `l${i}`)
        bit.position.set(
          Math.sin(i * 2.1) * (wide - 0.3) * 0.8,
          (i - 2) * (wide + 0.1),
          Math.cos(i * 1.7) * (wide - 0.3) * 0.8,
        )
        bit.rotation.y = i * 0.3 + f.t * 0.1 * (i % 2 ? 1 : -1)
      })
    }),
  )
  yield 'lunch'
  juices.length = 0
  for (const [i, [s, lat, up, color, r]] of JUICES.entries()) {
    const at = spot(s, lat, up)
    juices.push({ x: at[0], y: at[1], z: at[2], color, hit: -9 })
    shows.push(
      thing(
        at,
        r,
        single((b, far) => juice(b, far, i)),
        (o, f) => {
          const ago = f.t - juices[i].hit
          const burst = ago < 0 ? 0 : Math.exp(-ago * 1.7)
          const slosh = 0.07 + 0.3 * burst
          const v = f.t * (3 + 8 * burst) + i
          o.position.y += Math.sin(f.t * 0.9 + i) * 0.2
          o.rotation.y = f.t * 0.4 + i
          const size = 1 - 0.55 * burst
          o.scale.set(
            size * (1 + slosh * Math.sin(v)),
            size * (1 + slosh * Math.sin(v + 2.1)),
            size * (1 + slosh * Math.sin(v + 4.2)),
          )
        },
      ),
    )
  }
  yield 'juice'
  // He was only going to close his eyes for a moment.
  shows.push(
    thing(spot(...SLEEPER), 1.6, astronaut, (o, f) => {
      o.position.y += Math.sin(f.t * 0.6) * 0.3
      o.rotation.set(-1.3, f.t * 0.12, 0.3 * Math.sin(f.t * 0.4))
      part(o, 'line').scale.setScalar(1e-4)
    }),
  )
  return shows
}
