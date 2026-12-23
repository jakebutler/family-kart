import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, pipe } from '../../shapes'
import type { Stage } from '../../stage'
import { lantern } from './draw'
import { mochiCat, torii } from './festival'
import { shop, SHOPS } from './houses'
import { KANJI, NEON, tall } from './letters'
import { wave } from './market'
import { CREAM, DEEP, DUSK, GOLD, INK, LANTERN, PAPER, RED } from './palette'

const {
  roofs: [ROOF0, ROOF1],
  eaves: EAVES,
} = JAPANTOWN
/** The lucky cat ten metres tall. Its paw belongs to the cast. */
export const CAT = { s: 178, lat: 18.5, size: 3.6, turn: -0.75 }

/** Names over the doors, right side then left. */
const NAMES: readonly (readonly [
  string,
  keyof typeof KANJI | keyof typeof NEON,
])[] = [
  ['ラーメン', 'red'],
  ['ORIGAMI OR BUST', 'gold'],
  ['お茶', 'ink'],
  ['NOODLE POODLE', 'pink'],
  ['すし', 'blue'],
  ['BONSAI: BIG PRICES', 'cream'],
  ['本屋', 'cream'],
  ['DOUGHNUTS? DONUT ASK', 'gold'],
]
const styleOf = (k: string) =>
  k in KANJI && k !== 'gold' ? KANJI[k as 'red'] : NEON[k as 'pink']

/** The ground floor of the shops whose upper doors open on the roofs. */
function under(b: Bag, far: boolean, n: number) {
  const { wall, goods } = SHOPS[n % SHOPS.length]
  b.kind = KIND.stucco
  b.box(wall, 0, 1.6, 0, 8.3, 4.8, 8)
  b.kind = KIND.plain
  b.glow = 0.26
  b.box(n % 2 ? '#ffc56a' : '#ffb35a', 0, 1.9, 4.05, 6.6, 2.5, 0.14)
  b.glow = 0
  if (far) return
  for (const x of [-4, -1.4, 1.4, 4])
    b.box('#6b3d2a', x, 1.9, 4.14, 0.3, 3.7, 0.3)
  b.box('#6b3d2a', 0, 0.45, 4.3, 7, 0.8, 0.6)
  goods.forEach((c, i) => b.box(c, -2.6 + i * 2.6, 1.15, 4.4, 1.5, 0.7, 0.5))
}

export function mall(stage: Stage) {
  // A smaller gate where the street narrows.
  const gate = stage.onRoad(94)
  const half = reach(gate.p, 1) + 1.2
  stage.stand(gate, (b, far) => torii(b, far, half, 11, INK))
  stage.signs.add(
    'ようこそ',
    KANJI.red,
    gate.x,
    gate.p.y + 8.6,
    gate.z + 0.4,
    gate.p.yaw,
    6.4,
    1.6,
  )

  // The right side.
  let n = 0
  for (let s = 103; s < 168; s += 8.6, n++) {
    const p = stage.sample(s)
    const at = stage.site(s, reach(p, 1) + 6, p.y)
    const k = n
    stage.stand(at, (b, far) => shop(b, far, k))
    const [text, style] = NAMES[n % NAMES.length]
    stage.letter(at, text, 4.75, 4.6, 6.4, 1.35, styleOf(style))
    if (n % 2 === 0)
      stage.lamp(
        {
          ...at,
          x: at.x + Math.sin(at.yaw) * 5,
          z: at.z - Math.cos(at.yaw) * 5,
        },
        '#ffb765',
        10,
        1,
        3,
      )
  }
  // The left side: one shop on top of another, with the roofs between.
  n = 0
  for (let s = 102; s < 184; s += 8.6, n++) {
    const p = stage.sample(s)
    const lat = -(reach(p, -1) + 5.2)
    const at = stage.site(s, lat, p.y)
    const k = n
    stage.stand(at, (b, far) => under(b, far, k + 1))
    const up = { ...at, y: p.y + EAVES - 0.3 }
    if (s > ROOF0 + 10) {
      stage.stand(up, (b, far) => shop(b, far, k + 2))
      const [text, style] = NAMES[(n * 3 + 5) % NAMES.length]
      stage.letter(up, text, 4.75, 4.6, 6.2, 1.35, styleOf(style))
    }
    // Arms that carry the roof lane.
    stage.stand(at, (b, far) => {
      if (s < ROOF0 + 14) return
      for (const x of far ? [0] : [-3.6, 3.6]) {
        b.tube('#6b3d2a', x, 1, 4.6, 0.2, x, 3.6, 9.4, 0.16, 4, false)
        b.box('#5b3226', x, 3.55, 7.8, 0.3, 0.3, 7)
      }
    })
  }
  // Murals on the walls that drivers see first.
  const wall = (s: number, lat: number, y: number, w: number, h: number) => {
    const o = stage.sample(s)
    stage.signs.picture(
      'festival wave',
      2,
      wave,
      o.x - o.nx * lat,
      o.y + y,
      o.z - o.nz * lat,
      o.yaw,
      w,
      h,
    )
  }
  wall(98.6, reach(stage.sample(103), 1) + 6, 3.6, 7.2, 4.6)
  wall(114.8, -(reach(stage.sample(119), -1) + 5.2), EAVES + 3.4, 7.2, 4.4)
  // Lanterns from house to house, above the highest jump.
  for (let s = 106, i = 0; s < 190; s += 9, i++) {
    const p = stage.sample(s)
    const l = reach(p, -1) + 1.4
    const r = reach(p, 1) + 2.2
    stage.stand(stage.onRoad(s), (b, far) => {
      const path = hang([-l, 11.6, 0], [r, 9.6, 0], 1.5, far ? 5 : 10)
      pipe(b, DUSK, path, far ? 0.07 : 0.05, 3)
      path.forEach(([x, y], k) => {
        if (k === 0 || k === path.length - 1 || (!far && k % 2 === 0)) return
        lantern(b, far, x, y, 0, 0.72, LANTERN[(k + i * 2) % 4])
      })
    })
    if (i % 2 === 0) stage.lamp(stage.onRoad(s, 1), '#ff9a55', 13, 0.9, 8)
  }
  // Signs that hang out over the lanes, one below another.
  const flags: [number, number, string, readonly [string, string, string]][] = [
    [112, 10.2, '日本町', [RED, GOLD, CREAM]],
    [138, 10.2, '寿司', [INK, CREAM, CREAM]],
    [160, 10.2, '祭', [DUSK, GOLD, GOLD]],
    [124, -11, '花火', [PAPER, RED, RED]],
    [146, -11, 'もち', [RED, GOLD, CREAM]],
    [170, -11, '跳べ', [INK, GOLD, GOLD]],
  ]
  for (const [s, lat, text, colors] of flags) {
    const p = stage.sample(s)
    const y = p.y + (lat < 0 ? EAVES + 4.6 : 6.6)
    const [x, z] = [p.x - p.nx * lat, p.z - p.nz * lat]
    const tallness = text.length * 1.15 + 0.4
    tall(stage, text, colors, x, y, z, p.yaw, 1.5, tallness, { lit: true })
    stage.plot.both(p.s, (b) => {
      b.place(x, y, z, p.yaw)
      b.box(DUSK, 0, 0, -0.02, 1.66, tallness + 0.16, 0.08)
      b.box(DUSK, lat < 0 ? -0.9 : 0.9, tallness / 2 + 0.1, 0, 1.6, 0.12, 0.12)
      b.home()
    })
  }
  // The great cat, on its red cushion, waves at everybody.
  const p = stage.sample(CAT.s)
  const at = stage.site(CAT.s, CAT.lat, p.y)
  stage.stand(at, (b, far) => {
    b.kind = KIND.gloss
    b.box(RED, 0, 0.3, 0.4, CAT.size * 2.8, 1.8, CAT.size * 2.7)
    b.kind = KIND.plain
    b.box(GOLD, 0, 1.1, 0.4, CAT.size * 2.86, 0.24, CAT.size * 2.76)
    for (const x of [-1, 1])
      ball(b, GOLD, x * CAT.size * 1.36, 1.2, CAT.size * 1.66, 0.5, 0.5, 6, 4)
    b.place(at.x, at.y + 1.1, at.z, at.yaw + CAT.turn)
    mochiCat(b, far, CAT.size, false)
  })
  stage.lamp({ ...at, x: at.x - 5 }, '#ffd9a0', 17, 1.6, 7)
  stage.notice(162, 11.4, 'MOCHI SAYS HI', 4.4, 1.2, 'warn', 3.2)
}
