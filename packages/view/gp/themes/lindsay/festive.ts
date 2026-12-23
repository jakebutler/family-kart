// Christmas in the valley: every string of lights that the town owns.
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, hoop, lathe, pipe } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { bunting, stringLights } from '../../town'
import { TOWER } from './models'
import { FLUME, HALL, INK, ORANGE, RED, SLIDE, spot, WHITE } from './place'
import { HOUSE, TOWER_AT, TREE_AT } from './plan'

const WARM = ['#ffd257', '#ffb03c']
const MIXED = ['#ff4a3a', '#ffd257', '#46c86a', '#ff9a2e', '#4aa8ff']
const PINE = '#2f7a3f'

const bulb = (b: Bag, c: string, x: number, y: number, z: number, r = 0.16) => {
  b.glow = 1
  ball(b, c, x, y, z, r, undefined, 4, 2)
  b.glow = 0
}

/** A star with five points, facing +z and -z. */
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
      const p = stage.site(s, side * 15.6)
      const q = stage.site(Math.min(s1, s + 9), side * 15.6)
      const [near] = stage.plot.at(s)
      const y = Math.max(p.p.y, q.p.y) + 8.5
      stringLights(near, [p.x, y, p.z], [q.x, y, q.z], {
        n: 11,
        sag: 0.55,
        size: 0.17,
        colors: side < 0 ? WARM : MIXED,
      })
    }
  }
  eaves(1266, 1288 + 50, -1)
  eaves(1251, 1288 + 14, 1)
  eaves(1288 + 40, 1288 + 50, 1)
  eaves(78, 102, -1)
  for (const [s, big] of [
    [1247, 1],
    [1265, 0],
    [26, 1],
    [90, 1],
  ]) {
    const l = stage.site(s, -16)
    const r = stage.site(s, 16)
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
      if (big) star(b, 0, 0, 0, 1.9)
      else wreath(b, 0, 0, 0, 1.3)
      b.home()
    })
    stage.lamp(stage.onRoad(s), '#ffcf5a', 12, 1.1, 7)
  }
  for (let s = 1216, i = 0; s < 1288 + 112; s += 19, i++) {
    if (s - 1288 > 50 && s - 1288 < 76) continue
    const at = stage.site(s, i % 2 ? 12.2 : -12.2)
    stage.close(at, (b) => wreath(b, 0, 4, 0.3, 0.6), 1.1)
  }
  stage.over(
    1204,
    'MERRY CHRISTMAS, MOM & DAD',
    { back: '#b3261e', edge: '#ffd98a', ink: '#fffaf0', lit: true },
    8,
    17,
    2.1,
    '#2f7a3f',
  )
  const arch = stage.sample(1204)
  const [near] = stage.plot.at(1204)
  near.place(arch.x, arch.y, arch.z, arch.yaw)
  for (let i = 0; i < 17; i++)
    bulb(near, MIXED[i % 5], -9.6 + i * 1.2, 9.6, 0.5, 0.2)
  near.home()

  yield 'eaves'
  // The great orange tree is the town's Christmas tree.
  const tree = spot(stage, ...TREE_AT)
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
    ;[
      [4, 5, 1.6, RED, '#ffd257'],
      [5.6, 3.4, 1.1, '#2f86c9', WHITE],
      [2.4, 6.2, 1.2, '#46a35b', RED],
      [-3.8, 5.4, 1.5, ORANGE, WHITE],
      [-5.6, 4.4, 1, '#e77fa6', '#ffd257'],
    ].forEach(([x, z, size, c, d]) =>
      gift(
        b,
        x as number,
        z as number,
        size as number,
        c as string,
        d as string,
      ),
    )
  })
  stage.lamp(tree, '#ffcf5a', 20, 1.6, 14)

  yield 'great tree'
  // Bill and Carolyn's house, outlined in light.
  const house = spot(stage, ...HOUSE)
  stage.stand(house, (b, far) => {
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
  // A small orange tree of their own by the steps.
  stage.stand(spot(stage, 14.6, 27.4, 270), (b, far) => {
    b.kind = KIND.leaf
    b.lump('#2b7734', 0, 1.5, 0, 1.1, 1.3, 1.1, 3, 1, '#4f9f3e')
    b.kind = KIND.plain
    for (let i = 0; i < (far ? 6 : 22); i++) {
      const h = 1 - (2 * (i + 0.5)) / (far ? 6 : 22)
      const w = Math.sqrt(1 - h * h) * 1.12
      bulb(
        b,
        MIXED[i % 5],
        Math.cos(i * 2.4) * w,
        1.5 + h * 1.3,
        Math.sin(i * 2.4) * w,
        0.12,
      )
    }
    star(b, 0, 3.2, 0, 0.7)
  })
}

/** Yields between its parts, so that phones get their answers. */
export function* festive(stage: Stage) {
  const { track } = stage
  yield* town(stage)
  yield 'town lights'

  // The water tower becomes a tree of light.
  const base = spot(stage, ...TOWER_AT)
  stage.stand(base, (b, far) => {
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
  // The packing house wears lights along its front and its eaves.
  const front = stage.onRoad(HALL.s0)
  stage.stand(front, (b, far) => {
    const tops: [number, number][] = [
      [-14.5, 14.8],
      [-10.4, 14.8],
      [-10.4, 17],
      [-6.8, 17],
      [-6.8, 22.1],
      [6.8, 22.1],
      [6.8, 17],
      [10.4, 17],
      [10.4, 14.8],
      [14.5, 14.8],
    ]
    for (let i = 0; i + 1 < tops.length; i++) {
      const [p, q] = [tops[i], tops[i + 1]]
      const n = Math.max(
        3,
        Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / (far ? 2.4 : 0.9)),
      )
      stringLights(b, [p[0], p[1], 0.7], [q[0], q[1], 0.7], {
        n,
        sag: 0.05,
        size: 0.18,
        colors: WARM,
      })
    }
    wreath(b, 0, 11.4, 0.9, 1.1)
  })
  stage.lamp(front, '#ffcf5a', 15, 1.4, 12)

  yield 'hall lights'
  // Both sides of the flume, all the way down to the water.
  for (let s = FLUME; s < SLIDE + 12; s += 3)
    for (const side of [-1, 1]) {
      const p = track.samples[Math.round(s / 2)]
      const lat = side * (reach(p, side) + 0.3)
      const c = Math.floor(s / 3) % 2 ? '#ffd257' : '#ff7a1e'
      stage.plot.at(s).forEach((b, level) => {
        if (level && Math.floor(s / 3) % 2) return
        bulb(
          b,
          c,
          p.x - p.nx * lat,
          p.y + 1.85,
          p.z - p.nz * lat,
          level ? 0.3 : 0.2,
        )
      })
    }

  yield 'flume lights'
  // Sixteen hooves and one red nose over the orchard.
  const at = stage.onRoad(648, -15)
  stage.stand({ ...at, y: at.p.y + 15 }, sleigh, 1.25, Math.PI + 0.12)

  // The trees that divide the grove are dressed up too.
  for (const bl of track.blocks) {
    if (bl.look !== 'row') continue
    for (let s = bl.s0 + 2.6; s < bl.s1 - 1; s += 5) {
      const q = stage.onRoad(s, (bl.lat0 + bl.lat1) / 2)
      stage.stand({ ...q, y: q.y + 0.6 }, (b, far) => {
        const many = far ? 8 : 34
        for (let i = 0; i < many; i++) {
          const u = (i + 0.5) / many
          const a = u * Math.PI * 7
          const w =
            2.5 * Math.sqrt(Math.max(0, 1 - ((u * 0.96 - 0.3) / 0.72) ** 2))
          bulb(
            b,
            WARM[i % 2],
            Math.cos(a) * w,
            0.5 + u * 4.6,
            Math.sin(a) * w,
            0.13,
          )
        }
        star(b, 0, 5.8, 0, 0.8)
      })
      stage.lamp(q, '#ffcf5a', 7, 0.8, 3)
    }
  }

  yield 'grove lights'
  // Garlands of light under the old trees on the hill.
  for (const s of [312, 390, 452]) {
    const p = stage.sample(s)
    stage.plot.at(s).forEach((b, level) => {
      b.place(p.x, p.y, p.z, p.yaw)
      const n = level ? 9 : 27
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1) - 0.5) * 25
        const y = 10.2 - (x / 12.5) ** 2 * 2.4 + Math.sin(i * 1.7) * 0.35
        bulb(
          b,
          MIXED[i % 5],
          x,
          y,
          2.6 + Math.sin(i) * 0.3,
          level ? 0.32 : 0.22,
        )
      }
      b.home()
    })
  }
  yield 'garlands'
  // Candy canes round the first corner and the olive bend, and flags of light.
  const canes: [number, number][] = []
  for (let s = 110; s < 158; s += 8) canes.push([s, -1])
  for (let s = 1050; s < 1160; s += 11) canes.push([s, 1])
  for (const [s, side] of canes) {
    const p = track.samples[Math.round(s / 2)]
    const q: Site = stage.site(s, side * (reach(p, side) + 1.2))
    stage.stand(q, (b, far) => candy(b, far), 1.15, hash(s) - 0.5)
  }
  yield 'candy canes'
  // Lanterns hang over the canal.
  for (const s of [800, 824, 900]) {
    const l = stage.site(s, -16)
    const r = stage.site(s, 16)
    const [b] = stage.plot.at(s)
    stringLights(b, [l.x, 7, l.z], [r.x, 7, r.z], {
      n: 16,
      sag: 1.4,
      size: 0.3,
      colors: MIXED,
    })
    for (const p of [l, r])
      b.tube('#2f6a8f', p.x, 0.8, p.z, 0.16, p.x, 7.2, p.z, 0.12, 5)
  }
  const [b] = stage.plot.at(948)
  const p = stage.site(948, -13)
  const q = stage.site(948, 13)
  bunting(b, [p.x, p.p.y + 7, p.z], [q.x, q.p.y + 7, q.z], {
    n: 16,
    size: 0.8,
    colors: [RED, WHITE, '#46a35b'],
  })
}
