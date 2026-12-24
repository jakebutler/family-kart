import { DRAIN } from '../../../../gp/courses/longbeach'
import { jojoSit } from '../../jojo'
import { reach } from '../../land'
import { type Bag, hash } from '../../mesh'
import { person } from '../../people'
import { shrub } from '../../plants'
import { lathe } from '../../shapes'
import type { Stage } from '../../stage'
import { bench, car, palm, stall, umbrella } from '../../town'
import { BUTTER, CORAL, CREAM, loop, MAT, PINK, TURQ, WHITE } from './kit'
import { pour } from './pour'

/** The square in the last bend, which karts drive round: Jojo in bronze. */

function fountain(b: Bag, far: boolean) {
  const n = far ? 14 : 48
  b.kind = MAT.concrete
  lathe(
    b,
    '#efe4d2',
    0,
    -0.4,
    0,
    [
      [5.4, 0],
      [5.4, 0.7],
      [5.7, 0.8],
      [5.7, 1.15],
      [5.1, 1.15],
      [5, 0.7],
    ],
    n,
  )
  // Tiles in the pool, then water with rings on it.
  b.kind = MAT.tile
  loop(b, TURQ, 0, 0.62, 0, 5.7, 0.09, n)
  b.kind = MAT.gloss
  b.tube('#3fc6d8', 0, 0.2, 0, 5.05, 0, 0.42, 0, 5.05, n)
  if (!far)
    for (const r of [2.6, 3.4, 4.3]) loop(b, '#c9f4f6', 0, 0.42, 0, r, 0.025, n)
  // Her pedestal.
  b.kind = MAT.concrete
  lathe(
    b,
    '#fff3dc',
    0,
    0.2,
    0,
    [
      [2.3, 0],
      [2.3, 0.4],
      [1.9, 0.6],
      [1.75, 1.7],
      [2.1, 1.9],
      [2.1, 2.2],
      [0, 2.2],
    ],
    n,
  )
  // Water leaps in from the rim, in eight arcs.
  b.kind = MAT.foam
  b.glow = 0.25
  b.crisp = true
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2
    let old: [number, number, number] | null = null
    for (let i = 0; i <= (far ? 4 : 12); i++) {
      const u = i / (far ? 4 : 12)
      const r = 4.9 - u * 2.1
      const p: [number, number, number] = [
        Math.cos(a) * r,
        0.5 + 4 * 1.7 * u * (1 - u),
        Math.sin(a) * r,
      ]
      if (old) b.tube('#e6fbff', ...old, 0.05, ...p, 0.05, far ? 3 : 6, false)
      old = p
    }
    if (old) b.lump('#ffffff', old[0], 0.46, old[2], 0.4, 0.1, 0.4, k, 1)
  }
  b.crisp = false
  b.glow = 0
  b.kind = MAT.plain
}

/** A bed of flowers in a round pot as wide as a table. */
function bed(b: Bag, far: boolean, seed: number) {
  b.kind = MAT.gloss
  lathe(
    b,
    [CORAL, TURQ, BUTTER, PINK][seed % 4],
    0,
    -0.1,
    0,
    [
      [1, 0],
      [1.35, 0.8],
      [1.42, 0.8],
      [1.42, 0.94],
      [1.2, 0.94],
      [1.15, 0.8],
    ],
    far ? 10 : 30,
  )
  shrub(
    b,
    1.1,
    1.25,
    seed,
    [
      ['#e24a86', '#ffb0d0'],
      ['#e8a01e', '#ffe27a'],
      ['#8a4ad0', '#d0a8ff'],
    ][seed % 3] as [string, string],
  )
}

export function* corner(stage: Stage) {
  const s = DRAIN + 50
  const at = (d: number, off: number) =>
    stage.onRoad(DRAIN + d, -(reach(stage.sample(DRAIN + d), -1) + off))
  const mid = { ...at(50, 9.5), yaw: 0 }
  mid.y = Math.max(mid.y, stage.land.height(mid.x, mid.z))
  stage.stand(mid, fountain)
  yield 'fountain'
  const look = stage.sample(DRAIN + 14)
  const turn = Math.atan2(look.x - mid.x, look.z - mid.z)
  stage.plot.at(s).forEach((b, far) =>
    pour(b, () => jojoSit(true), !!far, {
      x: mid.x,
      y: mid.y + 2.3,
      z: mid.z,
      turn: turn + Math.PI,
      size: 2.7,
      metal: '#c98a3c',
    }),
  )
  stage.land.cast(mid.x, mid.z, 6, 6, 0.35)
  stage.lamp({ x: mid.x, y: mid.y, z: mid.z }, '#ffcf80', 18, 1.5, 6)
  yield 'bronze'
  stage.signs.add(
    'OUR FOUNDER. SHE FOUND THE SUNNY SPOT.',
    { back: '#5a3a1c', edge: '#e8b868', ink: '#ffe9b8', slim: true },
    mid.x + Math.sin(turn) * 5.75,
    mid.y + 0.42,
    mid.z + Math.cos(turn) * 5.75,
    -turn,
    6.4,
    0.62,
    false,
  )
  for (let k = 0; k < 7; k++) {
    const q = at(4 + k * 9, 3.2 + (k % 2) * 1.4)
    if (Math.hypot(q.x - mid.x, q.z - mid.z) < 8.5) continue
    if (k % 2) stage.stand(q, (b, far) => bed(b, far, k), 1, k)
    else
      stage.stand(q, (b, far) => {
        b.crisp = true
        palm(b, far, 9.5 + hash(k) * 4, k * 3, 1, true)
        b.crisp = false
      })
  }
  for (let k = 0; k < 9; k++) {
    const a = turn + 0.9 + k * 0.55
    const r = 8.4 + hash(k) * 2.4
    const q = { ...mid, x: mid.x + Math.sin(a) * r, z: mid.z + Math.cos(a) * r }
    q.y = mid.y
    if (k % 3 === 0)
      stage.stand(q, (b) => bench(b, [CORAL, TURQ, BUTTER][k / 3]), 1, -a)
    else stage.close(q, (b) => person(b, k * 7.3 + 2), 1, -a + Math.PI)
  }
  yield 'square'
  // Outside the bend: snacks, shade, and those who never miss a last corner.
  for (const [i, d] of [10, 19, 27, 57].entries()) {
    const p = stage.sample(DRAIN + d)
    const q = stage.onRoad(DRAIN + d, reach(p, 1) + 5.4)
    const face = Math.PI / 2
    if (i % 2 === 0)
      stage.stand(
        q,
        (b, far) =>
          stall(
            b,
            far,
            [CORAL, TURQ][i / 2],
            CREAM,
            ['#ffb53a', '#ff5a7a'][i / 2],
          ),
        1.15,
        face,
      )
    else
      stage.stand(
        q,
        (b, far) => umbrella(b, far, [BUTTER, PINK][(i - 1) / 2], WHITE),
        1.1,
        face,
      )
    for (let k = 0; k < 3; k++) {
      const r = stage.onRoad(
        DRAIN + d + k * 2 - 2,
        reach(p, 1) + 2.4 + hash(i * 5 + k),
      )
      stage.close(r, (b) => person(b, i * 11 + k * 3.7), 1, face)
    }
  }
  for (const [i, d] of [66, 73].entries()) {
    const p = stage.sample(DRAIN + d)
    const q = stage.onRoad(DRAIN + d, reach(p, 1) + 5)
    stage.stand(
      q,
      (b, far) => car(b, far, ['#2f7fd0', '#e2304f'][i], 'fifties'),
      1,
      0,
    )
  }
  yield 'corner'
}
