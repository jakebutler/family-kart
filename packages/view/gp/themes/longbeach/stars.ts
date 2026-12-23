import type * as T from 'three'
import type { Bag } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, plate } from '../../shapes'
import { seal } from './creatures'
import { carrot, jojo } from './jojo'
import { BUTTER, CORAL, CREAM, MAT, NAVY, PINK, TURQ, WHITE } from './kit'

/** Sunglasses for a head of Jojo's size. */
export function shades(b: Bag, far: boolean) {
  for (const s of [-1, 1])
    plate(
      b,
      NAVY,
      [
        [s * 0.39 - 0.3, -0.02],
        [s * 0.39 + 0.3, -0.02],
        [s * 0.39 + 0.34, 0.34],
        [s * 0.39 - 0.34, 0.34],
      ],
      0.74,
      0.86,
    )
  b.box(CORAL, 0, 0.35, 0.8, 1.52, 0.09, 0.14)
  if (far) return
  for (const s of [-1, 1])
    b.box(WHITE, s * 0.39 - 0.12, 0.22, 0.87, 0.16, 0.05, 0.02, { z: 0.5 })
}

/** Jojo on a surfboard, and two sea lions who would like to be asked. */
export function surfers(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const board = joint(root, 0, 0, 0, (b) => {
    b.kind = MAT.gloss
    const n = far ? 6 : 14
    const edge = Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n
      const z = -4.6 + u * 9.2
      const w = 1.35 * Math.sin(Math.PI * (0.04 + u * 0.93)) ** 0.6
      return [w, z, 0.55 * Math.max(0, 0.22 - u) ** 1.4 * 9] as const
    })
    for (let i = 0; i < n; i++) {
      const [w, z, y] = edge[i]
      const [w1, z1, y1] = edge[i + 1]
      const m = (z + z1) / 2
      const d = z1 - z + 0.04
      b.box(i % 5 === 2 ? CORAL : CREAM, 0, (y + y1) / 2, m, w + w1, 0.2, d)
      b.box(TURQ, 0, (y + y1) / 2 + 0.09, m, (w + w1) * 0.28, 0.06, d)
    }
    b.box(CORAL, 0, -0.5, 4, 0.12, 0.9, 0.8)
    b.kind = MAT.plain
  })
  board.name = 'board'
  const him = jojo(board, far, shades)
  him.position.set(0, 0.16, 0.2)
  him.scale.setScalar(1.35)
  for (const i of [0, 1]) {
    const s = seal(far)
    s.name = `lion${i}`
    s.scale.setScalar(1.35)
    // Their mops stay at work.
    s.getObjectByName('mop')!.clear()
    root.add(s)
  }
  return root
}

/** Jojo, who tried on a whole shop. It fits. From his seat upward. */
export function fitting(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const him = jojo(root, far, (b) => {
    // A small hat with its price still on.
    b.kind = MAT.plain
    lathe(
      b,
      (j) => (j === 1 ? BUTTER : PINK),
      0.06,
      0.58,
      0,
      [
        [0.72, 0],
        [0.42, 0.04],
        [0.4, 0.2],
        [0.36, 0.5],
        [0, 0.56],
      ],
      far ? 7 : 12,
    )
    if (far) return
    b.box(WHITE, 0.86, 0.36, 0.2, 0.34, 0.24, 0.03, { z: -0.3 })
  })
  him.scale.setScalar(2.9)
  return root
}

/** Jojo asleep on a rubber ring, with a drink of carrot. */
export function floater(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.kind = MAT.gloss
    const n = far ? 8 : 16
    lathe(
      b,
      (_, k) => (Math.floor((k * 8) / n) % 2 ? WHITE : PINK),
      0,
      0,
      0,
      [
        [1.5, 0.5],
        [1.7, 0.95],
        [2.2, 1.1],
        [2.7, 0.9],
        [2.9, 0.4],
        [2.7, -0.1],
      ],
      n,
    )
    b.kind = MAT.plain
    if (far) return
    b.tube('#bdeef5', 2.2, 1.05, 0.9, 0.26, 2.2, 1.75, 0.9, 0.34, 8)
    carrot(b, 2.3, 1.2, 0.9, 0.7)
    ball(b, CORAL, 2.2, 1.78, 0.9, 0.1, 0.1, 5, 3)
  }).name = 'ring'
  const him = jojo(root, far, shades)
  him.scale.setScalar(1.25)
  him.position.set(0, -0.1, -0.1)
  return root
}

export type Named = T.Object3D
