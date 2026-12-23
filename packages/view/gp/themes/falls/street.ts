// Where the town stands: Railroad Avenue, the depot and Main Street.
import type { Steps } from '../../steps'
import type { Bag } from '../../mesh'
import type { Stage } from '../../stage'
import { bench, car, crowd } from '../../town'
import { lampPost, longSign, shopSign, spot, WOOD_LONG } from './parts'
import {
  caboose,
  depot,
  engine,
  handcar,
  platform,
  roundhouse,
  semaphore,
  siding,
  tender,
  tunnel,
  waterTower,
} from './station'
import {
  bandstand,
  church,
  hall,
  house,
  hydrant,
  mailbox,
  mural,
  shop,
  SHOPS,
  statue,
} from './town'

const WEST = -Math.PI / 2
/** Places along the road for each shop of the list. The hall stands between. */
export const PLOTS = [
  99.5, 105, 110, 115, 131.5, 136.5, 141.5, 146.5, 151.5, 156.5, 165.5,
]
export const HALL = 123.6
export const SHOP_LAT = -21.4
/** The old line beside the road. */
export const LINE = { x: -18.5, y: 0.7, engine: -36 }
export const DEPOT = { x: -29.6, z: -19 }

/** House plots on the hills: place, and the way each looks. */
const HOMES: [x: number, z: number, yaw: number][] = [
  [-60, -14, WEST],
  [-66, -34, WEST],
  [-58, 8, WEST],
  [-76, -4, WEST],
  [-62, 34, WEST],
  [-52, -104, WEST],
  [-58, -88, WEST],
  [-18, -170, -0.2],
  [-2, -174, 0],
  [14, -172, 0.1],
  [-10, -188, 0],
  [8, -190, 0],
  [48, -162, 0.4],
  [62, -158, 0.6],
  [58, -174, 0.4],
]

export function* street(stage: Stage): Steps<void> {
  const letter = stage.letter.bind(stage)

  // ---- The railway ------------------------------------------------------
  let at = spot(stage, DEPOT.x, DEPOT.z, WEST, 1.05)
  stage.stand(at, depot)
  letter(at, 'SNOQUALMIE', 4.42, 6.5, 6.4, 1.05, shopSign('#24503c'), -3)
  stage.land.cast(at.x, at.z, 12, 6, 0.4)
  stage.stand(spot(stage, -22.4, -19, WEST, 0.75), (b, far) =>
    platform(b, far, 27),
  )
  stage.stand(spot(stage, LINE.x, -28, 0, LINE.y), (b, far) =>
    siding(b, far, 60),
  )
  yield 'depot'
  stage.stand(spot(stage, LINE.x, LINE.engine, 0, LINE.y + 0.3), engine)
  stage.stand(spot(stage, LINE.x, -43.9, 0, LINE.y + 0.3), tender)
  stage.stand(spot(stage, LINE.x, -51, 0, LINE.y + 0.3), caboose)
  stage.stand(spot(stage, LINE.x, -1.6, 0, LINE.y + 0.3), handcar)
  at = spot(stage, LINE.x + 2.3, -40, WEST, LINE.y)
  letter(at, 'LOCO 7 STILL THINKS IT CAN', 1.6, 0, 7.4, 1.18, WOOD_LONG)
  stage.stand(spot(stage, -21.6, -58, 0, 1), (b) => semaphore(b, true))
  stage.stand(spot(stage, 20.5, -73, 0, 1), (b) => semaphore(b, false))
  stage.stand(spot(stage, -49, -66, WEST, 1), tunnel)
  stage.stand(spot(stage, 46.6, -66, -WEST, 1), tunnel)
  stage.stand(stage.site(84, -21), waterTower)
  yield 'trains'
  at = stage.site(48, 37, 1.6)
  stage.stand(at, roundhouse)
  letter(at, 'ROUNDHOUSE NAPS', 5.6, 4.6, 8, 1.2, shopSign('#24303f'))
  stage.land.cast(at.x, at.z, 12, 6, 0.4)
  stage.notice(52, -12.6, 'TRAIN ALWAYS WINS', 4.6, 1.2, 'warn', 3)
  yield 'railway'

  // ---- Main Street --------------------------------------------------------
  for (const [i, o] of SHOPS.entries()) {
    const q = stage.site(PLOTS[i], SHOP_LAT)
    const place = { ...q, y: q.p.y + 0.14 }
    stage.stand(place, (b, far) => shop(b, far, o, i * 5 + 1))
    stage.land.cast(place.x, place.z, 6, 5, 0.35)
    letter(
      place,
      o.sign,
      o.h < 7 ? o.h - 1.15 : 4.35,
      3.66,
      o.h < 7 ? 7 : 6.2,
      o.h < 7 ? 1.4 : 1.1,
      shopSign(o.back),
    )
    stage.lamp(
      {
        x: place.x + Math.sin(-place.yaw) * 5,
        y: place.y,
        z: place.z + Math.cos(place.yaw) * 5,
      },
      '#ffcf8a',
      9,
      0.8,
      2.4,
    )
    yield 'shop'
  }
  const extra = (
    i: number,
    text: string,
    up: number,
    out: number,
    w: number,
    h: number,
    back: string,
    along = 0,
  ) => {
    const q = stage.site(PLOTS[i], SHOP_LAT)
    letter(
      { ...q, y: q.p.y + 0.14 },
      text,
      up,
      out,
      w,
      h,
      longSign(back),
      along,
    )
  }
  // The side of the pie shop greets the town's visitors. It is not dry yet.
  const pies = stage.site(PLOTS[0], SHOP_LAT)
  const wall = { ...pies, y: pies.p.y + 0.14 }
  stage.stand(wall, mural)
  letter(
    { ...wall, yaw: wall.yaw + Math.PI / 2 },
    'PIE IS A VEGETABLE',
    5.5,
    4.58,
    6.6,
    1.1,
    longSign('#8f2440'),
  )
  extra(1, 'IF HE CAN’T, MARY CAN', 8.05, 3.62, 6, 0.95, '#a4523c')
  extra(2, 'LEFT ONES HALF PRICE', 6.7, 3.62, 7, 1, '#3f6f2a')
  extra(7, 'OTTO APPROVED', 6.4, 3.62, 5.6, 0.9, '#2f7f6a')
  extra(8, 'RAIN 2: STILL RAINING', 3.2, 5.3, 7.4, 1.2, '#b3152a')
  at = stage.site(HALL, SHOP_LAT - 1.4)
  at = { ...at, y: at.p.y + 0.14 }
  stage.stand(at, hall)
  letter(at, 'TOWN HALL', 4.6, 6.5, 5, 0.9, shopSign('#24503c'))

  yield 'town hall'
  // What a pavement needs.
  const things = [
    hydrant,
    mailbox,
    (b: Bag) => bench(b),
    (b: Bag) => bench(b, '#c9402f'),
  ]
  for (let i = 0; i < 9; i++) {
    const q = stage.site(101 + i * 7, -16.6)
    stage.close({ ...q, y: q.p.y + 0.14 }, things[i % 4])
  }
  for (const s of [96, 107, 117, 127, 137, 147, 157, 166])
    lampPost(stage, s, -12.6)
  for (const s of [8, 26, 44, 78]) lampPost(stage, s, -12.4)
  for (const s of [14, 1172, 1190])
    for (const side of [-1, 1]) lampPost(stage, s, side * 12.4)
  for (let i = 0; i < 6; i++) crowd(stage, 103 + i * 10.5, -13.6, 5)

  // Parked below the trees, and behind the roundhouse.
  const cars: [
    number,
    number,
    number,
    string,
    'sedan' | 'van' | 'pickup' | 'beetle' | 'fifties',
  ][] = [
    [-20.5, -84, 0.2, '#ff8a3d', 'pickup'],
    [-38, 4, 1.5, '#4fae8c', 'fifties'],
    [-38, 9, 1.5, '#c9402f', 'beetle'],
    [-38, 14, 1.5, '#2f7fd0', 'sedan'],
    [22, -26, 0.3, '#ffc531', 'van'],
    [22, -20, 0.2, '#7a55c4', 'fifties'],
  ]
  for (const [x, z, yaw, c, look] of cars)
    stage.stand(spot(stage, x, z, yaw), (b, far) => car(b, far, c, look), 1.12)
  yield 'main street'

  // ---- The green, and the hills behind the town ----------------------------
  at = spot(stage, 22, -101, 0.5, 0.9)
  stage.stand(at, bandstand)
  stage.lamp(at, '#ffdf9a', 15, 1.3, 4)
  stage.stand(spot(stage, 25, -84, 0.2, 1.4), statue)
  letter(
    spot(stage, 25, -84, 0, 1.4),
    'WHO WAS HE?',
    2,
    1.8,
    4.8,
    0.77,
    longSign('#4a5a4f'),
  )
  stage.stand(spot(stage, -34, -124, -0.7), church)
  HOMES.forEach(([x, z, yaw], i) => {
    const q = spot(stage, x, z, yaw)
    stage.stand(q, (b, far) => house(b, far, i * 1.7 + 1))
    if (i % 2 === 0)
      stage.lamp(
        { x: x - Math.sin(yaw) * 6, y: q.y, z: z + Math.cos(yaw) * 6 },
        '#ffcf8a',
        10,
        0.7,
        2.5,
      )
  })
  yield 'homes'
}
