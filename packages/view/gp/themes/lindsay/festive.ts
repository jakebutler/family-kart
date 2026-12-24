// Christmas in the valley: every string of lights that the town owns.
import { riseOf } from '../../../../gp/rides/trough'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, hoop, lathe, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { stringLights } from '../../town'
import { TOWER } from './models'
import { treeAt } from './orchard'
import { GAP, GROVE, INK, ORANGE, RED, RUN, SHED, TREES, WHITE } from './place'
import { GLASS } from './squeezer'
import { HOUSE_AT, lot, TOWER_AT } from './street'
import { across, roadSite } from './sweep'

const WARM = ['#ffd257', '#ffb03c']
const MIXED = ['#ff4a3a', '#ffd257', '#46c86a', '#ff9a2e', '#4aa8ff']
const PINE = '#2f7a3f'

const bulb = (b: Bag, c: string, x: number, y: number, z: number, r = 0.16) => {
  b.glow = 1
  ball(b, c, x, y, z, r, undefined, 4, 2)
  b.glow = 0
}

/** A star with five points, facing +z and -z. */
const TAU = Math.PI * 2
function star(b: Bag, x: number, y: number, z: number, r: number) {
  b.glow = 0.9
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    b.box(
      '#ffd23f',
      x + Math.sin(a) * r * 0.5,
      y + Math.cos(a) * r * 0.5,
      z,
      r * 0.36,
      r,
      r * 0.2,
      { z: -a },
    )
  }
  ball(b, '#ffe27a', x, y, z, r * 0.42, undefined, 6, 4)
  b.glow = 0
}

/** Citrus leaves and lights in a ring, with a bow. */
function wreath(b: Bag, x: number, y: number, z: number, r: number) {
  const from = b.pos.length
  hoop(b, PINE, 0, 0, 0, r, r * 0.4, r * 0.36, 10)
  b.rework(from, (v) => v.set(x + v.z, y + v.y, z + v.x))
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    bulb(
      b,
      i % 2 ? ORANGE : '#ffd257',
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
      z + r * 0.24,
      r * 0.15,
    )
  }
  for (const s of [-1, 1])
    b.box(RED, x + s * r * 0.3, y - r, z + r * 0.26, r * 0.55, r * 0.34, 0.1, {
      z: s * 0.5,
    })
}

function gift(
  b: Bag,
  x: number,
  z: number,
  size: number,
  c: string,
  d: string,
) {
  b.box(c, x, size / 2, z, size, size, size)
  b.box(d, x, size / 2, z, size * 1.03, size * 1.02, size * 0.2)
  b.box(d, x, size / 2, z, size * 0.2, size * 1.02, size * 1.03)
  for (const s of [-1, 1])
    b.box(
      d,
      x + s * size * 0.2,
      size * 1.1,
      z,
      size * 0.4,
      size * 0.16,
      size * 0.16,
      {
        z: s * 0.5,
      },
    )
}

function candy(b: Bag, far: boolean, high = 3) {
  const path: [number, number, number][] = [
    [0, -0.3, 0],
    [0, high * 0.35, 0],
    [0, high * 0.75, 0],
    [0.25, high * 0.96, 0],
    [0.8, high, 0],
    [1.15, high * 0.84, 0],
  ]
  pipe(b, WHITE, path, 0.24, far ? 4 : 7)
  if (far) return
  for (let i = 0; i < 5; i++)
    b.tube(
      RED,
      0,
      0.1 + i * 0.46,
      0,
      0.26,
      0,
      0.32 + i * 0.46,
      0,
      0.26,
      7,
      false,
    )
  b.box(RED, 0.5, high * 0.99, 0, 0.26, 0.54, 0.54, { z: 0.2 })
}

/** One of the eight that pull the sleigh. The valley has no reindeer. */
function flyingCow(
  b: Bag,
  far: boolean,
  x: number,
  y: number,
  z: number,
  lead: boolean,
) {
  const from = b.pos.length
  const n = far ? 5 : 8
  lathe(
    b,
    '#fff6e8',
    0,
    0,
    0,
    [
      [0.3, -1.3],
      [0.8, -0.9],
      [0.85, 0.5],
      [0.4, 1.1],
    ],
    n,
  )
  b.rework(from, (v) => v.set(x + v.x, y - v.z, z + v.y))
  if (!far) {
    b.lump('#5a3a2a', x + 0.5, y + 0.4, z - 0.3, 0.42, 0.42, 0.5, 2, 0)
    b.lump('#5a3a2a', x - 0.5, y + 0.3, z + 0.4, 0.38, 0.4, 0.46, 5, 0)
  }
  b.box('#fff6e8', x, y + 0.7, z + 1.35, 0.7, 0.75, 0.9)
  b.box('#ffb6ae', x, y + 0.5, z + 1.85, 0.6, 0.42, 0.3)
  for (const s of [-1, 1]) {
    // Antlers from the costume shop.
    b.tube(
      '#8a5a36',
      x + s * 0.2,
      y + 1,
      z + 1.2,
      0.07,
      x + s * 0.6,
      y + 1.8,
      z + 1.1,
      0.04,
      4,
    )
    b.tube(
      '#8a5a36',
      x + s * 0.42,
      y + 1.45,
      z + 1.15,
      0.05,
      x + s * 0.8,
      y + 1.5,
      z + 1.4,
      0.03,
      3,
    )
    if (!far) b.box(INK, x + s * 0.2, y + 0.85, z + 1.82, 0.12, 0.16, 0.06)
    // Galloping.
    b.box('#fff6e8', x + s * 0.4, y - 0.8, z + 0.95, 0.24, 1.1, 0.24, {
      x: -0.8,
    })
    b.box('#fff6e8', x + s * 0.4, y - 0.8, z - 0.95, 0.24, 1.1, 0.24, {
      x: 0.8,
    })
  }
  b.box(RED, x, y + 0.1, z + 0.75, 1.72, 1.72, 0.16)
  if (lead) bulb(b, '#ff2f2f', x, y + 0.58, z + 2.08, 0.26)
}

function sleigh(b: Bag, far: boolean) {
  b.sway = 0.35
  b.phase = 0.2
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1])
      flyingCow(b, far, s * 1.5, 0.5 + i * 0.25, 4.5 + i * 4, i === 3 && s > 0)
  for (const s of [-1, 1]) {
    pipe(
      b,
      '#8a5a36',
      [
        [s * 0.8, 0.4, 2],
        [s * 1.5, 0.8, 9],
        [s * 1.5, 1.6, 17],
      ],
      0.05,
      3,
    )
    pipe(
      b,
      '#ffd24a',
      [
        [s * 1.1, -1, -2.6],
        [s * 1.1, -1.1, 1.4],
        [s * 1.1, -0.4, 2.6],
        [s * 1.1, 0.5, 2.4],
      ],
      0.1,
      4,
    )
  }
  b.kind = KIND.gloss
  b.box(RED, 0, 0, 0, 2.6, 1.1, 4)
  b.box(RED, 0, 1.2, -1.7, 2.6, 1.9, 0.5, { x: -0.2 })
  b.box(RED, 0, 0.7, 1.8, 2.6, 1.3, 0.4, { x: 0.3 })
  b.kind = KIND.plain
  b.box('#ffd24a', 0, 0.55, 0, 2.74, 0.16, 4.1)
  // The driver, in his working clothes, and a sack of oranges.
  ball(b, RED, 0, 1.3, 0.1, 0.8, 0.9, far ? 6 : 10, far ? 4 : 6)
  b.box(WHITE, 0, 0.9, 0.1, 1.66, 0.24, 1.66)
  ball(b, '#f3d0ae', 0, 2.4, 0.2, 0.46, undefined, far ? 6 : 9, 5)
  ball(b, WHITE, 0, 2.15, 0.45, 0.46, 0.42, far ? 5 : 8, 4)
  b.cone(RED, 0, 2.65, 0.1, 0.46, 0.9, far ? 5 : 8)
  b.box(WHITE, 0, 2.68, 0.12, 1, 0.2, 1)
  ball(b, WHITE, 0, 3.55, 0.1, 0.18, undefined, 5, 3)
  b.lump('#c98d52', 0, 1.5, -1.2, 1.1, 1, 0.8, 3)
  for (let i = 0; i < (far ? 3 : 7); i++)
    ball(
      b,
      ORANGE,
      -0.7 + (i % 4) * 0.45,
      2.3 + (i % 2) * 0.3,
      -1.3 + (i > 3 ? 0.4 : 0),
      0.32,
      undefined,
      6,
      4,
    )
  b.sway = 0
  b.phase = 0
}

function* town(stage: Stage) {
  // Lights along the eaves of every shop, and garlands from side to side.
  const eaves = (s0: number, s1: number, side: number) => {
    for (let s = s0; s < s1 - 1; s += 9) {
      const p = lot(stage, s % 1366, side * 15.4)
      const q = lot(stage, Math.min(s1, s + 9) % 1366, side * 15.4)
      const [near] = stage.plot.at(s % 1366)
      const y = Math.max(p.y, q.y) + 8.5
      stringLights(near, [p.x, y, p.z], [q.x, y, q.z], {
        n: 11,
        sag: 0.55,
        size: 0.17,
        colors: side < 0 ? WARM : MIXED,
      })
    }
  }
  eaves(1338, 1366 + 23, -1)
  yield 'eaves'
  eaves(1335, 1366 + 17, 1)
  yield 'eaves'
  eaves(48, 98, -1)
  yield 'eaves'
  eaves(90, 102, 1)
  for (const [s, big] of [
    [1340, 1],
    [1355, 0],
    [60, 1],
    [78, 0],
    [98, 1],
  ]) {
    const l = lot(stage, s, -16)
    const r = lot(stage, s, 16)
    const y = l.p.y + 9
    stage.plot.at(s).forEach((b, level) => {
      const path = hang([l.x, y, l.z], [r.x, y, r.z], 1.6, level ? 6 : 14)
      pipe(b, PINE, path, 0.3, level ? 3 : 5)
      if (!level)
        path.forEach(([x, py, z], i) => {
          bulb(b, MIXED[i % 5], x, py - 0.35, z + 0.2, 0.2)
          bulb(b, MIXED[(i + 2) % 5], x, py - 0.1, z - 0.3, 0.2)
        })
      b.place(l.p.x, y - 1.2, l.p.z, l.p.yaw)
      if (big) star(b, 0, 0, 0, 1.7)
      else wreath(b, 0, 0, 0, 1.3)
      b.home()
    })
    stage.lamp(roadSite(stage, s), '#ffcf5a', 12, 1.1, 7)
    yield 'eaves'
  }
  stage.over(
    1290,
    'MERRY CHRISTMAS, MOM & DAD',
    { back: '#b3261e', edge: '#ffd98a', ink: '#fffaf0', lit: true },
    8,
    17,
    2.1,
    PINE,
  )
  yield 'eaves'
  // The great orange tree is the town's Christmas tree.
  const tree = lot(stage, 1318, -24)
  stage.stand(tree, (b, far) => {
    const many = far ? 26 : 90
    for (let i = 0; i < many; i++) {
      const h = 1 - (2 * (i + 0.5)) / many
      const w = Math.sqrt(1 - h * h)
      const a = i * 2.399
      bulb(
        b,
        MIXED[i % 5],
        Math.cos(a) * w * 14,
        16 + h * 7.6,
        Math.sin(a) * w * 14,
        far ? 0.5 : 0.36,
      )
    }
    star(b, -2, 26.4, 2, 3)
    ;(
      [
        [4, 5, 1.6, RED, '#ffd257'],
        [5.6, 3.4, 1.1, '#2f86c9', WHITE],
        [2.4, 6.2, 1.2, '#46a35b', RED],
        [-3.8, 5.4, 1.5, ORANGE, WHITE],
        [-5.6, 4.4, 1, '#e77fa6', '#ffd257'],
      ] as const
    ).forEach(([x, z, size, c, d]) => gift(b, x, z, size, c, d))
  })
  stage.lamp(tree, '#ffcf5a', 20, 1.6, 14)
  yield 'great tree'
  // Bill and Carolyn's house, outlined in light.
  stage.stand(lot(stage, HOUSE_AT.s, HOUSE_AT.lat), (b, far) => {
    const line = (
      p: [number, number, number],
      q: [number, number, number],
      n: number,
      set = WARM,
    ) =>
      stringLights(b, p, q, {
        n: far ? 5 : n,
        sag: 0.12,
        size: far ? 0.24 : 0.13,
        colors: set,
      })
    line([-6.9, 3.95, 4], [6.9, 3.95, 4], 26, MIXED)
    line([-7.1, 4.5, 0.3], [7.1, 4.5, 0.3], 24)
    line([-7.1, 7.9, -4.6], [7.1, 7.9, -4.6], 22)
    for (const s of [-1, 1]) line([s * 7.1, 4.5, 0.3], [s * 7.1, 7.9, -4.6], 10)
    if (far) return
    wreath(b, 0, 2.5, -0.1, 0.5)
    for (const x of [-6.2, -2.4, 2.4, 6.2])
      for (let i = 0; i < 6; i++)
        bulb(
          b,
          i % 2 ? RED : WHITE,
          x + Math.sin(i * 2) * 0.17,
          1 + i * 0.5,
          3.2 + Math.cos(i * 2) * 0.17,
          0.09,
        )
    gift(b, 3.4, 2.2, 0.7, RED, WHITE)
    gift(b, 4.4, 2.4, 0.5, '#2f86c9', '#ffd257')
  })
}

/** Yields between its parts, so that phones get their answers. */
export function* festive(stage: Stage) {
  const { track } = stage
  yield* town(stage)
  yield 'town lights'
  // The water tower becomes a tree of light.
  stage.stand(lot(stage, TOWER_AT.s, TOWER_AT.lat), (b, far) => {
    const n = far ? 6 : 12
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      stringLights(
        b,
        [Math.cos(a) * TOWER.ring, TOWER.high - 0.6, Math.sin(a) * TOWER.ring],
        [Math.cos(a) * 10.5, 0.4, Math.sin(a) * 10.5],
        {
          n: far ? 5 : 12,
          sag: 0.6,
          size: far ? 0.34 : 0.2,
          colors: [MIXED[i % 5]],
        },
      )
    }
  })
  yield 'tower lights'
  // The packing house wears lights along its front.
  across(stage, SHED.s0, (b, far) => {
    const tops: [number, number][] = [
      [-15.4, 9],
      [0, 15.8],
      [15.4, 9],
    ]
    for (let i = 0; i < 2; i++) {
      const [p, q] = [tops[i], tops[i + 1]]
      stringLights(b, [p[0], p[1], 1], [q[0], q[1], 1], {
        n: far ? 7 : 20,
        sag: 0.05,
        size: 0.2,
        colors: MIXED,
      })
    }
    for (const x of [-11.6, 11.6]) wreath(b, x, 5.4, 0.9, 1.2)
  })
  yield 'hall lights'
  // Garlands between the trusses inside.
  for (let s = SHED.s0 + 8, i = 0; s < SHED.s1 - 16; s += 16, i++) {
    across(stage, s, (b, far) => {
      stringLights(b, [-12.6, 8, 0], [12.6, 8, 0], {
        n: far ? 7 : 22,
        sag: 0.9,
        size: 0.17,
        colors: i % 2 ? WARM : MIXED,
      })
      if (!far) wreath(b, 0, 7.4, 0, 0.8)
    })
    if (i % 4 === 3) yield 'hall lights'
  }
  yield 'hall lights'
  // Both rims of the flume, all the way down.
  for (let s = RUN.s0 + 20, i = 0; s < RUN.s1 - 8; s += 3, i++) {
    if (s > GAP.s0 && s < GAP.s1) continue
    const p = track.samples[Math.round(s / 2)]
    for (const side of [-1, 1]) {
      const lat = side * (reach(p, side) + 0.3)
      const up = riseOf(p, lat) + 0.4
      stage.plot.at(s).forEach((b, level) => {
        if (level && i % 2) return
        bulb(
          b,
          MIXED[i % 5],
          p.x - p.nx * lat,
          p.y + up,
          p.z - p.nz * lat,
          level ? 0.32 : 0.2,
        )
      })
    }
  }
  yield 'flume lights'
  // Lights round the glass, like sugar on its rim.
  const glass = stage.site(GLASS.s, GLASS.lat)
  stage.stand(glass, (b, far) => {
    const n = far ? 10 : 30
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      bulb(
        b,
        MIXED[i % 5],
        Math.cos(a) * (GLASS.r + 0.3),
        GLASS.tall,
        Math.sin(a) * (GLASS.r + 0.3),
        far ? 0.4 : 0.26,
      )
    }
  })
  // Sixteen hooves and one red nose over the orchard.
  const at = roadSite(stage, 930, -22, 17)
  stage.stand(at, sleigh, 1.25, Math.PI + 0.12)
  // The trees of the grove are dressed up too, one row more than the next.
  for (const [i, { s, lat }] of TREES.entries()) {
    if (i % 2) continue
    const { shape, size, turn } = treeAt(i)
    // Middle, half height and radius of each kind of crown.
    const [mid, tall, wide] =
      shape === 'round' ? [4.9, 2.3, 2.75] : [5.5, 2.7, 4.15]
    across(
      stage,
      s,
      (b, far) => {
        const tone = (k: number) => (i % 4 ? WARM[k % 2] : MIXED[k % 5])
        if (shape === 'leaning') {
          // Three strings hang below its long arm, right over the alley.
          const [c, q] = [Math.cos(turn) * size, Math.sin(turn) * size]
          const n = far ? 4 : 13
          for (const [m, z0] of [-1.7, 0, 1.7].entries())
            for (let k = 0; k < n; k++) {
              const u = (k + 0.5) / n
              const x = -2 + u * 7.4
              const y = 4.1 + 2.1 * u ** 0.8 - 0.3 * Math.sin(u * 9.4) ** 2
              const z = z0 + Math.sin(u * 5 + m) * 0.3
              bulb(
                b,
                tone(k + m),
                x * c + z * q,
                y * size,
                z * c - x * q,
                far ? 0.24 : 0.13,
              )
            }
          return
        }
        const many = far ? 9 : 38
        for (let k = 0; k < many; k++) {
          const u = (k + 0.5) / many
          const a = u * TAU * 4
          const h = -0.5 + u * 1.38
          const w = wide * Math.sqrt(Math.max(0, 1 - h * h)) * size
          bulb(
            b,
            tone(k),
            Math.cos(a) * w,
            (mid + h * tall) * size,
            Math.sin(a) * w,
            far ? 0.24 : 0.14,
          )
        }
        star(b, 0, (mid + tall) * size + 0.75, 0, 0.7)
      },
      lat,
    )
    if (i % 4 === 0) stage.lamp(roadSite(stage, s, lat), '#ffcf5a', 7, 0.7, 3)
    if (i % 12 === 10) yield 'grove lights'
  }
  yield 'grove lights'
  // Candy canes along the grove, and over the hay.
  const canes: [number, number][] = []
  for (let s = GROVE.s0 + 40; s < GROVE.s1 - 20; s += 22)
    canes.push([s, 1], [s + 11, -1])
  for (let s = 1126; s < 1166; s += 10) canes.push([s, 1], [s, -1])
  for (const [s, side] of canes) {
    const p = track.samples[Math.round(s / 2)]
    const q = stage.site(s, side * (reach(p, side) + 1.2))
    stage.stand(q, (b, far) => candy(b, far), 1.15, hash(s) - 0.5)
  }
  yield 'candy canes'
}
