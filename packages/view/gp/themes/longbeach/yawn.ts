import { type Bag, hash } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe } from '../../shapes'
import type { Stage } from '../../stage'
import {
  carrot,
  ear,
  heart,
  BELLY,
  DARK,
  EAR,
  FOLD,
  FRAME,
  FUR,
  hat,
  LENS,
} from './jojo'
import { BUTTER, lookNeon, MAT, type P3, spot, WHITE } from './kit'
import { loft } from './shops'

/**
 * Jojo yawns at the foot of the big drop, and the road runs in at his mouth
 * and out below his tail. Metres east and north of the start: his lips.
 */
export const LIPS = { x: -64, n: 121 }
const YAW = Math.PI
/** Middle, half width, floor and height of the mouth. */
const [CX, HW, FLOOR, H] = [-3.15, 12.7, 6, 10.4]
const DIM = '#c08a54'
const GUM = ['#f58fa0', '#ee7d91', '#e56f86', '#f2879a']

const pow = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p

/** An arch round the road: from the ground on the right to that on the left. */
function hoop(kx: number, ky: number, z: number, n: number): P3[] {
  const out: P3[] = [[CX + HW * kx, 2.4, z]]
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI
    out.push([
      CX + HW * kx * pow(Math.cos(a), 0.58),
      FLOOR + H * ky * Math.max(0, Math.sin(a)) ** 0.72,
      z,
    ])
  }
  out.push([CX - HW * kx, 2.4, z])
  return out
}

/** All of him that keeps still. */
export function yawn(stage: Stage) {
  stage.plot.at(308).forEach((b, far) => {
    b.place(LIPS.x, 0, -LIPS.n, YAW)
    const n = far ? 10 : 22
    b.kind = MAT.plain
    // His face looks away from the sun, so it has a little light of its own.
    b.glow = 0.12
    // Lips, muzzle, cheeks, back and behind.
    const coat: [number, number, number, string][] = [
      [1, 1, 0, '#d9697f'],
      [1.035, 1.05, 0.7, BELLY],
      [1.12, 1.13, 1, BELLY],
      [1.19, 1.22, 0.4, FUR],
      [1.27, 1.31, -1.4, FUR],
      [1.33, 1.37, -4.4, '#dfa970'],
      [1.34, 1.38, -8, FUR],
      [1.28, 1.3, -11.4, '#cc9560'],
      [1.14, 1.16, -14, DIM],
      [1, 1, -15, DIM],
    ]
    loft(
      b,
      (j) => coat[j][3],
      coat.map(([kx, ky, z]) => hoop(kx, ky, z, n)),
    )
    // The way down, seen from inside: from the back to the front.
    b.glow = 0.24
    const depth = far ? 3 : 9
    loft(
      b,
      (j, k) => GUM[(j * 2 + (k >> 2)) % 4],
      Array.from({ length: depth + 1 }, (_, j) => {
        const u = j / depth
        const k = 1 + Math.sin(u * Math.PI) * (j % 2 ? 0.03 : 0.07)
        return hoop(k, k, -15 + u * 15, n)
      }),
    )
    b.glow = 0
    // His chest and belly, below the road.
    b.box(FUR, CX, 4.2, -7, HW * 2.3, 3.8, 14)
    ball(b, BELLY, CX, 3.6, 0.2, 8, 2.8, far ? 8 : 16, 6)
    // Two front teeth, as rabbits have.
    b.glow = 0.34
    for (const s of [-1, 1])
      b.box('#fffdf4', CX + s * 1.25, FLOOR + H - 0.7, 0.1, 2.3, 2.9, 0.7)
    b.glow = 0.12
    // Big paws on both sides of the road.
    for (const s of [-1, 1]) {
      const x = CX + s * (HW + 2.2)
      const from = b.pos.length
      ball(b, FUR, 0, 0, 0, 3, 2.3, far ? 7 : 12, far ? 4 : 7)
      ball(b, BELLY, 0, -0.3, 2, 2, 1.6, far ? 6 : 10, far ? 4 : 6)
      if (!far)
        for (const k of [-1, 0, 1])
          ball(b, EAR, k * 1, 0.5 - Math.abs(k) * 0.3, 3.5, 0.45, 0.45, 7, 5)
      b.rework(from, (v) => v.set(x + v.x, 7.4 + v.y, 2.4 + v.z * 1.2))
    }
    b.glow = 0.1
    // The powder puff above the way out.
    ball(b, BELLY, CX, FLOOR + H + 1.6, -15.4, 3, 3, far ? 7 : 12, far ? 5 : 8)
    if (!far) {
      // What he had today: carrots, a wheel, a sandwich and a parking meter.
      for (let i = 0; i < 9; i++) {
        const a = 0.12 + (i / 8) * 0.76
        const h = hoop(0.94, 0.93, 0, 20)[1 + Math.round(a * 20)]
        const from = b.pos.length
        carrot(b, 0, 0, 0, 2 + hash(i) * 0.8)
        const lean = (0.5 - a) * 2.6
        b.rework(from, (v) => {
          const [c, s] = [Math.cos(lean), Math.sin(lean)]
          v.set(
            h[0] + v.x * c - (v.y - 3) * s,
            h[1] + v.x * s + (v.y - 3) * c,
            -3 - (i % 3) * 3.6 + v.z,
          )
        })
      }
      // Whiskers.
      for (const s of [-1, 1])
        for (const k of [-1, 0, 1])
          b.box(
            '#fffaf0',
            CX + s * (HW * 0.62 + 3),
            FLOOR + H + 0.6 + k * 0.9,
            1.3,
            7,
            0.12,
            0.12,
            {
              z: s * (0.12 + k * 0.16),
            },
          )
      // A lamp shows the way out.
      lathe(
        b,
        BUTTER,
        CX,
        FLOOR + H * 0.93,
        -13,
        [
          [0.5, -0.6],
          [0.4, 0.3],
        ],
        8,
      )
    }
    b.glow = 0
    b.home()
  })
  // What drivers read who come out of the bowl behind him.
  const back = spot(stage, -80, 109, { y: 8.6 })
  stage.signs.add('WIDE LOAD', 'warn', back.x, back.y, back.z, 1.05, 9, 2.4)
  stage.plot.at(308).forEach((b) => {
    b.place(back.x, 0, back.z, 1.05)
    b.kind = MAT.wood
    for (const x of [-3.4, 3.4]) b.box('#8a5a34', x, 6, -0.3, 0.4, 7, 0.3)
    b.kind = MAT.plain
    b.home()
  })
  const mouth = spot(stage, LIPS.x - CX, LIPS.n - 6, { y: 8 })
  stage.lamp(mouth, '#ff9ab0', 15, 1.5, 5)
  const front = spot(stage, LIPS.x - CX, LIPS.n + 7, { y: 9 })
  stage.lamp(front, '#ffd9a0', 19, 1.9, 9)
  stage.signs.add(
    'EXIT',
    lookNeon('#146b3a', WHITE, '#eafff0'),
    LIPS.x - CX,
    FLOOR + H - 1.5,
    -(LIPS.n - 14.4),
    YAW,
    4.6,
    1.5,
    false,
  )
}

/** What moves: ears, nose, and two very sleepy eyes. Faces +z. */
export function yawner(far: boolean, santa = false) {
  const root = joint(null, 0, 0, 0)
  const top = FLOOR + H * 1.2
  const n = far ? 8 : 16
  joint(root, 0, 0, 0, (b) => {
    b.glow = 0.3
    for (const s of [-1, 1]) {
      const x = CX + s * 4.9
      ball(b, FUR, x, top + 0.2, -2, 3.2, 3, n, far ? 5 : 9)
      if (!far) ball(b, EAR, x + s * 5, top - 3, 0.7, 1.7, 1.1, 9, 5)
    }
    if (!santa) return
    const from = b.pos.length
    hat(b, far)
    b.rework(from, (v) =>
      v.set(CX + 1.2 + v.x * 4.6, top + v.y * 4.6, v.z * 4.6 - 3),
    )
  }).name = 'brow'
  // Heart shades, as big as doors. A yawn lifts them.
  joint(root, CX, top + 0.7, 1, (b) => {
    b.glow = 0.3
    b.kind = MAT.gloss
    for (const s of [-1, 1]) {
      const m = far ? 10 : 20
      heart(b, FRAME, s * 4.5, 0, 0, 3.9, 0.9, m, s * 0.1)
      heart(b, LENS, s * 4.5, 0, 0.5, 2.9, 0.62, m, s * 0.1)
      if (far) continue
      b.box('#ffd1e2', s * 4.5 - 1.1, 1.5, 1.1, 1.5, 0.5, 0.14, { z: 0.6 })
      b.box('#ffd1e2', s * 4.5 - 0.1, 0.6, 1.12, 0.6, 0.3, 0.14, { z: 0.6 })
      b.tube(FRAME, s * 8.2, 0.6, 0.4, 0.3, s * 10.6, 0.2, -5, 0.3, 6)
    }
    b.box(FRAME, 0, 0.9, 0.6, 2, 0.6, 0.6)
  }).name = 'shades'
  joint(root, CX, FLOOR + H * 1.13 + 0.4, 1.2, (b) => {
    b.glow = 0.3
    ball(b, '#e8788a', 0, 0, 0, 1.5, 1, far ? 7 : 12, far ? 4 : 7)
    if (!far)
      for (const s of [-1, 1])
        ball(b, '#b8505c', s * 0.55, -0.2, 1.2, 0.3, 0.24, 6, 4)
  }).name = 'nose'
  for (const [i, x] of [CX - 2.4, CX + 5].entries()) {
    const e = joint(root, x, FLOOR + H * 1.3, -4.6, (b) => {
      b.glow = 0.3
      const from = b.pos.length
      ear(b, far, FOLD[i])
      b.rework(from, (v) => v.multiplyScalar(8))
    })
    e.name = `ear${i}`
  }
  return root
}
