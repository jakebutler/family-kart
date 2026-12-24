import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { stringLights } from '../../town'
import { TOWERS, TOP } from './bridge'
import { onBridge } from './coast'
import { tower } from './draw'
import { BULBS, bulb, swag, wreath } from './fir'
import { NEON } from './letters'
import { CAT } from './mall'
import { GOLD, LANTERN, PAPER, RED } from './palette'
import { DOORS, GATES } from './storeys'

const {
  lap: LAP,
  spiral: [FOOT, CROWN],
} = JAPANTOWN

/** A great tree made of paper lanterns, with a golden star. */
function lanternTree(b: Bag, far: boolean) {
  b.kind = KIND.rock
  lathe(
    b,
    '#b8bcc4',
    0,
    0,
    0,
    [
      [4.4, 0],
      [4.4, 0.8],
      [3.9, 0.9],
      [0, 0.9],
    ],
    far ? 7 : 14,
  )
  b.kind = KIND.plain
  b.tube('#5b3226', 0, 0.6, 0, 0.7, 0, 5, 0, 0.5, 7)
  const tiers = far ? 4 : 7
  for (let i = 0; i < tiers; i++) {
    const u = i / tiers
    const r = 5.6 * (1 - u) + 0.7
    const y = 3 + u * 14
    b.kind = KIND.leaf
    b.cone(
      i % 2 ? '#2f7f4a' : '#38904f',
      0,
      y - 1,
      0,
      r,
      far ? 5 : 3.6,
      far ? 8 : 13,
      i * 0.4,
      0.7,
    )
    b.kind = KIND.plain
    const n = far ? 4 : Math.round(4 + r * 1.9)
    b.glow = 0.6
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + i * 0.5
      ball(
        b,
        [...LANTERN, '#ffd24a'][(k + i) % 5],
        Math.cos(a) * r * 0.98,
        y - 1.3,
        Math.sin(a) * r * 0.98,
        far ? 0.8 : 0.5,
        far ? 0.9 : 0.62,
        far ? 5 : 7,
        far ? 3 : 4,
      )
    }
    b.glow = 0
  }
  b.glow = 0.9
  star(b, 0, 18.6, 0, 1.7)
  b.glow = 0
}

function star(b: Bag, x: number, y: number, z: number, r: number) {
  plate(
    b,
    GOLD,
    Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2
      const k = i % 2 ? r * 0.45 : r
      return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const
    }),
    z - 0.25,
    z + 0.25,
  )
}

/** A red hat with a white brim, from its brim up. */
function hat(b: Bag, far: boolean, x: number, y: number, z: number, r: number) {
  const n = far ? 7 : 14
  b.kind = KIND.snow
  ball(b, PAPER, x, y, z, r * 1.08, r * 0.3, n, 5)
  b.kind = KIND.plain
  b.tube(RED, x, y, z, r * 0.96, x + r * 0.2, y + r * 1.1, z, r * 0.6, n, false)
  b.tube(
    RED,
    x + r * 0.2,
    y + r * 1.1,
    z,
    r * 0.6,
    x + r * 0.85,
    y + r * 1.7,
    z,
    r * 0.16,
    n,
  )
  b.kind = KIND.snow
  ball(b, PAPER, x + r * 1.1, y + r * 1.72, z, r * 0.32, r * 0.32, n, 5)
  b.kind = KIND.plain
}

/** Two rice cakes make the best snowman. */
function riceMan(b: Bag, far: boolean) {
  const n = far ? 8 : 14
  b.kind = KIND.snow
  ball(b, '#ffffff', 0, 1.1, 0, 1.6, 1.25, n, 6)
  ball(b, '#ffffff', 0, 2.9, 0, 1.1, 0.95, n, 6)
  b.kind = KIND.plain
  b.box('#26386a', 0, 1.9, 0.05, 2.2, 0.3, 2.1)
  for (const s of [-1, 1]) {
    ball(b, '#2a2030', s * 0.36, 3.1, 0.94, 0.12, 0.16, 6, 4)
    b.tube('#6b3d2a', s * 1.4, 1.5, 0, 0.09, s * 2.3, 2.3, 0.2, 0.05, 4)
  }
  b.cone('#ff9a2e', 0, 2.84, 1, 0.16, 0.1, 5)
  b.tube('#ff9a2e', 0, 2.9, 0.95, 0.14, 0, 2.86, 1.6, 0.02, 6)
  hat(b, far, 0, 3.66, 0, 0.72)
}

export function* festive(stage: Stage) {
  // The tree stands where the plaza ends, beside the way to the tower.
  const p = stage.sample(70)
  const tree = stage.site(68, -24, p.y + 0.15)
  stage.stand(tree, lanternTree)
  stage.lamp(tree, '#ffb45a', 19, 1.7, 6)
  stage.close(stage.site(58, -14.2, p.y + 0.15), (b) => riceMan(b, false))
  stage.close(stage.site(LAP - 8, 15.5, p.y), (b) => riceMan(b, false))

  yield 'tree'
  // A garland and a wreath on the great gate.
  const gate = stage.onRoad(0)
  const half = reach(gate.p, 1) + 2.2
  stage.stand(gate, (b, far) => {
    for (const z of [-0.8, 0.8])
      swag(
        b,
        hang([-half, 11, z], [half, 11, z], 1.5, far ? 9 : 18),
        0.42,
        0.36,
      )
    for (const x of [-half + 0.2, half - 0.2]) wreath(b, x, 6.4, 1.1, 1.3)
  })

  // The great cat dresses up.
  const at = stage.site(CAT.s, CAT.lat, stage.sample(CAT.s).y)
  stage.stand(at, (b, far) => {
    b.place(at.x, at.y + 1.1, at.z, at.yaw + CAT.turn)
    hat(b, far, 0, CAT.size * 2.95, 0, CAT.size * 0.6)
  })

  // Lights along every house front, and wreaths on the doors.
  const line = function* (
    s0: number,
    s1: number,
    side: number,
    out: number,
    high: number,
  ) {
    for (let s = s0; s < s1; s += 8) {
      yield 'lights'
      if (Math.abs(s - 291) < 12 || Math.abs(s - 347) < 12) continue
      const q0 = stage.sample(s)
      const q1 = stage.sample(Math.min(s1, s + 8))
      const point = (q: typeof q0) => {
        const lat = side * (reach(q, side) + out)
        return [q.x - q.nx * lat, q.y + high, q.z - q.nz * lat] as const
      }
      const [a, c] = [point(q0), point(q1)]
      stage.plot.at(q0.s).forEach((b, level) =>
        stringLights(b, a, c, {
          n: level ? 3 : 8,
          sag: 0.5,
          size: level ? 0.36 : 0.2,
          colors: BULBS,
        }),
      )
      if (s % 16 < 8) {
        const w = stage.site(s, side * (reach(q0, side) + out), q0.y)
        stage.close(w, (b) => wreath(b, 0, 4.4, 0.1, 0.8))
      }
    }
  }
  yield* line(236, 404, 1, 5.3, 6.8)
  yield* line(236, 404, -1, 5.3, 6.8)
  yield* line(416, 460, 1, 7.1, 6.8)
  yield* line(88, 160, 1, 1.8, 7.4)

  // One long string of bulbs winds up the pagoda to a star on the spire.
  for (let s = FOOT + 4; s < CROWN + 14; s += 3) {
    yield 'lights'
    const q = stage.sample(s)
    const lat = -reach(q, -1) - 0.9
    for (const b of stage.plot.at(q.s))
      bulb(
        b,
        [q.x - q.nx * lat, q.y + 1.9, q.z - q.nz * lat],
        0.36,
        BULBS[Math.floor(s / 3) % 5],
      )
  }
  // Garlands on every gate and door frame of the climb.
  const garland = (s: number, half: number, high: number, mid = 0.6) =>
    stage.stand(stage.onRoad(s, mid), (b) => {
      const top = high + 0.25
      swag(b, hang([-half, top, 0.8], [0, top, 0.8], 0.8, 7), 0.28)
      swag(b, hang([0, top, 0.8], [half, top, 0.8], 0.8, 7), 0.28)
      // Flat on the beam, well above everybody's heads.
      wreath(b, 0, top + 0.1, 1, 0.8)
    })
  for (const s of DOORS) {
    garland(s, 7.2, 6.2, 0)
    yield 'garlands'
  }
  for (const s of GATES) {
    garland(s, 7.4, 7.2, 0)
    yield 'garlands'
  }
  // And a wreath on every other pillar, above the crests.
  for (let s = FOOT + 8; s < CROWN - 14; s += 16) {
    yield 'wreaths'
    const q = stage.sample(s)
    stage.close(stage.site(s, reach(q, 1), q.y), (b) =>
      wreath(b, 0.1, 6.6, 0.3, 1),
    )
  }
  const c = tower(stage)
  stage.stand(
    { ...stage.onRoad(700), x: c.x, y: 120, z: c.z, yaw: 0.6 },
    (b) => {
      b.glow = 1
      star(b, 0, 0, 0, 5)
      b.glow = 0
    },
  )

  // A wreath on the top beam of each tower, on both of its faces, between two
  // garlands: high above everybody who lands under it.
  yield 'star'
  for (const s of TOWERS)
    for (const side of [-1, 1]) {
      const at = onBridge(stage, s - side * 1.95, 0, TOP - 3.4)
      stage.stand({ ...at, yaw: at.yaw + (side < 0 ? Math.PI : 0) }, (b) => {
        wreath(b, 0, 0.6, 0.1, 2.3)
        for (const k of [-1, 1]) {
          swag(
            b,
            hang([k * 1.9, 1.7, 0], [k * 10.6, 1.9, 0], 1.5, 9),
            0.46,
            0.42,
          )
          wreath(b, k * 10.8, 1.1, 0.2, 0.9)
        }
      })
    }
  // Presents under the lantern wall and round the tree.
  for (let i = 0; i < 9; i++) {
    yield 'market'
    const g = stage.site(64 + hash(i) * 9, -19 - hash(i * 3) * 9, p.y + 0.15)
    stage.close(g, (b) => {
      const w = 0.8 + hash(i * 5) * 0.8
      b.kind = KIND.gloss
      b.box(BULBS[i % 5], 0, w / 2, 0, w * 1.2, w, w)
      b.box(GOLD, 0, w / 2, 0, w * 1.24, w * 1.02, 0.2)
      b.box(GOLD, 0, w / 2, 0, 0.2, w * 1.02, w * 1.04)
      b.kind = KIND.plain
    })
  }
  stage.over(
    LAP - 20,
    'MERRY CHRISTMAS! メリークリスマス',
    NEON.red,
    8.6,
    16,
    1.9,
    RED,
  )
}
