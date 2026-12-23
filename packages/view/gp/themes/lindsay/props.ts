// The town, the farms and the jokes beside the road.
import { balloon } from '../../kit'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { ball, hoop, lathe, pipe } from '../../shapes'
import type { SignLook } from '../../signs'
import type { Site, Stage } from '../../stage'
import { bench, bunting, car, hayBale, streetLamp, umbrella } from '../../town'
import { crowd, folk } from './folk'
import { splat, strip, tracks } from './hill'
import { letters } from './letters'
import {
  bandstand,
  barrel,
  clock,
  crate,
  fruitStand,
  garden,
  greatTree,
  home,
  pyramid,
  shop,
  type Shop,
  theatre,
  tower,
  wagonWheel,
} from './models'
import { CREAM, HALL, INK, LEAF, ORANGE, PEEL, RED, spot, WHITE } from './place'
import {
  HOUSE,
  MACHINES,
  OLIVE_AT,
  PUMP,
  TOWER_AT,
  TREE_AT,
  WHEEL,
} from './plan'
import {
  advert,
  canal,
  flume,
  gates,
  giantCrate,
  machine,
  mural,
  olive,
  packingHouse,
  pump,
  railroad,
  siphon,
} from './works'

const look = (back: string, ink = '#fffaf0', edge = '#ffd98a'): SignLook => ({
  back,
  edge,
  ink,
})
const TEAL = look('#1f6f73')
const BARN = look('#a8382a')
const STREET = look('#17663f', '#ffffff', '#ffffff')
const HAND = look('#8a5733', '#fff0cf', '#f0d2a0')
const SUN = look('#ffc531', '#7a2f1a', '#d8502a')
/** Bulbs or tubes: these shine at night. */
const NEON: SignLook = {
  back: '#23333f',
  edge: '#ff9a3c',
  ink: '#ffe9a8',
  lit: true,
}

/** A shop of the main street with its name above the awning. */
function store(
  stage: Stage,
  e: number,
  n: number,
  name: string,
  style: SignLook,
  o: Shop,
) {
  const at = spot(stage, e, n, e < 0 ? 90 : 270)
  const h = o.h ?? 8.4
  const w = o.w ?? 11
  const y = Math.max(at.y, at.p.level === 0 ? at.p.y : at.y) + 0.1
  const here = { ...at, y }
  stage.stand(here, (b, far) => shop(b, far, { ...o, w, h }))
  stage.letter(here, name, 4.72, 0.3, w * 0.84, 1.2, style)
  // Light falls out of the windows on a cold night.
  const out = 2.6
  stage.lamps.add(
    at.x - Math.sin(at.yaw) * out,
    y + 2.4,
    at.z + Math.cos(at.yaw) * out,
    '#ffae52',
    9,
    1.7,
  )
  return here
}

function* town(stage: Stage) {
  const brick = KIND.brick
  const stucco = KIND.stucco
  const wood = KIND.wood
  // West side, from the square to the flume.
  store(stage, -17, -17, 'PEEL GOOD BARBER', look('#2f6a8f'), {
    w: 9.6,
    wall: '#f0d7a6',
    kind: stucco,
    awn: '#2f86c9',
    top: 'curve',
    seed: 3,
  })
  stage.signs.picture('advert', 2, advert, -22, 4.7, 21.95, 0, 8.6, 4.6)
  const show = { ...spot(stage, -18, -4.2, 90) }
  show.y = show.p.y + 0.1
  stage.stand(show, theatre)
  stage.letter(show, 'NOW: MIRACLE ON CITRUS ST', 4.3, 3.74, 9.8, 1.25, {
    back: '#fff6da',
    edge: '#e5382f',
    ink: '#8a1f1a',
    lit: true,
  })
  stage.lamp(show, '#ffb03c', 13, 1.7, 6)
  store(stage, -17, 9, 'WELL READ BOOKS', look('#6a3f7a'), {
    w: 10.4,
    wall: '#7fa7a0',
    kind: wood,
    awn: '#7a4a8f',
    door: '#6a3f7a',
    seed: 5,
  })
  store(stage, -17, 20.4, 'THE DAILY SQUEEZE', look('#e06a1a'), {
    w: 11,
    wall: '#c9654a',
    awn: ORANGE,
    top: 'step',
    seed: 7,
  })
  store(stage, -17, 33, 'VALLEY GOLD FRUIT CO', look('#2f6a4a'), {
    w: 12.6,
    h: 9.4,
    wall: '#e9bb58',
    kind: stucco,
    awn: '#3f8f6a',
    top: 'curve',
    seed: 11,
  })
  store(stage, -17, 45, 'NUTS & BOLTS & OLIVES', BARN, {
    w: 10,
    wall: '#a8503f',
    awn: '#8a9f3a',
    seed: 13,
  })
  yield 'west side'
  // East side.
  store(stage, 17, -31, 'SOUTHPAW BOWLING', TEAL, {
    w: 11.6,
    wall: '#d9a05a',
    kind: stucco,
    awn: '#2aa7a8',
    top: 'curve',
    seed: 17,
  })
  // Its side wall greets everyone who comes home.
  stage.signs.picture('mural', 4, mural, 22.2, 5.1, 37.05, 0, 9.4, 5.9)
  store(stage, 17, -18.6, 'PIE, THEN MORE PIE', look('#c23a5a'), {
    w: 10.6,
    wall: '#f2e3c4',
    kind: wood,
    awn: '#f08aa8',
    seed: 19,
  })
  store(stage, 17, -6.6, 'CITRUS ST HARDWARE', look('#2f5a8f'), {
    w: 10.8,
    wall: '#b9583f',
    awn: '#ffc531',
    seed: 23,
  })
  store(stage, 17, 45, 'ORANGE YOU GLAD GIFTS', look('#e06a1a'), {
    w: 10.6,
    wall: '#8fb8c9',
    kind: wood,
    awn: ORANGE,
    seed: 29,
  })
  yield 'east side'
  // Beyond the flume.
  store(stage, -17, 83, 'FIRST BANK OF VITAMIN C', look('#2f6a4a'), {
    w: 13,
    h: 9.6,
    wall: '#d8cbb0',
    kind: stucco,
    awn: '#3f8f6a',
    top: 'curve',
    seed: 31,
  })
  store(stage, -17, 97, 'SUDS & SEEDS LAUNDRY', TEAL, {
    w: 11,
    wall: '#c9654a',
    kind: brick,
    awn: '#2aa7a8',
    seed: 37,
  })

  yield 'far end'
  // Bill and Carolyn's house, with the garden that everyone slows down for.
  const house = spot(stage, ...HOUSE)
  stage.stand(house, home)
  stage.letter(house, 'BILL & CAROLYN', 4.95, 3.95, 7.4, 1.15, {
    back: '#fff6e0',
    edge: '#d8632a',
    ink: '#2f6a4a',
  })
  stage.lamp(house, '#ffb868', 15, 1.6, 3)
  for (const [n, seed] of [
    [15.4, 3],
    [30.6, 8],
  ]) {
    const at = spot(stage, 17, n, 270)
    stage.stand(at, (b, far) => garden(b, far, 6.6, 4.4, seed))
  }
  const club = spot(stage, 17, 35.8, 270)
  stage.stand(club, (b, far) => {
    garden(b, far, 5, 4, 5)
    for (const s of [-1, 1])
      b.box('#c98d52', s * 2.7, 1.4, 1.4, 0.18, 2.9, 0.18)
  })
  stage.letter(club, "CAROLYN'S GARDEN CLUB", 2.9, 1.56, 6.4, 0.95, TEAL)
  stage.letter(club, 'WEEDS BY APPOINTMENT', 2.02, 1.56, 5.8, 0.72, HAND)

  yield 'home'
  // The square with the great orange tree.
  const tree = spot(stage, ...TREE_AT)
  stage.stand(tree, greatTree)
  stage.land.cast(tree.x, tree.z, 9, 8, 0.45)
  stage.lamp(tree, '#ffb03c', 16, 1.7, 7)
  for (const [e, n, face] of [
    [-13.6, -33, 90],
    [-13.6, -46, 90],
  ])
    stage.close(spot(stage, e, n, face), (b) => bench(b, '#3f8f6a'), 1.3)
  const stand = spot(stage, 17.5, -45, 270)
  stage.stand(stand, fruitStand)
  stage.letter(stand, "BILL'S JUICE", 4.5, 1.9, 6.6, 1.3, look('#e06a1a'))
  stage.letter(stand, 'SQUEEZED WITH LOVE', 3.55, 2.0, 5.6, 0.75, SUN)
  stage.lamp(stand, '#ffb868', 11, 1.2, 3)
  for (const [e, n, s] of [
    [13.7, -39, 1.4],
    [14.6, -51.5, 1.7],
    [-14, 26.6, 1.3],
  ])
    stage.stand(spot(stage, e, n, 270), pyramid, s)

  yield 'square'
  // The band plays inside the corner.
  const music = spot(stage, 24.5, 90, 270)
  stage.stand(music, bandstand, 1.15)
  stage.lamp(music, '#ffb868', 15, 1.6, 5)

  stage.stand(spot(stage, -13.4, 14.6, 90), clock, 1.1)
  stage.stand(spot(stage, 13.4, 40.4, 270), clock, 1.1)
  // Tables in front of the café.
  for (const n of [17.6, 23.4])
    stage.stand(spot(stage, -13.3, n, 90), (b, far) =>
      umbrella(b, far, n > 20 ? ORANGE : WHITE, RED),
    )

  // Old cars at the kerb.
  const parked = [
    [26, -13.4, '#2aa7a8', 'fifties'],
    [44, -13.4, '#e5533d', 'pickup'],
    [92, -13.4, '#ffd257', 'beetle'],
    [1276, -13.4, '#f08aa8', 'fifties'],
    [1262, 13.4, '#4f8fc0', 'van'],
    [1274, 13.4, '#fff3dc', 'beetle'],
    [46, 13.4, '#3f8f6a', 'pickup'],
  ] as const
  for (const [s, lat, color, kind] of parked) {
    const at = stage.site(s, lat)
    stage.stand(
      { ...at, y: at.p.y + 0.1 },
      (b, far) => car(b, far, color, kind),
      1.1,
      lat < 0 ? -Math.PI / 2 : Math.PI / 2,
    )
  }

  yield 'cars'
  // Lamps down both sides, and flags from eave to eave.
  for (let s = 1216, i = 0; s < 1288 + 112; s += 19, i++) {
    const lat = i % 2 ? 12.2 : -12.2
    if (s - 1288 > 50 && s - 1288 < 76) continue
    const at = stage.site(s, lat)
    stage.stand(at, (b, far) => streetLamp(b, far, '#2f5a4a', 5.6, 1.6), 1.1)
    stage.lamp(stage.onRoad(s, lat * 0.8), '#ffb45e', 14, 1.9, 5)
  }
  // None of them may hide the name of the town.
  for (const s of [1238, 1256, 1274, 84, 98]) {
    const l = stage.site(s, -16.4)
    const r = stage.site(s, 16.4)
    const [near] = stage.plot.at(s)
    const y = l.p.y
    bunting(near, [l.x, y + 8.2, l.z], [r.x, y + 8.2, r.z], {
      n: 22,
      size: 0.8,
      sag: 1.5,
      colors: [ORANGE, WHITE, '#3f8f6a', '#ffd257'],
    })
  }
  stage.over(6, 'CITRUS CROSSING GP', 'check', 7.4, 15, 2.2, '#d8632a')
  // Right of way for ducks.
  for (let lat = -8.4; lat < 9; lat += 2.4)
    strip(
      stage,
      1234,
      1240,
      () => lat,
      1.2,
      () => WHITE,
      0.05,
      KIND.plain,
    )
  stage.notice(1222, -13.4, 'DUCK XING', 5.4, 1.6, 'warn', 3.4)
  // Names of the streets, as they are in the real town.
  for (const [s, lat, text] of [
    [62, 12.6, 'SWEET BRIER AVE'],
    [104, -12.8, 'N ELMWOOD AVE'],
    [1212, 12.8, 'CITRUS LANE'],
    [1050, -13.6, 'AVENUE 232'],
    [318, -12.6, 'SEQUOIA AVE'],
  ] as const)
    stage.notice(s, lat, text, 5, 1.1, STREET, 4)

  yield 'lamps'
  // Everyone came.
  for (const [s, lat, many] of [
    [1282, -14.6, 6],
    [4, 14.6, 7],
    [14, -14.6, 5],
    [52, 14.4, 5],
    [84, -14.6, 6],
    [76, 14.6, 5],
    [1232, 14.4, 6],
    [1226, -14.4, 6],
  ])
    crowd(stage, s, lat, many)
}

/** An old stake-bed truck that has just lost its load. */
function truck(b: Bag, far: boolean) {
  const red = '#d8382e'
  b.kind = KIND.gloss
  b.box(red, 0, 1.5, 3.4, 2.3, 1.1, 2)
  b.box(red, 0, 2.2, 1.7, 2.5, 2.2, 1.8)
  b.box('#b32a22', 0, 3.36, 1.7, 2.3, 0.2, 1.6)
  for (const s of [-1, 1]) {
    b.box(red, s * 1.35, 1.15, 3.4, 0.8, 0.5, 1.7)
    b.kind = KIND.glass
    b.box('#ffd98a', s * 1.26, 2.7, 1.7, 0.06, 0.8, 1.1)
    b.kind = KIND.gloss
  }
  b.kind = KIND.glass
  b.box('#ffd98a', 0, 2.7, 2.62, 2.1, 0.8, 0.06)
  b.kind = KIND.wood
  b.box('#8a5a36', 0, 1.35, -1.9, 2.7, 0.3, 5.4)
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++)
      b.box('#c98d52', s * 1.34, 1.8 + i * 0.55, -1.9, 0.12, 0.34, 5.4)
  for (let i = 0; i < 3; i++)
    b.box('#c98d52', 0, 1.8 + i * 0.55, 0.76, 2.7, 0.34, 0.12)
  // The tailgate has given way.
  b.box('#c98d52', 0, 0.95, -5.1, 2.6, 0.14, 1.2, { x: -0.6 })
  b.kind = KIND.plain
  for (const [x, z] of [
    [-1.2, 3.2],
    [1.2, 3.2],
    [-1.2, -3],
    [1.2, -3],
  ]) {
    b.tube(
      '#2d3340',
      x - 0.22,
      0.6,
      z,
      0.62,
      x + 0.22,
      0.6,
      z,
      0.62,
      far ? 7 : 12,
    )
    b.tube(CREAM, x - 0.24, 0.6, z, 0.3, x + 0.24, 0.6, z, 0.3, 8)
  }
  const n = far ? 6 : 20
  for (let i = 0; i < n; i++)
    ball(
      b,
      i % 3 ? ORANGE : PEEL,
      (hash(i * 3) - 0.5) * 1.9,
      1.9 + hash(i * 5) * 0.9,
      0.2 - (i / n) * 4.6,
      0.48,
      undefined,
      far ? 5 : 8,
      far ? 3 : 5,
    )
  if (far) return
  b.box('#e8eef0', 0, 1.35, 4.42, 1.7, 0.7, 0.08)
  for (const s of [-1, 1]) {
    b.glow = 0.9
    ball(b, '#fff0b0', s * 0.95, 1.5, 4.45, 0.24, undefined, 8, 5)
    b.glow = 0
  }
  b.box('#c3ced4', 0, 0.85, 4.6, 2.7, 0.22, 0.2)
}

function hill(stage: Stage) {
  const at = stage.site(492, -14.4)
  stage.stand(at, truck, 1.35, Math.PI)
  stage.notice(486, -14.8, 'OOPS!', 5, 1.7, SUN, 5)
  // Its driver would rather not look.
  stage.stand(stage.site(484, -12.8), (b, far) =>
    folk(b, far, { seed: 12, pose: 'hips', hat: RED, size: 1.2 }),
  )
  for (let i = 0; i < 16; i++) {
    const q = stage.site(497 - hash(i * 7) * 24, -11.6 - hash(i * 3) * 5)
    const r = 0.5 + hash(i) * 0.7
    stage.stand({ ...q, y: q.y + r * 0.8 }, (b, far) =>
      ball(
        b,
        i % 3 ? ORANGE : PEEL,
        0,
        0,
        0,
        r,
        undefined,
        far ? 5 : 9,
        far ? 3 : 6,
      ),
    )
  }
  stage.notice(300, 14.2, 'FALLING FRUIT', 6.4, 1.6, 'warn', 3.4)
  stage.notice(404, -12.6, 'COW HAS RIGHT OF WAY', 7.2, 1.5, 'warn', 3.4)
  stage.notice(284, -13.4, 'ORANGE HILL', 6.6, 1.7, HAND, 3.6)
  // The short way round goes through a farmyard.
  for (const [s, lat, n] of [
    [330, 18, 1],
    [337, 18.6, 2],
    [372, 18.4, 3],
    [446, -12.8, 4],
    [436, 13.4, 2],
  ])
    stage.stand(stage.site(s, lat), (b, far) => {
      for (let i = 0; i < n; i++)
        hayBale(b, far, (i % 2) * 2 - 0.5, i > 1 ? 1.3 : 0, 0)
    })
  const cart = stage.site(352, 18)
  stage.stand(cart, (b, far) => {
    b.kind = KIND.wood
    b.box('#c98d52', 0, 1.1, 0, 3.8, 0.2, 2.2)
    for (const s of [-1, 1]) b.box('#d9a865', 0, 1.5, s * 1.1, 3.8, 0.6, 0.12)
    b.kind = KIND.plain
    for (let i = 0; i < (far ? 4 : 12); i++)
      ball(
        b,
        i % 3 ? '#ffc531' : '#e8a02e',
        -1.4 + (i % 4) * 0.9,
        1.5 + (i > 7 ? 0.5 : 0),
        -0.5 + (Math.floor(i / 4) % 2) * 0.9,
        0.5,
        0.42,
        8,
        5,
      )
  })
  stage.stand(stage.site(356, 16.6), (b) => wagonWheel(b), 1.4, 0.3)
  stage.notice(362, 17.4, 'PUMPKINS: ORANGES WITH AMBITION', 8.6, 1.4, HAND, 3)
  // A scarecrow in a racing helmet.
  stage.stand(
    stage.site(452, 14),
    (b, far) => {
      b.kind = KIND.wood
      b.box('#8a5a36', 0, 1.4, 0, 0.16, 3.4, 0.16)
      b.box('#8a5a36', 0, 2.1, 0, 2.8, 0.14, 0.14)
      b.kind = KIND.plain
      b.box('#3f76b8', 0, 1.8, 0, 1, 1.2, 0.5)
      for (const s of [-1, 1]) {
        b.box('#3f76b8', s * 0.95, 2.1, 0, 1, 0.4, 0.4)
        b.box('#ffd97a', s * 1.55, 2.1, 0, 0.3, 0.26, 0.26)
      }
      ball(b, '#ffe0a0', 0, 2.8, 0, 0.44, undefined, far ? 6 : 10, 6)
      ball(b, RED, 0, 2.95, -0.06, 0.5, 0.42, far ? 6 : 10, 5)
      if (!far) {
        b.box(WHITE, 0, 3.3, 0, 0.16, 0.12, 0.7)
        for (const s of [-1, 1])
          b.box(INK, s * 0.16, 2.82, 0.42, 0.1, 0.12, 0.06)
        b.box(INK, 0, 2.6, 0.4, 0.3, 0.05, 0.06)
      }
    },
    1.3,
  )
  crowd(stage, 344, -13.4, 8)
  crowd(stage, 466, -13, 7)
}

/** A round balloon that is an orange, with a face for the brave. */
function fruitBalloon(b: Bag, far: boolean, n: number) {
  b.phase = n * 0.37
  b.sway = 0.5
  const color = [ORANGE, '#ffd23f', '#8fbf3a'][n % 3]
  const dark = [PEEL, '#f2b52a', '#7aa82e'][n % 3]
  // Lanterns by night.
  b.glow = 0.16
  ball(
    b,
    (_, k) => (k % 4 ? color : dark),
    0,
    5.6,
    0,
    4.7,
    5.5,
    far ? 10 : 16,
    far ? 7 : 10,
  )
  b.glow = 0
  b.tube('#6b7f35', 0, 10.2, 0, 0.5, 0, 11.2, 0, 0.3, 6)
  b.box(LEAF, 1.3, 11, 0, 2.4, 0.2, 1.1, { z: 0.4 })
  for (const s of [-1, 1]) {
    ball(b, WHITE, s * 1.6, 6.6, 4.3, 0.95, 1.1, far ? 6 : 10, far ? 4 : 6)
    ball(b, INK, s * 1.5, 6.5, 5.05, 0.5, 0.6, far ? 5 : 8, 4)
  }
  if (!far)
    for (let i = 0; i < 9; i++) {
      const u = i / 8 - 0.5
      b.box(
        '#7a1f16',
        u * 3.4,
        4.4 - (0.25 - u * u) * 3,
        4.75 - Math.abs(u) * 0.9,
        0.5,
        0.3,
        0.3,
      )
    }
  b.box('#a9713f', 0, -2.2, 0, 2, 1.5, 2)
  for (const x of [-0.8, 0.8])
    for (const z of [-0.8, 0.8]) b.box('#6e4630', x, -0.6, z, 0.07, 2.4, 0.07)
  if (!far)
    for (const s of [-1, 1]) {
      ball(b, '#f0cba6', s * 0.4, -1.05, 0.3, 0.32, undefined, 7, 5)
      ball(
        b,
        s > 0 ? '#6b4226' : '#d9a441',
        s * 0.4,
        -0.92,
        0.22,
        0.33,
        undefined,
        7,
        4,
      )
    }
  b.sway = 0
  b.phase = 0
}

/** What there is to see and do in the air. */
function flight(stage: Stage) {
  // Balloons to both sides of the leap, at the height of the flyers.
  for (const [s, lat, up, n] of [
    [588, -31, 9, 0],
    [612, 30, 4, 1],
    [560, 34, 14, 2],
    [642, -30, 9, 3],
    [668, 34, 12, 0],
    [700, -34, 13, 2],
  ]) {
    const at = stage.onRoad(s, lat)
    const y = at.p.y + up
    stage.stand({ ...at, y }, (b, far) =>
      n === 3 ? balloon(b, far, 1) : fruitBalloon(b, far, n),
    )
  }
  // A hill of flowers that says what this town is about.
  const at = spot(stage, 70, 90, 90)
  stage.stand({ ...at, y: at.y + 0.2 }, heart)
  stage.lamp(at, '#ff8a9a', 15, 1.6, 9)
  // Children fly kites between the rows.
  for (const [i, [s, lat, up]] of (
    [
      [574, -17, 9],
      [606, 19, 10],
      [634, -21, 11],
      [650, 17, 9],
    ] as const
  ).entries()) {
    const q = stage.site(s, lat)
    const high = Math.max(q.y + 9, q.p.y + up)
    const [near] = stage.plot.at(s)
    stage.stand(q, (b, far) =>
      folk(b, far, { seed: 41 + i * 3, pose: 'cheer', size: 1.2 }),
    )
    const [dx, dz] = [6 + i, i % 2 ? 7 : -7]
    const at = (u: number) =>
      [
        q.x + dx * u,
        q.y + 2 + (high - q.y - 2) * u ** 1.4,
        q.z + dz * u,
      ] as const
    near.phase = hash(i)
    for (let k = 0; k < 6; k++) {
      near.sway = 0.1 * k
      near.tube(WHITE, ...at(k / 6), 0.035, ...at((k + 1) / 6), 0.035, 3, false)
    }
    near.sway = 0.6
    near.glow = 0.12
    const [kx, ky, kz] = at(1)
    const [c, d] = [
      [ORANGE, '#ffd257'],
      ['#e77fa6', WHITE],
      ['#2f86c9', '#ffd257'],
      ['#46a35b', ORANGE],
    ][i]
    // A diamond of four panels that faces the flyers, with a tail of bows.
    const face = stage.sample(s)
    near.place(kx, ky, kz, face.yaw, 1.5)
    const mid = near.vert(0, 0.3, 0.3, ink(c))
    const rim = [
      [0, 1.9],
      [1.25, 0.3],
      [0, -1.8],
      [-1.25, 0.3],
    ].map(([x, y], k) => near.vert(x, y, 0, ink(k % 2 ? c : d)))
    for (let k = 0; k < 4; k++) {
      near.tri(mid, rim[(k + 1) % 4], rim[k])
      near.tri(mid, rim[k], rim[(k + 1) % 4])
    }
    for (let k = 0; k < 5; k++)
      for (const side of [-1, 1])
        near.box(
          k % 2 ? c : d,
          side * 0.24 + Math.sin(k) * 0.4,
          -2.3 - k * 0.75,
          0,
          0.42,
          0.26,
          0.05,
          { z: side * 0.5 },
        )
    near.home()
    near.sway = 0
    near.phase = 0
    near.glow = 0
  }
  // Everybody holds up a score.
  for (const [i, text] of ['10', '10', '9.9'].entries()) {
    const q = stage.onRoad(672 + i * 3.4, -13.6)
    const base = { ...q, y: q.p.y + 2.2 }
    stage.stand(base, (b, far) => {
      b.kind = KIND.wood
      b.box('#c98d52', 0, -0.2, 0, 3.4, 0.3, 3)
      b.box('#8a5a36', 0, -3.4, 0, 0.4, 6.4, 0.4)
      b.kind = KIND.plain
      folk(b, far, { seed: 31 + i * 5, pose: 'cheer', size: 1.35, hop: 0.3 })
    })
    stage.letter(
      base,
      text,
      3.4,
      0.3,
      2.1,
      1.3,
      i === 2 ? SUN : look(RED, WHITE, WHITE),
    )
  }
}

/** A heart of roses on a slope, planted in rings. Its front leans to the sky. */
function heart(b: Bag, far: boolean) {
  const lean = 0.62
  const from = b.pos.length
  // The bed: a slope of clipped grass in a white frame.
  b.kind = KIND.leaf
  b.box('#4f9a3a', 0, 0, -0.9, 21, 17, 1.4)
  b.kind = KIND.plain
  for (const s of [-1, 1]) {
    b.box(WHITE, s * 10.6, 0, -0.5, 0.5, 17.4, 1.2)
    b.box(WHITE, 0, s * 8.6, -0.5, 21.6, 0.5, 1.2)
  }
  const at = (t: number, k: number): [number, number] => [
    (16 * Math.sin(t) ** 3 * k * 6) / 16,
    ((13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)) *
      k *
      6) /
      16 +
      2.1,
  ]
  // They keep their colour through the frost.
  b.glow = 0.12
  const rings = far ? 3 : 6
  for (let r = 1; r <= rings; r++) {
    const k = r / rings
    const many = Math.max(6, Math.round((far ? 20 : 38) * k))
    const tone = r === rings ? WHITE : r % 2 ? '#ff4f6e' : '#e5303f'
    for (let i = 0; i < many; i++) {
      const [x, y] = at((i / many) * Math.PI * 2, k)
      b.lump(
        tone,
        x,
        y,
        0,
        far ? 1.1 : 0.62,
        far ? 1.1 : 0.62,
        0.45,
        i + r * 9,
        0,
      )
    }
  }
  if (!far) {
    letters(b, 'BILL', -6.5, -7.2, 0.1, 2, WHITE)
    letters(b, 'CAROLYN', 4.35, -7.2, 0.1, 2, WHITE)
    b.box('#ff4f6e', -2.15, -6.2, 0.1, 1.2, 0.4, 0.1)
    b.box('#ff4f6e', -2.15, -6.2, 0.1, 0.4, 1.2, 0.1)
  }
  b.glow = 0
  b.rework(from, (v) => {
    const y = v.y * Math.cos(lean) + v.z * Math.sin(lean)
    const z = -v.y * Math.sin(lean) + v.z * Math.cos(lean)
    v.set(v.x, y + 9.4, z)
  })
  // Earth behind, so that it stands on a hill of its own.
  b.kind = KIND.leaf
  b.cone('#6f9f42', 0, -0.6, -7.5, 12, 15.4, far ? 6 : 9, 0.3, 0.8)
  b.kind = KIND.plain
}

function grove(stage: Stage) {
  for (const place of MACHINES) stage.stand(spot(stage, ...place), machine)
  tracks(stage, 926, 1042)
  for (const [s, lat, r] of [
    [944, 4, 0.9],
    [962, 7, 1.1],
    [986, -3, 1],
    [996, 2.4, 0.8],
    [1012, 6.2, 1.2],
    [1026, -8, 0.9],
    [1034, 1.5, 0.8],
  ])
    splat(stage, s, lat, r)
  stage.over(938, 'WIND MACHINE GROVE', 'wood', 7.2, 14, 1.9, '#7d5233')
  stage.notice(974, -13.8, 'HOLD ON TO YOUR HAT', 6.8, 1.4, SUN, 3.2)
  stage.notice(1000, 13.6, 'TREES AT WORK', 5.6, 1.3, HAND, 3)
  // Crates wait at the ends of the rows, with ladders and pickers.
  for (const [s, lat, n] of [
    [950, 14, 3],
    [990, 14.2, 2],
    [1022, 14, 3],
    [962, -14.2, 2],
    [1014, -14.4, 3],
  ])
    for (let i = 0; i < n; i++) {
      const at = stage.site(s + i * 2.1, lat)
      stage.stand(at, (b, far) => crate(b, far, 1.35, true, s + i))
    }
  for (const [s, lat] of [
    [956, 16.4],
    [1010, -16.2],
  ])
    stage.stand(stage.site(s, lat), (b, far) => {
      b.kind = KIND.wood
      for (const x of [-0.4, 0.4])
        b.box('#e2b676', x, 2, 0.3, 0.12, 4.4, 0.12, { x: 0.16 })
      if (!far)
        for (let i = 0; i < 7; i++)
          b.box('#e2b676', 0, 0.5 + i * 0.55, 0.52 - i * 0.09, 0.8, 0.08, 0.1)
      b.kind = KIND.plain
      const from = b.pos.length
      folk(b, far, {
        seed: s,
        pose: 'wave',
        hat: '#e9cf8a',
        brim: 0.45,
        size: 1.1,
      })
      b.rework(from, (v) => v.set(v.x, v.y + 2.1, v.z + 0.45))
    })
  crowd(stage, 1030, 13.8, 5)
}

function oliveBend(stage: Stage) {
  const at = spot(stage, ...OLIVE_AT)
  stage.stand({ ...at, y: at.y + 0.4 }, olive, 1.15)
  stage.letter(at, "WORLD'S LARGEST OLIVE", 5.3, 5.6, 9.6, 1.6, look('#6b7f2a'))
  stage.letter(at, '(WE CHECKED)', 3.7, 5.6, 5.4, 1.05, HAND)
  stage.lamp(at, '#c8ff7a', 16, 1.7, 8)
  stage.notice(1066, -14.4, 'OLIVE YOU MORE', 7, 1.7, look('#6b7f2a'), 3.6)
  stage.notice(
    1150,
    14,
    'TRAIN AHEAD: LEAP, DO NOT LOOK',
    8.4,
    1.5,
    'warn',
    3.4,
  )
  stage.stand(spot(stage, ...PUMP), pump)
  // Jars for the harvest, big enough to live in.
  for (const [s, lat, tone] of [
    [1084, -16, '#c9683f'],
    [1090, -17.4, '#d97a4a'],
    [1124, -16.4, '#c9683f'],
  ] as const)
    stage.stand(stage.site(s, lat), (b, far) =>
      lathe(
        b,
        (r) => (r === 3 ? CREAM : tone),
        0,
        -0.1,
        0,
        [
          [0.7, 0],
          [1.6, 1.2],
          [1.8, 2.2],
          [1.5, 3.1],
          [0.8, 3.7],
          [1.1, 4.1],
          [0.7, 4.1],
        ],
        far ? 7 : 14,
      ),
    )
  for (const [s, lat] of [
    [1074, -14.6],
    [1136, -14.4],
  ])
    for (let i = 0; i < 3; i++)
      stage.stand(stage.site(s + i * 1.7, lat - (i % 2) * 0.8), (b, far) =>
        barrel(b, far),
      )
  // Two machines shake the old olive trees until the harvest comes down.
  stage.notice(1096, 14.4, 'SHAKE WELL BEFORE SERVING', 8, 1.5, SUN, 3.4)
  for (const side of [-1, 1]) {
    const q = stage.site(1112, side * (reach(stage.sample(1112), side) + 6.4))
    stage.stand(q, (b, far) => {
      b.kind = KIND.gloss
      b.box('#ffc531', 0, 1.5, -1.6, 2.4, 1.6, 3.4)
      b.box('#d8502a', 0, 2.9, -2.2, 2, 1.5, 1.8)
      b.kind = KIND.glass
      b.box('#ffd98a', 0, 3, -1.26, 1.6, 1, 0.1)
      b.kind = KIND.plain
      for (const s of [-1, 1])
        for (const z of [-2.6, -0.6])
          b.tube(
            INK,
            s * 1.1,
            0.7,
            z,
            0.75,
            s * 1.5,
            0.7,
            z,
            0.75,
            far ? 7 : 12,
          )
      b.box('#5d6875', 0, 2.2, 1.4, 0.5, 0.5, 3)
      for (const s of [-1, 1])
        b.box('#5d6875', s * 0.9, 2.2, 3.1, 0.4, 0.6, 1.4, { y: s * 0.4 })
    })
  }
  crowd(stage, 1098, -14.6, 8)
  crowd(stage, 1118, 14, 5)
}

/** Yields between its parts, so that phones get their answers. */
export function* build(stage: Stage) {
  const { track } = stage
  yield* town(stage)
  yield 'town'
  packingHouse(stage)
  yield 'packing house'
  hill(stage)
  yield 'hill'
  giantCrate(stage)
  yield 'fruit crate'
  flume(stage)
  yield 'flume'
  flight(stage)
  yield 'flight'
  canal(stage)
  yield 'canal'
  for (const b of track.blocks) if (b.look === 'siphon') siphon(stage, b)
  gates(stage)
  yield 'siphon'
  grove(stage)
  yield 'grove'
  oliveBend(stage)
  yield 'olive bend'
  railroad(stage)
  yield 'railroad'
  works(stage)
  yield 'yard'
}

/** Yard of the packing house, the tower, the wheel and the canal banks. */
function works(stage: Stage) {
  const { track } = stage
  stage.stand(spot(stage, ...TOWER_AT), tower)
  stage.lamp(spot(stage, ...TOWER_AT), '#ffb03c', 22, 2, 16)
  stage.over(
    140,
    'KARTS IN, JUICE OUT',
    look('#2f7f5e'),
    7.6,
    14,
    1.9,
    '#3f8f6a',
  )
  // The legs of the big wheel.
  const w = spot(stage, WHEEL.e, WHEEL.n, WHEEL.face)
  stage.stand(w, (b, far) => {
    const hub = WHEEL.r + 3.4
    for (const z of [-1.9, 1.9])
      for (const s of [-1, 1])
        b.tube(
          '#fff1cf',
          s * 6,
          -0.5,
          z * 1.5,
          0.42,
          0,
          hub,
          z,
          0.3,
          far ? 5 : 8,
          false,
        )
    b.kind = KIND.wood
    b.box('#c98d52', 0, 0.5, 0, 9, 1, 5.6)
    b.kind = KIND.plain
    for (let i = 0; i < (far ? 0 : 6); i++)
      b.box(i % 2 ? RED : WHITE, -3.75 + i * 1.5, 0.5, 2.84, 1.5, 1, 0.1)
  })
  stage.lamp(w, '#ff9a3c', 20, 2, 12)
  // Trucks, crates and barrels in the packing yard.
  const s0 = HALL.s0
  for (const [s, lat, kind] of [
    [s0 - 12, 20, 'pickup'],
    [s0 + 104, -17, 'van'],
  ] as const) {
    const at = stage.site(s, lat)
    stage.stand(
      at,
      (b, far) => car(b, far, kind === 'van' ? '#3f8f6a' : RED, kind),
      1.25,
      0.6,
    )
  }
  for (const [s, lat, n] of [
    [156, 15, 4],
    [150, -14.6, 3],
    [278, 15.6, 4],
    [282, -14.6, 3],
  ])
    for (let i = 0; i < n; i++) {
      const at = stage.site(
        s + (i % 2) * 2.3,
        lat + Math.sign(lat) * Math.floor(i / 2) * 2.2,
      )
      stage.stand(at, (b, far) => {
        crate(b, far, 1.5, i % 2 === 0, s + i)
        if (i % 2 === 0) return
        const from = b.pos.length
        crate(b, far, 1.5, true, s + i + 9)
        b.rework(from, (v) => v.set(v.x + 0.1, v.y + 1.4, v.z))
      })
    }
  crowd(stage, 130, -14, 9)
  crowd(stage, 146, 14.4, 5)

  // The canal's keeper has views about swimming.
  stage.notice(792, -18, 'NO DIVING (EXCEPT KARTS)', 8, 1.6, 'warn', 5.4)
  stage.notice(822, 18.4, 'FRIANT-KERN CANAL', 8, 1.7, STREET, 5.6)
  for (const [s, lat] of [
    [800, 19.4],
    [830, -19.4],
    [878, -19.4],
    [900, 19.6],
  ])
    crowd(stage, s, lat, 5)
  // Anglers on folding chairs.
  for (const [s, lat, seed] of [
    [816, 16.6, 3],
    [848, -16.6, 8],
    [890, -16.8, 13],
  ]) {
    const p = stage.sample(s)
    const at = stage.site(s, Math.sign(lat) * (reach(p, Math.sign(lat)) + 2.6))
    stage.stand({ ...at, y: 1.2 }, (b, far) => {
      b.box('#3f76b8', 0, 0.5, -0.1, 0.8, 0.1, 0.7)
      const from = b.pos.length
      folk(b, far, {
        seed,
        sit: true,
        hat: '#e9cf8a',
        brim: 0.45,
        pose: 'hold',
        size: 1.15,
      })
      b.rework(from, (v) => v.set(v.x, v.y + 0.45, v.z))
      if (!far)
        pipe(
          b,
          '#8a5a36',
          [
            [0.1, 1.4, 0.4],
            [0.2, 2.6, 2],
            [0.2, 3, 3.6],
          ],
          0.03,
          3,
        )
    })
  }
  // Oleanders and lamps along the banks.
  for (let s = 788; s < 924; s += 22)
    for (const side of [-1, 1]) {
      if ((s / 22) % 2 < 1 === side > 0) continue
      const p = track.samples[Math.round(s / 2)]
      const at = stage.site(s, side * (reach(p, side) + 3))
      stage.stand(
        { ...at, y: 1 },
        (b, far) => streetLamp(b, far, '#2f6a8f', 5.6, 1.6),
        1.1,
      )
      stage.lamp(
        stage.site(s, side * (reach(p, side) + 1), 1),
        '#8fe0ff',
        13,
        1,
        5,
      )
    }
  // Letter boxes at the end of the lane.
  const post = stage.site(1204, 13.4)
  stage.stand(
    post,
    (b, far) => {
      b.kind = KIND.wood
      b.box('#8a5a36', 0, 0.9, 0, 3.4, 0.16, 0.5)
      for (const x of [-1.2, 1.2]) b.box('#8a5a36', x, 0.4, 0, 0.16, 1.2, 0.16)
      b.kind = KIND.plain
      ;['#2f86c9', '#f08aa8', '#ffc531'].forEach((c, i) => {
        b.box(c, -1.1 + i * 1.1, 1.35, 0, 0.7, 0.7, 1.1)
        if (!far) {
          b.box(RED, -0.7 + i * 1.1, 1.7, 0, 0.06, 0.6, 0.12)
          b.box(RED, -0.7 + i * 1.1, 1.95, 0.14, 0.06, 0.2, 0.3)
        }
      })
    },
    1.4,
  )
}

export type { Site }
void hoop
