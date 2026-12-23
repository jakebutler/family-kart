import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { stringLights } from '../../town'
import { BRIDGE, BRIDGE_HALF, bridgeSite } from './bridge'
import { tower } from './draw'
import { NEON } from './letters'
import { CAT } from './mall'
import { CREAM, GOLD, LANTERN, PAPER, RED } from './palette'
import { atRing, DOORS, GATES } from './storeys'

const BULBS = ['#ff4a3a', '#ffc83a', '#4fe08a', '#4ab8ff', '#ff7ad0']
const FIR = '#2f7f4a'
const {
  spiral: [FOOT, CROWN],
  bowl: [BOWL0, BOWL1],
} = JAPANTOWN

/** A ring of fir with berries and a bow. It faces +z. */
function wreath(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  r: number,
) {
  const n = far ? 6 : 12
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const [px, py] = [x + Math.cos(a) * r, y + Math.sin(a) * r]
    b.lump(i % 2 ? FIR : '#3f9a5a', px, py, z, r * 0.36, r * 0.36, r * 0.3, i)
    if (far || i % 3) continue
    b.glow = 0.9
    b.box(BULBS[i % 5], px, py, z + r * 0.3, r * 0.2, r * 0.2, r * 0.1)
    b.glow = 0
  }
  for (const s of [-1, 1])
    b.box(
      RED,
      x + s * r * 0.3,
      y - r * 0.95,
      z + r * 0.24,
      r * 0.5,
      r * 0.3,
      r * 0.16,
      {
        z: s * 0.4,
      },
    )
}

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
      i % 2 ? FIR : '#38904f',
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
  const p = stage.sample(80)
  const tree = stage.site(80, -23, p.y + 0.15)
  stage.stand(tree, lanternTree)
  stage.lamp(tree, '#ffb45a', 19, 1.7, 6)
  stage.close(stage.site(70, -14.2, p.y + 0.15), (b) => riceMan(b, false))
  stage.close(stage.site(1332, 15.5, p.y), (b) => riceMan(b, false))

  yield 'tree'
  // A garland and a wreath on the great gate.
  const gate = stage.onRoad(0)
  const half = reach(gate.p, 1) + 2.2
  stage.stand(gate, (b, far) => {
    for (const z of [-0.8, 0.8]) {
      const path = hang([-half, 11, z], [half, 11, z], 1.5, far ? 5 : 14)
      pipe(b, FIR, path, 0.34, far ? 3 : 5)
      b.glow = 1
      path.forEach(([x, y], i) =>
        b.box(
          BULBS[i % 5],
          x,
          y - 0.1,
          z + Math.sign(z) * 0.4,
          0.34,
          0.34,
          0.26,
        ),
      )
      b.glow = 0
    }
    for (const x of [-half + 0.2, half - 0.2]) wreath(b, far, x, 6.4, 1.1, 1.3)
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
      if (Math.abs(s - 274) < 12 || Math.abs(s - 334) < 12) continue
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
        stage.close(w, (b) => wreath(b, false, 0, 4.4, 0.1, 0.8))
      }
    }
  }
  yield* line(206, 330, 1, 5.3, 6.8)
  yield* line(214, 330, -1, 5.3, 6.8)
  yield* line(342, 390, 1, 5.3, 6.8)
  yield* line(408, 500, 1, 7.1, 6.8)
  yield* line(102, 180, 1, 1.8, 7.4)

  // One long string of bulbs winds up the pagoda to a star on the spire.
  for (let s = FOOT + 4; s < CROWN + 14; s += 3) {
    yield 'lights'
    const q = stage.sample(s)
    const lat = reach(q, 1) + 0.9
    stage.plot.at(q.s).forEach((b, level) => {
      if (level && s % 2) return
      b.glow = 1
      const size = level ? 0.55 : 0.32
      b.box(
        BULBS[Math.floor(s / 3) % 5],
        q.x - q.nx * lat,
        q.y + 1.75,
        q.z - q.nz * lat,
        size,
        size,
        size,
        { x: 0.6, y: s },
      )
      b.glow = 0
    })
  }
  // Garlands on every gate and door frame of the climb.
  const garland = (s: number, half: number, high: number, mid = 0.6) =>
    stage.stand(stage.onRoad(s, mid), (b, far) => {
      const path = hang(
        [-half, high, 0.7],
        [half, high, 0.7],
        0.9,
        far ? 4 : 12,
      )
      pipe(b, FIR, path, 0.26, far ? 3 : 5)
      b.glow = 1
      path.forEach(([x, y], i) =>
        b.box(BULBS[(i + s) % 5], x, y - 0.06, 0.98, 0.3, 0.3, 0.2),
      )
      b.glow = 0
      wreath(b, far, 0, high - 1.6, 0.8, 0.8)
    })
  for (const s of DOORS) {
    garland(s, 7.2, 8.9, 0)
    yield 'garlands'
  }
  for (const s of GATES) {
    garland(s, 7.6, 7.4)
    yield 'garlands'
  }
  // And a wreath on every other pillar, above the crests.
  for (let s = FOOT + 8; s < CROWN - 14; s += 16) {
    yield 'wreaths'
    if (atRing(s)) continue
    const q = stage.sample(s)
    stage.close(stage.site(s, -reach(q, -1), q.y), (b) =>
      wreath(b, false, 0.1, 7.45, 0.3, 1),
    )
  }
  const c = tower(stage)
  stage.stand(
    { ...stage.onRoad(700), x: c.x, y: 109, z: c.z, yaw: 0.6 },
    (b) => {
      b.glow = 1
      star(b, 0, 0, 0, 5)
      b.glow = 0
    },
  )

  // Wreaths and coloured cables on the bridge.
  yield 'star'
  const span = { ...bridgeSite(stage), y: 0 }
  stage.stand(span, (b, far) => {
    for (const z of [-7.4, 7.4]) {
      const path = hang(
        [-BRIDGE_HALF, BRIDGE.top, z],
        [BRIDGE_HALF, BRIDGE.top, z],
        BRIDGE.top - 17,
        far ? 10 : 30,
      )
      b.glow = 1
      path.forEach(([x, y], i) =>
        b.box(BULBS[i % 5], x, y + 0.7, z, 0.8, 0.8, 0.8),
      )
      b.glow = 0
    }
    for (const x of [-BRIDGE_HALF, BRIDGE_HALF]) {
      const from = b.pos.length
      wreath(b, far, 0, BRIDGE.top - 5, 2, 4)
      b.rework(from, (v) => v.set(x + v.z, v.y, -v.x))
    }
  })

  // White stripes turn the chopsticks into candy canes.
  yield 'bridge'
  const bowl = stage.onRoad((BOWL0 + BOWL1) / 2)
  stage.close(bowl, (b) => {
    for (const x of [-0.6, 0.9])
      for (let i = 0; i < 8; i++) {
        const u = 0.18 + i * 0.09
        const v = u + 0.04
        b.tube(
          CREAM,
          x - 1.6 + 3.4 * u,
          2 + 10.4 * u,
          -1 + 3 * u,
          0.27 + u * 0.12,
          x - 1.6 + 3.4 * v,
          2 + 10.4 * v,
          -1 + 3 * v,
          0.27 + v * 0.12,
          7,
          false,
        )
      }
  })
  // Presents under the lantern wall and round the tree.
  for (let i = 0; i < 9; i++) {
    yield 'market'
    const g = stage.site(76 + hash(i) * 9, -18 - hash(i * 3) * 9, p.y + 0.15)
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
    1300,
    'MERRY CHRISTMAS! メリークリスマス',
    NEON.red,
    8.6,
    16,
    1.9,
    RED,
  )
}
