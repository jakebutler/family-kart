// Sweet Brier Avenue: one long block of a small town on a warm morning, from
// the fountain to the packing house.
import { hash, KIND } from '../../mesh'
import { PLANTS } from '../../foliage'
import { ball, lathe, pipe } from '../../shapes'
import type { SignLook } from '../../signs'
import type { Site, Stage } from '../../stage'
import { bench, bunting, car, streetLamp, umbrella } from '../../town'
import { crowd, folk } from './folk'
import { fruit, heap } from './fruit'
import {
  bandstand,
  clock,
  fruitStand,
  garden,
  greatTree,
  home,
  pyramid,
  shop,
  type Shop,
  slice,
  theatre,
  tower,
  TOWER,
} from './models'
import { CREAM, GREEN, ORANGE, PEEL, PLAZA, RED, WHITE, YOLK } from './place'
import { disc, paint } from './play'
import { across, roadSite, sweep } from './sweep'
import { advert, duck, mural, truck } from './works'

const look = (back: string, ink = '#fffaf0', edge = '#ffd98a'): SignLook => ({
  back,
  edge,
  ink,
})
const TEAL = look('#1f6f73')
const BARN = look('#a8382a')
const STREET = { ...look('#17663f', '#ffffff', '#ffffff'), slim: true }
const SUN = { ...look('#ffc531', '#7a2f1a', '#d8502a'), slim: true }

/** The tower stands where the last lap begins to roll. */
export const TOWER_AT = { s: 1286, lat: -24 }
export const HOUSE_AT = { s: 60, lat: 23 }

/** A place beside the avenue at its own height, facing the road. */
export function lot(stage: Stage, s: number, lat: number): Site {
  const at = stage.site(s, lat)
  return { ...at, y: Math.max(at.y, at.p.y - 0.1) + 0.12 }
}

function store(
  stage: Stage,
  s: number,
  side: number,
  name: string,
  style: SignLook,
  o: Shop,
) {
  const here = lot(stage, s, side * 17.4)
  const h = o.h ?? 8.4
  const w = o.w ?? 11
  stage.stand(here, (b, far) => shop(b, far, { ...o, w, h }))
  stage.letter(here, name, 4.72, 0.3, w * 0.84, 1.2, { ...style, slim: true })
  // Light falls out of the windows on a cold night.
  const out = 2.6
  stage.lamps.add(
    here.x - Math.sin(here.yaw) * out,
    here.y + 2.4,
    here.z + Math.cos(here.yaw) * out,
    '#ffae52',
    9,
    1.7,
  )
  return here
}

function* shops(stage: Stage) {
  const { brick, stucco, wood } = KIND
  // Left of the race, from the plaza to the flume.
  store(stage, 1343, -1, 'PEEL GOOD BARBER', look('#2f6a8f'), {
    w: 10,
    wall: '#f0d7a6',
    kind: stucco,
    awn: '#2f86c9',
    top: 'curve',
    seed: 3,
  })
  const show = lot(stage, 1357, -18)
  stage.stand(show, theatre)
  stage.letter(show, 'NOW: MIRACLE ON CITRUS ST', 4.3, 3.74, 9.8, 1.25, {
    back: '#fff6da',
    edge: '#e5382f',
    ink: '#8a1f1a',
    lit: true,
    slim: true,
  })
  stage.lamp(show, '#ffb03c', 13, 1.7, 6)
  store(stage, 6, -1, 'WELL READ BOOKS', look('#6a3f7a'), {
    w: 10.4,
    wall: '#7fa7a0',
    kind: wood,
    awn: '#7a4a8f',
    door: '#6a3f7a',
    seed: 5,
  })
  yield 'shop'
  store(stage, 17.4, -1, 'THE DAILY SQUEEZE', look('#e06a1a'), {
    w: 11,
    wall: '#c9654a',
    awn: ORANGE,
    top: 'step',
    seed: 7,
  })
  yield 'west'
  store(stage, 54, -1, 'NUTS & BOLTS & OLIVES', BARN, {
    w: 11,
    wall: '#a8503f',
    awn: '#8a9f3a',
    seed: 13,
  })
  yield 'shop'
  store(stage, 66.6, -1, 'FIRST BANK OF VITAMIN C', look('#2f6a4a'), {
    w: 13,
    h: 9.6,
    wall: '#d8cbb0',
    kind: stucco,
    awn: '#3f8f6a',
    top: 'curve',
    seed: 31,
  })
  yield 'shop'
  store(stage, 80, -1, 'SUDS & SEEDS LAUNDRY', TEAL, {
    w: 11.4,
    wall: '#c9654a',
    kind: brick,
    awn: '#2aa7a8',
    seed: 37,
  })
  yield 'shop'
  store(stage, 92.4, -1, 'JOJO FELINE FINE DINING', look('#4a3a30'), {
    w: 11.4,
    wall: '#e8c9a0',
    kind: stucco,
    awn: '#8a6a4a',
    top: 'curve',
    seed: 41,
  })
  yield 'bank'
  // Right of it.
  store(stage, 1341, 1, 'SOUTHPAW BOWLING', TEAL, {
    w: 11.6,
    wall: '#d9a05a',
    kind: stucco,
    awn: '#2aa7a8',
    top: 'curve',
    seed: 17,
  })
  yield 'shop'
  store(stage, 1353.4, 1, 'PIE, THEN MORE PIE', look('#c23a5a'), {
    w: 10.6,
    wall: '#f2e3c4',
    kind: wood,
    awn: '#f08aa8',
    seed: 19,
  })
  yield 'shop'
  store(stage, 1365, 1, 'ELMWOOD HARDWARE', look('#2f5a8f'), {
    w: 10.8,
    wall: '#b9583f',
    awn: '#ffc531',
    seed: 23,
  })
  yield 'shop'
  store(stage, 11, 1, 'ORANGE YOU GLAD GIFTS', look('#e06a1a'), {
    w: 11,
    wall: '#8fb8c9',
    kind: wood,
    awn: ORANGE,
    seed: 29,
  })
  yield 'shop'
  store(stage, 96, 1, 'SWEET BRIER SCHOOL OF JAM', look('#8f3f7a'), {
    w: 13,
    wall: '#f0d7a6',
    kind: brick,
    awn: '#d86aa8',
    top: 'step',
    seed: 43,
  })
  yield 'east'
}

/** What the school painted on the road for the festival. */
function chalk(stage: Stage) {
  const { road } = KIND
  disc(
    stage,
    70,
    0,
    [0.05, 0.9, 1.6, 3, 4.6, 6, 6.6, 7.4],
    60,
    (i, k) =>
      i === 6
        ? '#f58a24'
        : i === 0 || i === 5 || k % 6 === 0
          ? '#fff3d6'
          : Math.floor(k / 6) % 2
            ? '#ffb24a'
            : '#ffc266',
    road,
  )
  for (const [side, on, turn, c] of [
    [2.4, 8.6, 0.5, '#7cc24a'],
    [-1.6, 8.9, -0.6, '#5fae3e'],
  ] as const) {
    const leaf = Array.from({ length: 16 }, (_, i) => {
      const a = (-i / 16) * Math.PI * 2
      const [x, z] = [
        Math.cos(a) * 2.4,
        Math.sin(a) * 0.95 * Math.abs(Math.sin(a / 2 + 0.8)),
      ]
      return [
        x * Math.cos(turn) - z * Math.sin(turn),
        x * Math.sin(turn) + z * Math.cos(turn),
      ] as const
    })
    paint(stage, 70 + on, side, leaf, c, 0.05, 0, road)
  }
  // Paw prints lead away from it: somebody walked through the wet paint.
  for (let i = 0; i < 12; i++) {
    const s = 79 + i * 1.5
    const lat = -4 - i * 0.36 + (i % 2 ? 0.5 : -0.5)
    paint(stage, s, lat, blot(0.3), '#ffb24a', 0.04, 0, road)
    for (const [x, z] of [
      [-0.34, 0.34],
      [0, 0.5],
      [0.34, 0.34],
    ])
      paint(stage, s + z, lat + x, blot(0.13), '#ffb24a', 0.04, 0, road)
  }
}
const blot = (r: number) =>
  Array.from({ length: 9 }, (_, i) => {
    const a = (-i / 9) * Math.PI * 2
    return [Math.cos(a) * r, Math.sin(a) * r] as const
  })

/** Bill and Carolyn's house, with the garden that everyone slows down for. */
function* house(stage: Stage) {
  const at = lot(stage, HOUSE_AT.s, HOUSE_AT.lat)
  stage.stand(at, home)
  stage.letter(at, 'MOM & DAD', 4.95, 3.95, 6.4, 1.15, {
    back: '#fff6e0',
    edge: '#d8632a',
    ink: '#2f6a4a',
  })
  stage.lamp(at, '#ffb868', 15, 1.6, 3)
  yield 'house'
  for (const [s, seed] of [
    [50, 3],
    [71, 8],
  ])
    stage.stand(lot(stage, s, 17), (b, far) => garden(b, far, 7, 4.6, seed))
  const mail = lot(stage, 66.4, 13.6)
  stage.stand(mail, (b) => {
    b.box('#8a5a36', 0, 0.6, 0, 0.16, 1.4, 0.16)
    b.kind = KIND.gloss
    b.box(ORANGE, 0, 1.4, 0, 0.9, 0.5, 0.5)
    b.kind = KIND.plain
  })
  stage.letter(mail, 'BILL & CAROLYN', 2.4, 0.1, 3.6, 0.8, {
    back: '#fff6e0',
    edge: '#d8632a',
    ink: '#2f6a4a',
    slim: true,
  })
  yield 'gardens'
  const stand = lot(stage, 82, 17)
  stage.stand(stand, fruitStand, 1.1)
  stage.letter(stand, "BILL'S JUICE", 4.9, 2.1, 7, 1.4, look('#e06a1a'))
  stage.letter(stand, 'SQUEEZED WITH LOVE', 3.85, 2.2, 6, 0.8, SUN)
  stage.lamp(stand, '#ffb868', 11, 1.2, 3)
}

/** The plaza that everybody comes home to: a fountain cut from an orange. */
function* plaza(stage: Stage) {
  const s = (PLAZA.s0 + PLAZA.s1) / 2
  const long = PLAZA.s1 - PLAZA.s0
  const end = long / 2 - 3.3
  across(stage, s, (b, far) => {
    const n = far ? 12 : 32
    // A basin as long as the island, with a padded nose toward the race.
    b.kind = KIND.concrete
    b.box(CREAM, 0, 0.4, 0, 6.6, 1, long - 6)
    for (const z of [-1, 1])
      b.tube(CREAM, 0, -0.1, z * end, 3.3, 0, 0.9, z * end, 3.3, n)
    b.kind = KIND.gloss
    b.glow = 0.12
    b.box('#58c4cc', 0, 0.96, 0, 5.4, 0.08, long - 6.4)
    for (const z of [-1, 1])
      b.tube('#58c4cc', 0, 0.9, z * end, 2.7, 0, 1, z * end, 2.7, n)
    b.glow = 0
    // Three bowls, each one half an orange.
    for (const [z, y, r] of [
      [0, 3.2, 3],
      [-7, 2, 1.9],
      [7, 2, 1.9],
    ]) {
      b.kind = KIND.peel
      lathe(
        b,
        (_, k) => (k % 5 ? ORANGE : PEEL),
        0,
        y - r * 0.85,
        z,
        [
          [r * 0.2, -y + r * 0.9],
          [r * 0.24, 0],
          [r * 0.72, r * 0.22],
          [r, r * 0.8],
          [r * 1.02, r * 0.95],
          [r * 0.9, r * 0.95],
        ],
        n,
      )
      b.kind = KIND.gloss
      b.glow = 0.25
      lathe(
        b,
        '#9fe6ea',
        0,
        y,
        z,
        [
          [r * 0.92, 0],
          [0, 0.04],
        ],
        n,
      )
      // Water that falls all round.
      if (!far)
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2
          const at = (q: number, h: number) =>
            [Math.cos(a) * r * q, h, z + Math.sin(a) * r * q] as const
          pipe(
            b,
            i % 2 ? '#c9f4f6' : '#e8ffff',
            [at(0.98, y + 0.05), at(1.16, y - 0.3), at(1.24, 1)],
            0.09,
            5,
          )
        }
      b.glow = 0
    }
    b.kind = KIND.plain
  })
  yield 'bowls'
  across(stage, s, (b, far) => {
    const n = far ? 12 : 32
    slice(b, far, 0, 6.8, 0.14, 2.5)
    const from = b.pos.length
    slice(b, far, 0, 6.8, 0.14, 2.5)
    b.rework(from, (v) => v.set(-v.x, v.y, -v.z))
    b.kind = KIND.peel
    b.tube(PEEL, 0, 6.8, -0.12, 2.6, 0, 6.8, 0.12, 2.6, n)
    b.kind = KIND.rubber
    // A nose of candy stripes: which way, left or right?
    const m = far ? 5 : 11
    for (const z of [-1, 1])
      for (let i = 0; i < m; i++) {
        const a = ((i + 0.5) / m) * Math.PI
        b.box(
          i % 2 ? RED : WHITE,
          Math.cos(a) * 3.4,
          0.6,
          z * (end + Math.sin(a) * 3.4),
          far ? 2.2 : 1.05,
          1,
          0.4,
          { y: z * (a - Math.PI / 2) },
        )
      }
    b.kind = KIND.plain
  })
  stage.lamp(roadSite(stage, s), '#8fe8ff', 13, 1.5, 3)
  stage.stand(
    roadSite(stage, s + 3, 1.4, 1),
    (b, far) => duck(b, far, true),
    0.5,
  )
  // The square on both sides: the great tree, benches and the band's house.
  const tree = lot(stage, 1318, -24)
  stage.stand(tree, greatTree)
  stage.lamp(tree, '#ffb03c', 16, 1.7, 7)
  const music = lot(stage, 1319, 25)
  stage.stand(music, bandstand, 1.25)
  stage.lamp(music, '#ffb868', 15, 1.6, 5)
  for (const [q, lat] of [
    [1310, -17],
    [1327, -17],
    [1309, 17.4],
    [1328, 17.4],
  ])
    stage.close(lot(stage, q, lat), (b) => bench(b, GREEN), 1.3)
}

/** The town's water tower. Its orange lies on top until the last lap. */
function waterTower(stage: Stage) {
  const at = lot(stage, TOWER_AT.s, TOWER_AT.lat)
  stage.stand(at, tower)
  stage.lamp(at, '#ffb868', 22, 1.6, TOWER.high)
}

function* furniture(stage: Stage) {
  for (const s of [1337, 14, 88])
    stage.stand(lot(stage, s, 13.4 * (s === 88 ? -1 : 1)), clock, 1.1)
  for (const s of [14.6, 20.6])
    stage.stand(lot(stage, s, -13.3), (b, far) =>
      umbrella(b, far, s > 16 ? ORANGE : WHITE, RED),
    )
  for (const [s, lat, k] of [
    [74, 13.6, 1.5],
    [90, 13.8, 1.3],
    [1296, 14.8, 1.8],
    [26, -13.6, 1.3],
  ])
    stage.stand(lot(stage, s, lat), pyramid, k)
  // Old cars at the kerb.
  for (const [s, lat, color, kind] of [
    [60, -13.6, '#2aa7a8', 'fifties'],
    [98, -13.6, '#ffd257', 'beetle'],
    [1350, -13.6, '#f08aa8', 'fifties'],
    [106, 13.8, '#e5533d', 'pickup'],
    [1347, 13.6, '#4f8fc0', 'van'],
    [4, 13.6, '#fff3dc', 'beetle'],
    [1272, 14.6, '#3f8f6a', 'pickup'],
  ] as const) {
    stage.stand(
      lot(stage, s, lat),
      (b, far) => car(b, far, color, kind),
      1.15,
      lat < 0 ? -Math.PI / 2 : Math.PI / 2,
    )
    yield 'car'
  }
  // Orange trees in tubs of brick, all along the pavement.
  for (let s = 1276, i = 0; s < 1366 + 118; s += 11.5, i++) {
    const q = s % 1366
    if (q > 20 && q < 46) continue
    if (q > 1300 && q < 1338) continue
    const at = lot(stage, q, (i % 2 ? 1 : -1) * 12.7)
    stage.stand(at, (b, far) => {
      b.kind = KIND.brick
      b.tube('#c9654a', 0, -0.3, 0, 1.1, 0, 0.75, 0, 1.1, far ? 6 : 14)
      b.kind = KIND.plain
      b.stamp(i % 3 ? PLANTS.blossom : PLANTS.orange, {
        y: 0.5,
        size: [0.72, 0.86, 0.72],
        turn: i,
      })
    })
  }
  yield 'trees'
  // Lamps down both sides, and flags from eave to eave.
  for (let s = 1290, i = 0; s < 1366 + 124; s += 17, i++) {
    const q = s % 1366
    if (q > 20 && q < 46) continue
    const side = i % 2 ? -1 : 1
    const wide = q > 1298 && q < 1340 ? 15 : 12.2
    stage.stand(
      lot(stage, q, side * wide),
      (b, far) => streetLamp(b, far, '#2f5a4a', 5.6, 1.6),
      1.1,
    )
    stage.lamp(roadSite(stage, q, side * 9), '#ffb45e', 14, 1.9, 5)
  }
  // The last bend before the hall has lamps of its own.
  for (const [q, lat] of [
    [134, 11.6],
    [141, -11.4],
    [150, 11.8],
  ]) {
    stage.stand(
      lot(stage, q, lat),
      (b, far) => streetLamp(b, far, '#2f5a4a', 5.6, 1.6),
      1.1,
    )
    stage.lamp(roadSite(stage, q, lat * 0.62), '#ffb45e', 17, 2.4, 6)
  }
  for (const s of [1288, 1346, 1358, 52, 66, 80, 94, 108]) {
    const l = lot(stage, s, -16.4)
    const r = lot(stage, s, 16.4)
    const [near] = stage.plot.at(s)
    bunting(near, [l.x, l.y + 8.2, l.z], [r.x, r.y + 8.2, r.z], {
      n: 22,
      size: 0.85,
      sag: 1.5,
      colors: [ORANGE, WHITE, '#3f8f6a', '#ffd257'],
    })
  }
  yield 'flags'
}

/** Grid and finish lie below a label as big as a house. */
function arch(stage: Stage) {
  const s = 5
  across(stage, s, (b, far) => {
    b.kind = KIND.planks
    for (const e of [-1, 1]) {
      // Two towers of packed crates.
      for (let y = 0; y < 6; y++)
        b.box(
          ['#e2b676', '#d9a865', '#c99654'][(y + (e > 0 ? 1 : 0)) % 3],
          e * 12.4,
          0.75 + y * 1.5,
          0,
          3.2,
          1.4,
          2.6,
          { y: (hash(y + e) - 0.5) * 0.12 },
        )
      if (!far) heap(b, e * 12.4, 0, 1.3, 1, 0.9, 0.32, e + 9, 9)
    }
    b.kind = KIND.wood
    b.box('#8a5a36', 0, 10.1, -0.4, 26, 0.6, 0.6)
    b.box('#8a5a36', 0, 7.2, -0.4, 24, 0.4, 0.5)
    b.kind = KIND.plain
    if (far) return
    for (const e of [-1, 1]) {
      slice(b, far, e * 9.9, 8.7, 0.4, 1.9)
      const from = b.pos.length
      slice(b, far, e * 9.9, 8.7, 0.9, 1.9)
      b.rework(from, (v) => v.set(-v.x, v.y, -v.z))
    }
    b.glow = 1
    for (let i = 0; i < 30; i++) {
      const x = -11.4 + i * 0.786
      ball(b, i % 2 ? YOLK : '#ff5a2a', x, 7.25, 0.1, 0.17, undefined, 6, 4)
      ball(b, i % 2 ? '#ff5a2a' : YOLK, x, 10.15, 0.1, 0.17, undefined, 6, 4)
    }
    b.glow = 0
  })
  const at = roadSite(stage, s)
  const label: SignLook = {
    back: '#d8401f',
    edge: '#ffe9a8',
    ink: '#fff8e8',
    lit: true,
  }
  stage.letter(at, 'CITRUS CROSSING GP', 8.7, 0.35, 15.6, 2.4, label)
  stage.letter(
    { ...at, yaw: at.yaw + Math.PI },
    'LINDSAY, CALIFORNIA',
    8.7,
    0.9,
    15.6,
    2.4,
    { ...label, back: '#2f7f5e', slim: true },
  )
}

function* people(stage: Stage) {
  yield 'fountain'
  for (const [s, lat, many, rows] of [
    [1348, -14.8, 7, 1],
    [1362, 14.8, 8, 2],
    [10, -14.8, 6, 1],
    [6, 14.8, 7, 2],
    [58, -14.8, 6, 1],
    [58, 14.4, 7, 1],
    [90, -14.8, 7, 1],
    [104, 14.8, 7, 1],
    [118, -14.8, 7, 2],
    [1300, -16.4, 8, 1],
    [1332, 16.8, 8, 1],
    [1284, 14.6, 6, 1],
  ]) {
    crowd(stage, s, lat, many, 1.15, rows)
    yield 'crowd'
  }
}

/** What waits outside the packing house: a full truck, and a family lunch. */
function outskirts(stage: Stage) {
  const load = stage.site(124, 22)
  stage.stand(
    { ...load, yaw: load.yaw + 1.15 },
    (b, far) => {
      truck(b, far)
      if (far) return
      // One crate too many: the rest of it lies on the grass.
      for (let i = 0; i < 26; i++) {
        const a = hash(i * 3.3) * 6.3
        const r = 0.5 + hash(i * 7.1) * 2.6
        fruit(b, Math.cos(a) * r, 0.2, -8.8 + Math.sin(a) * r, 0.24, i)
      }
      folk(b, far, {
        x: 2.8,
        z: -7,
        turn: 0.7,
        seed: 8,
        pose: 'hips',
        hat: YOLK,
        brim: 1,
      })
    },
    1.25,
  )
  const lawn = stage.site(133, -19)
  stage.stand(
    lawn,
    (b, far) => {
      // A cloth with squares, a basket, and everybody waves.
      for (let i = 0; i < 6; i++)
        for (let k = 0; k < 6; k++)
          b.box(
            (i + k) % 2 ? RED : WHITE,
            -1.75 + i * 0.7,
            0.05,
            -1.75 + k * 0.7,
            0.7,
            0.06,
            0.7,
          )
      if (far) return
      b.kind = KIND.wood
      b.tube('#b07a42', 0.2, 0.08, -0.3, 0.42, 0.2, 0.55, -0.3, 0.5, 12, false)
      b.kind = KIND.plain
      heap(b, 0.2, -0.3, 0.4, 0.4, 0.3, 0.15, 5, 0.42)
      for (const [x, z, turn, size, pose, seed] of [
        [-1.5, -0.9, 0.4, 1, 'wave', 3],
        [1.7, -0.8, -0.4, 1, 'stand', 11],
        [-0.8, 1.1, 0.1, 0.68, 'cheer', 23],
        [1, 1.2, -0.1, 0.62, 'cheer', 37],
      ] as const)
        folk(b, far, { x, z, turn, size, pose, seed, sit: true, y: 0.05 })
      umbrella(b, far, ORANGE, WHITE, -2.6, -1.6)
    },
    1.2,
  )
}

export function* street(stage: Stage) {
  yield* shops(stage)
  chalk(stage)
  yield 'chalk'
  yield* house(stage)
  yield 'stand'
  yield* plaza(stage)
  yield 'plaza'
  waterTower(stage)
  yield 'tower'
  yield* furniture(stage)
  arch(stage)
  yield 'arch'
  yield* people(stage)
  yield 'crowds'
  outskirts(stage)
  yield 'outskirts'
  // Right of way for ducks.
  for (let lat = -8.4; lat < 9; lat += 2.4)
    sweep(
      stage,
      1341,
      1347,
      () => [
        [lat - 0.6, 0.05],
        [lat + 0.6, 0.05],
      ],
      () => WHITE,
    )
  stage.notice(1338, -14, 'DUCK XING', 5.4, 1.6, 'warn', 3.4)
  // Names of the streets, as they are in the real town.
  for (const [s, lat, text] of [
    [50, 12.8, 'SWEET BRIER AVE'],
    [110, -12.8, 'N ELMWOOD AVE'],
    [1296, 15.4, 'HONOLULU ST'],
    [1136, -13.6, 'AVENUE 232'],
  ] as const)
    stage.notice(s, lat, text, 6, 1, STREET, 4)
}

/** Two walls that were painted long ago. Large pictures need the first pick. */
export function walls(stage: Stage) {
  const wall = lot(stage, 48.2, -17.4)
  stage.signs.picture(
    'mural',
    4,
    mural,
    wall.x - 4,
    wall.y + 4.4,
    wall.z + 0.2,
    0,
    8.4,
    5.4,
  )
  const side = lot(stage, 1335, 17.4)
  stage.signs.picture(
    'advert',
    2,
    advert,
    side.x + 4,
    side.y + 4.6,
    side.z + 0.3,
    0,
    8.6,
    4.6,
  )
}
