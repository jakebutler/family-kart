import { fan } from '../../kit'
import { type Bag, hash, ink } from '../../mesh'
import type { Stage } from '../../stage'
import { broadleaf, bungalow, car, palm, umbrella } from '../../town'
import { sunbather } from './beach'
import {
  BUTTER,
  CORAL,
  CREAM,
  MAT,
  NAVY,
  type P3,
  some,
  spot,
  TURQ,
  WHITE,
} from './kit'

const WALLS = ['#ffd3b8', '#bfe8d9', '#ffe9ae', '#bfe3f0', '#ffc2c7', '#f3e2c8']
const ROOFS = ['#c8583f', '#b5503c', '#5d7f8f', '#d0694a']
/** Streets run from east to west, this many metres north of the start. */
const STREETS = [20, 74, 128, 182]
const [EAST, WEST] = [-156, -268]

/** The town beyond the park: streets, gardens, and a pool in every other one. */
export function* town(stage: Stage) {
  avenue(stage)
  yield 'avenue'
  for (const [j, n] of STREETS.entries()) {
    street(stage, n)
    for (let x = EAST - 12, i = j * 20; x > WEST; x -= 19, i++)
      for (const side of [-1, 1]) {
        const seed = i * 2 + (side > 0 ? 1 : 0)
        const dx = (hash(seed) - 0.5) * 4
        const at = spot(stage, x + dx, n + side * (13 + hash(seed * 3) * 2), {
          face: side > 0 ? 180 : 0,
        })
        if (hash(seed * 5.1) < 0.12) {
          stage.stand(at, (b, far) =>
            broadleaf(b, far, 7 + hash(seed) * 3, seed),
          )
          continue
        }
        stage.stand(
          at,
          (b, far) =>
            bungalow(b, far, {
              wall: some(WALLS, seed),
              roof: some(ROOFS, seed * 3),
              door: some([TURQ, CORAL, NAVY], seed),
              seed,
            }),
          1.15,
        )
        stage.land.cast(at.x, at.z, 6, 2, 0.3)
        if (seed % 2) garden(stage, x + dx, n + side * 23.5, seed)
      }
    yield 'homes'
    for (let x = EAST - 4, i = 0; x > WEST; x -= 27, i++) {
      const at = spot(stage, x, n + (i % 2 ? 5.4 : -5.4))
      stage.stand(at, (b, far) => palm(b, far, 9 + hash(i + n) * 4, i + n))
      if (i % 2) {
        const c = spot(stage, x - 9, n - 2.6, { face: 90 })
        stage.stand(c, (b, far) =>
          car(b, far, some([CORAL, TURQ, BUTTER, '#9a7ad0'], i), 'fifties'),
        )
      }
    }
  }
}

/** Strips of asphalt that follow the ground. */
function street(stage: Stage, n: number) {
  const step = 14
  for (let x = EAST + 8; x > WEST; x -= step) {
    const y = (q: number) => stage.land.height(q, -n) + 0.12
    const mid = spot(stage, x - step / 2, n)
    stage.plot.at(mid.s).forEach((b, far) => {
      b.kind = MAT.road
      const p = (q: number, z: number): P3 => [q, y(q), z - n]
      flat(
        b,
        '#8d93a3',
        p(x, 3.6),
        p(x, -3.6),
        p(x - step, 3.6),
        p(x - step, -3.6),
      )
      b.kind = MAT.plain
      if (!far)
        b.box(CREAM, x - 7, (y(x) + y(x - step)) / 2 + 0.03, -n, 4, 0.05, 0.3)
    })
  }
}

/** The avenue along the park, with palms down its middle. */
function avenue(stage: Stage) {
  const x = EAST + 11
  for (let n = 6; n < 200; n += 14) {
    const y = (q: number) => stage.land.height(x, -q) + 0.14
    const mid = spot(stage, x, n + 7)
    stage.plot.at(mid.s).forEach((b) => {
      b.kind = MAT.road
      flat(
        b,
        '#8d93a3',
        [x - 5, y(n), -n],
        [x + 5, y(n), -n],
        [x - 5, y(n + 14), -n - 14],
        [x + 5, y(n + 14), -n - 14],
      )
      b.kind = MAT.plain
    })
    const at = spot(stage, x, n)
    if (stage.land.nearest(at.x, at.z).d > 4)
      stage.stand(at, (b, far) => palm(b, far, 10 + hash(n) * 4, n))
  }
}

function flat(b: Bag, color: string, p: P3, q: P3, r: P3, s: P3) {
  const c = ink(color)
  const v = [p, q, r, s].map((o) => b.vert(o[0], o[1], o[2], c))
  b.quad(v[0], v[1], v[2], v[3])
}

function garden(stage: Stage, x: number, n: number, seed: number) {
  const at = spot(stage, x, n)
  stage.stand(at, (b, far) => {
    b.kind = MAT.plain
    b.box(CREAM, 0, 0.1, 0, 7.4, 0.24, 4.6)
    b.kind = MAT.gloss
    b.box('#35c9dc', 0, 0.16, 0, 6.2, 0.2, 3.4)
    b.kind = MAT.plain
    if (far) return
    umbrella(b, false, some([CORAL, BUTTER, '#ff9ec2'], seed), WHITE, -3.2, 2)
    // Somebody floats on a ring.
    b.tube(CORAL, 1.4, 0.26, 0.4, 0.7, 1.4, 0.5, 0.4, 0.7, 8)
  })
}

/** The long beach that gave the town its name, west of the Pike. */
export function* strand(stage: Stage) {
  let i = 0
  for (let x = -40; x > -176; x -= 11)
    for (let n = -36; n > -92; n -= 11) {
      i++
      if (hash(i * 3.7) < 0.3) continue
      const at = spot(
        stage,
        x + (hash(i) - 0.5) * 7,
        n + (hash(i * 2) - 0.5) * 7,
        { face: 180 + (hash(i * 9) - 0.5) * 60, s: 1130 },
      )
      if (at.y < 0.7 || stage.land.nearest(at.x, at.z).d < 5) continue
      const c = some([CORAL, TURQ, BUTTER, '#ff9ec2', WHITE], i)
      stage.stand(at, (b, far) => {
        if (i % 3) umbrella(b, far, c)
        else fan(b, 0, 0, 0, i, far)
        if (!far) sunbather(b, far, i)
      })
    }
  yield 'umbrellas'
  // A promenade of palms along the top of the beach.
  for (let x = -34, k = 0; x > -176; x -= 12, k++) {
    const at = spot(stage, x, -20 - (k % 2) * 3, { s: 1140 })
    if (stage.land.nearest(at.x, at.z).d < 4) continue
    stage.stand(at, (b, far) => palm(b, far, 10 + hash(k) * 5, k * 2.3, 1.1))
    stage.land.cast(at.x, at.z, 2.6, 6, 0.3)
  }
}
