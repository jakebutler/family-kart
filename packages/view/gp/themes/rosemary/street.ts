// Rosemary Row: the neighbours' houses, their front gardens and a street party
// that got out of hand.
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import { type GpBlock } from '../../../../gp/types'
import { beam, sampleAt } from '../../course'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, hang, lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import {
  bench,
  bunting,
  car,
  stall,
  streetLamp,
  stringLights,
  umbrella,
} from '../../town'
import { patch } from './draw'
import { glazing, hip } from './house'
import {
  CHALK,
  CREAM,
  GOLD,
  PARTY,
  RED,
  ROSEMARY_BUSH,
  ROYAL,
  TERRACOTTA,
} from './palette'
import { FAMILY, fanLooks, person } from './people'
import { crooked, MURALS } from './porches'
import { tag } from './tags'

const R = ROSEMARY

type Paint = {
  wall: string
  door: string
  garage?: string
  /** Which picture is on the garage door. */
  mural?: number
  /** Lights along the eaves, hung by a neighbour with a ladder. */
  lit?: number
}
/** The neighbours' colours: sage, terracotta, sky and sand. */
export const HOMES: Paint[] = [
  { wall: '#f4dcae', door: '#2f8f83' },
  { wall: '#b9cfa3', door: '#c4552f' },
  { wall: '#f2b48c', door: '#2f5fa8' },
  { wall: '#a9d0dc', door: '#e8a13a' },
  { wall: '#f6ead2', door: '#c4552f' },
  { wall: '#e79a78', door: '#2f8f83' },
  { wall: '#d9c6e0', door: '#5a3f86' },
]

/** A Californian villa, 20 m wide, with tiled roofs and a garage. */
export function villa(
  b: Bag,
  far: boolean,
  { wall, door, garage, mural, lit }: Paint,
) {
  b.kind = KIND.stucco
  b.box(wall, -3.4, 2.6, -1, 13, 10.4, 10)
  b.box(wall, 7, 1, 1, 9, 7.2, 10)
  b.box(wall, -3, 2.3, 4.6, 5.4, 9.8, 2.4)
  b.kind = KIND.plain
  hip(b, far, -3.4, -1, 13, 10, 7.8, 3.4)
  hip(b, far, 7, 1, 9, 10, 4.6, 2.6)
  hip(b, far, -3, 3.4, 5.4, 5, 7.1, 1.9)
  // The way in, under an arch.
  const arch = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 6) * Math.PI
    return [-3 + Math.cos(a) * 1.7, 2.6 + Math.sin(a) * 1.3] as const
  })
  plate(b, '#5a4038', [[-1.3, -0.4], ...arch, [-4.7, -0.4]], 5.7, 5.86)
  b.box(door, -3, 1.2, 5.9, 2, 3.2, 0.12)
  // Garage.
  b.box(CHALK, 7, 1.2, 6.02, 7, 4, 0.16)
  b.box(garage ?? '#efe4cd', 7, 1, 6.12, 6.3, 3.6, 0.16)
  if (mural !== undefined) {
    const from = b.pos.length
    MURALS[mural](b, 6.2)
    b.rework(from, (v) => v.set(v.x + 7, v.y + 1, v.z))
  } else if (!far)
    for (const y of [0.2, 1.1, 2]) b.box('#cbbd9f', 7, y, 6.22, 6.3, 0.07, 0.06)
  if (lit) {
    crooked(b, far, -11.2, 4.4, 7.7, 5.5, lit)
    crooked(b, far, 12.8, 1.2, 4.5, 7.5, lit + 2)
  }
  for (const [x, y] of [
    [-7.8, 5.4],
    [-7.8, 1.6],
    [0.8, 5.4],
  ])
    glazing(b, far, x, y, 4.1, 2.4, 2, 1, !far)
  b.kind = KIND.glass
  b.phase = hash(wall.length + door.charCodeAt(2))
  b.box('#ffd98a', -3, 5.4, 5.84, 1.7, 1.7, 0.14)
  b.phase = 0
  b.kind = KIND.plain
  if (far) return
  b.box(CHALK, -3, 5.4, 5.94, 0.12, 1.7, 0.06)
  // A lantern on either side of the door.
  b.glow = 1
  for (const x of [-5.2, -0.8]) b.box('#ffb84a', x, 2.4, 5.94, 0.3, 0.5, 0.2)
  b.glow = 0
}

/** Rosemary, as high as a kart, with violet flowers. */
export function bush(b: Bag, far: boolean, seed: number, size = 1) {
  b.kind = KIND.leaf
  b.phase = hash(seed)
  const n = far ? 1 : 3
  for (let i = 0; i < n; i++) {
    const a = seed + i * 2.1
    const out = i ? 0.7 * size : 0
    b.lump(
      ROSEMARY_BUSH[i % 3],
      Math.cos(a) * out,
      0.5 * size,
      Math.sin(a) * out,
      (i ? 0.7 : 1) * size,
      0.75 * size,
      (i ? 0.7 : 1) * size,
      seed + i,
      0,
      '#8fae7c',
    )
  }
  if (!far)
    for (let i = 0; i < 9; i++) {
      const a = seed + i * 2.4
      const r = size * (0.2 + hash(seed + i) * 0.9)
      b.sway = 0.03
      b.cone(
        i % 3 ? '#7d9f70' : '#8d86e0',
        Math.cos(a) * r,
        0.75 * size,
        Math.sin(a) * r,
        0.13 * size,
        0.9 * size,
        4,
        a,
        0.8,
      )
      b.sway = 0
    }
  b.phase = 0
  b.kind = KIND.plain
}

/** The hedge between the street and the gardens. Its sides are solid. */
export function hedge(stage: Stage, o: GpBlock) {
  const mid = (o.lat0 + o.lat1) / 2
  const wide = o.lat1 - o.lat0 - 0.2
  for (let s = o.s0; s < o.s1; s += 2) {
    const p = sampleAt(stage.track, s)
    const q = sampleAt(stage.track, s + 2)
    const [near, far] = stage.plot.at(s)
    const k = Math.round(s / 2)
    const nose = Math.min(s - o.s0, o.s1 - 2 - s) < 1
    const high = nose ? 1.2 : 1.7 + hash(k) * 0.3
    for (const b of [near, far]) {
      b.kind = KIND.leaf
      beam(b, p, q, mid, mid, -0.2, high, wide, ROSEMARY_BUSH[k % 3])
      if (k % 8 === 0) beam(b, p, q, mid, mid, 0, 0.35, wide + 0.3, CREAM)
      b.kind = KIND.plain
    }
    // Sprigs stand up out of the top.
    near.kind = KIND.leaf
    for (let i = 0; i < 5; i++) {
      const at = stage.onRoad(s, mid + (hash(k * 5 + i) - 0.5) * wide * 0.8)
      near.sway = 0.03
      near.cone(
        i % 3 ? '#86a876' : '#8d86e0',
        at.x + (hash(k + i * 3) - 0.5) * 1.6,
        at.y + high - 0.1,
        at.z + (hash(k * 3 + i) - 0.5) * 1.6,
        0.18,
        0.9,
        4,
        i,
        0.8,
      )
      near.sway = 0
    }
    near.kind = KIND.plain
  }
}

/** Balloons over the street, in the colours of the party. */
function balloonArch(b: Bag, far: boolean, half: number, high: number) {
  const n = far ? 13 : 30
  b.kind = KIND.gloss
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI
    const r = (far ? 1.4 : 0.86) * (0.85 + hash(i) * 0.4)
    b.sway = 0.03
    b.phase = 0.2
    ball(
      b,
      PARTY[i % 5],
      Math.cos(a) * half + (hash(i * 3) - 0.5) * 0.5,
      Math.max(0.7, Math.sin(a) * high),
      (hash(i * 7) - 0.5) * 0.8,
      r,
      r * 1.1,
      far ? 5 : 9,
      far ? 3 : 6,
    )
  }
  b.sway = b.phase = 0
  b.kind = KIND.plain
}

/** An inflatable castle. It breathes. */
function castle(b: Bag, far: boolean) {
  const n = far ? 6 : 12
  b.kind = KIND.gloss
  b.box(ROYAL, 0, 0.6, 0, 11, 1.6, 10)
  b.box('#3f74dc', 0, 1.5, 0, 9.4, 0.3, 8.6)
  b.box(RED, 0, 3.4, -4.4, 9, 4.4, 1.2)
  for (const s of [-1, 1]) b.box(GOLD, s * 4.8, 2.6, 0, 1.1, 2.8, 8)
  b.sway = 0.015
  for (const x of [-4.8, 4.8])
    for (const z of [-4.4, 4.4]) {
      const c = x * z > 0 ? GOLD : RED
      lathe(
        b,
        (j) => (j % 2 ? CREAM : c),
        x,
        0,
        z,
        [
          [1.35, 0],
          [1.45, 1.4],
          [1.4, 2.8],
          [1.45, 4.2],
          [1.35, 5.6],
        ],
        n,
      )
      lathe(
        b,
        c === GOLD ? RED : ROYAL,
        x,
        5.6,
        z,
        [
          [1.75, 0],
          [0.9, 1.6],
          [0, 2.9],
        ],
        n,
      )
      if (!far) b.box(GOLD, x + 0.5, 9.1, z, 1, 0.6, 0.06)
    }
  b.sway = 0
  // A slide down the front.
  for (let i = 0; i < 4; i++)
    b.box(
      i % 2 ? '#ffd24a' : '#ff8a3d',
      -2.1 + i * 1.4,
      0.95,
      6.2,
      1.36,
      0.36,
      3.6,
      { x: 0.36 },
    )
  b.kind = KIND.plain
  if (far) return
  for (const [x, i] of [
    [-2, 1],
    [1.6, 5],
  ]) {
    b.cheer = 0.9
    b.phase = hash(i)
    person(b, false, { ...fanLooks(i), arms: [2.6, 2.6] }, x, 1.6, 0.4 * i - 1)
    b.cheer = 0
  }
}

/** The stand. Its three managers are never wrong. */
function lemonade(stage: Stage) {
  const at = stage.site(151, -14.4)
  stage.stand(
    at,
    (b, far) => {
      stall(b, far, GOLD, '#fff8ec')
      // Lemons, a jug and cups.
      const n = far ? 5 : 10
      lathe(
        b,
        (j) => (j < 1 ? '#ffe04a' : '#d9f1f5'),
        -0.8,
        1,
        1,
        [
          [0.26, 0],
          [0.3, 0.42],
          [0.26, 0.6],
        ],
        n,
      )
      if (!far)
        for (let i = 0; i < 9; i++)
          ball(
            b,
            '#ffd92e',
            0.55 + (i % 3) * 0.24,
            1.1 + Math.floor(i / 6) * 0.17,
            0.85 + (i % 2) * 0.24,
            0.13,
            0.11,
            7,
            4,
          )
      // A lemon on the roof, so that nobody misses it.
      ball(b, '#ffd92e', 0, 3.75, 0, 0.92, 0.7, n + 2, far ? 4 : 7)
      ball(b, '#ffd92e', 0.88, 3.75, 0, 0.26, 0.2, 7, 4)
      if (!far) b.box('#4f9a3c', -0.4, 4.45, 0, 0.7, 0.08, 0.34, { z: 0.5 })
    },
    2.1,
  )
  stage.letter(at, 'LEMONADE 50¢', 3, 2.55, 5.6, 1.5, {
    back: '#ffd92e',
    edge: '#e5382f',
    ink: '#1d2b57',
  })
  tag(stage, at, 'ADVICE FREE', 1.1, 2.78, 4.2, 1.3)
  // Who is in charge?
  const crew = [
    ['emerson', -2.4, 1],
    ['eliza', 0.1, 0.92],
    ['everlyn', 2.5, 0.84],
  ] as const
  stage.stand(
    at,
    (b, far) => {
      for (const [who, x, tall] of crew) {
        const from = b.pos.length
        person(b, far, {
          ...FAMILY[who],
          arms: who === 'eliza' ? [2.7, 2.7] : [0.4, 2.7],
        })
        // They stand on boxes behind the counter.
        b.rework(from, (v) =>
          v.set(
            v.x * tall * 1.12 + x,
            v.y * tall * 1.12 + 0.75,
            v.z * tall - 0.3,
          ),
        )
      }
    },
    1.45,
  )
  // Each has a name tag, in case somebody has a complaint.
  crew.forEach(([who, x]) =>
    tag(stage, at, who.toUpperCase(), 7.1, 3.4, 2.9, 1.1, x * 1.5),
  )
  // Between the ramp and the stand, back from the kerb: the camera cuts this
  // corner.
  const sign = stage.site(142.9, -15.6)
  const turn = sign.p.yaw - 0.3
  stage.signs.add(
    'EMERSON, ELIZA & EVERLYN: MANAGEMENT',
    'board',
    sign.x,
    sign.p.y + 3.6,
    sign.z,
    turn,
    5.4,
    2.6,
  )
  stage.plot.both(sign.s, (b) => {
    b.place(sign.x, sign.y, sign.z, turn)
    for (const x of [-2.2, 2.2])
      b.box('#7d5233', x, 1.6, -0.12, 0.26, 5.2, 0.26)
    b.home()
  })
}

/** Chalk drawings and a hopscotch on the asphalt. */
function chalk(stage: Stage) {
  const tones = ['#ffd6e6', '#fff3b8', '#c8f0ff', '#d2f5c4']
  let s = 118
  ;[1, 2, 1, 1, 2, 1, 2, 1].forEach((n, i) => {
    for (let k = 0; k < n; k++) {
      const lat = -5.6 + (n > 1 ? (k - 0.5) * 1.5 : 0)
      patch(stage, s, s + 1.3, lat - 0.68, lat + 0.68, tones[i % 4], {
        far: false,
      })
      patch(stage, s + 0.16, s + 1.14, lat - 0.5, lat + 0.5, '#6b7282', {
        far: false,
        lift: 0.04,
      })
    }
    s += 1.45
  })
  // Zebra stripes where the ducks and the children cross.
  for (let i = 0; i < 9; i++)
    patch(stage, 144, 148, -8.6 + i * 2.1, -7.4 + i * 2.1, CHALK)
}

/** Lights and flags from the lamp posts to the hedge. */
function overhead(stage: Stage) {
  for (let s = 162, k = 0; s <= 234; s += 14, k++) {
    const p = stage.onRoad(s, -10.6)
    const q = stage.onRoad(s + (k % 2 ? 6 : -3), 9.6)
    const [near, far] = stage.plot.at(s)
    for (const b of [near, far]) {
      for (const o of [p, q]) {
        b.tube(
          CHALK,
          o.x,
          o.y - 1,
          o.z,
          0.16,
          o.x,
          o.y + 7.4,
          o.z,
          0.12,
          b === near ? 6 : 4,
        )
        ball(b, GOLD, o.x, o.y + 7.5, o.z, 0.26, undefined, 6, 4)
      }
      const a = [p.x, p.y + 7.3, p.z] as const
      const c = [q.x, q.y + 7.3, q.z] as const
      if (k % 2) {
        if (b === near)
          bunting(b, a, c, { sag: 0.9, n: 16, colors: PARTY, size: 0.9 })
      } else
        stringLights(b, a, c, {
          sag: 0.9,
          n: b === near ? 13 : 6,
          colors: ['#ffb84a', '#ff5a4a', '#5ad06a', '#4ab4ff'],
          size: b === near ? 0.24 : 0.36,
        })
    }
    {
      const mid = hang([p.x, p.y, p.z], [q.x, q.y, q.z], 0, 2)[1]
      stage.lamps.add(mid[0], mid[1] + 6, mid[2], '#ffb566', 19, 1.9)
    }
  }
}

/** Lamp posts round the corner, before the lights of the party begin. */
function lampPosts(stage: Stage) {
  for (const [s, lat] of [
    [96, 11.6],
    [114, -11.8],
    [150, 11.8],
    [240, -11.8],
  ]) {
    const at = stage.site(s, lat)
    stage.stand(at, (b, far) => streetLamp(b, far, '#2f4a45', 5.2, 1.3), 1.5)
    stage.lamp(stage.onRoad(s, lat * 0.7), '#ffd29a', 22, 2, 7)
  }
}

function* neighbours(stage: Stage): Generator<string, void> {
  lampPosts(stage)
  const rows: [
    s: number,
    lat: number,
    look: number,
    scale: number,
    mural: number,
    lit: number,
  ][] = [
    [106, -30, 0, 1.35, 2, 1],
    [129, -29, 1, 1.35, 0, 0],
    [176, -27, 2, 1.4, 1, 4],
    [226, -29, 4, 1.4, 3, 7],
    [156, 39, 5, 1.35, 1, 0],
    [184, 41, 3, 1.35, 0, 3],
    [212, 41, 6, 1.35, 2, 0],
    [240, 38, 0, 1.35, 3, 5],
  ]
  for (const [s, lat, k, scale, mural, lit] of rows) {
    const at = stage.site(s, lat)
    stage.land.cast(at.x, at.z, 13, 9)
    stage.stand(
      at,
      (b, far) => villa(b, far, { ...HOMES[k], mural, lit }),
      scale,
    )
    // The porch light, in front of the door.
    stage.lamp(
      {
        ...at,
        x: at.x - Math.sin(at.yaw) * 13,
        z: at.z + Math.cos(at.yaw) * 13,
      },
      '#ffb566',
      20,
      2,
      4,
    )
    yield 'villa'
  }
  const jump = stage.site(203, -20)
  stage.stand(jump, castle, 1.15, 0.25)
  stage.lamp(jump, '#ffd0a0', 15, 1.4, 7)
  // Cars that will not be going anywhere today.
  const cars: [
    number,
    number,
    string,
    'van' | 'sedan' | 'pickup' | 'beetle',
  ][] = [
    [104, -14.6, '#2f7fd0', 'van'],
    [164, -14.6, RED, 'beetle'],
    [187, -14, '#e8edf2', 'sedan'],
    [218, -14.6, '#2fa08c', 'pickup'],
  ]
  for (const [s, lat, c, look] of cars)
    stage.stand(
      stage.site(s, lat),
      (b, far) => {
        b.kind = KIND.gloss
        car(b, far, c, look)
      },
      1.5,
      Math.PI / 2 + 0.1,
    )
}

/** Letterboxes, bins, tables, flamingos and gnomes. */
function clutter(stage: Stage) {
  for (const [s, lat] of [
    [112, -11.4],
    [136, -11.6],
    [170, -11.6],
    [222, -11.6],
  ])
    stage.close(stage.site(s, lat), (b) => {
      b.box('#7d5233', 0, 0.6, 0, 0.2, 1.6, 0.2)
      b.kind = KIND.gloss
      b.box(ROYAL, 0, 1.6, 0, 0.7, 0.5, 1.1)
      b.tube(ROYAL, 0, 1.85, -0.55, 0.35, 0, 1.85, 0.55, 0.35, 8)
      b.kind = KIND.plain
      b.box(RED, 0.42, 2, -0.2, 0.06, 0.7, 0.3)
    })
  // It is collection day too.
  for (let i = 0; i < 5; i++)
    stage.close(
      stage.site(232 + i * 1.7, -11.7),
      (b) => bin(b, ['#2f7a4f', '#2f5fa8', '#7a5a3f'][i % 3]),
      1.1,
      (hash(i) - 0.5) * 0.5,
    )
  for (const [s, lat, c] of [
    [160, -18, RED],
    [214, -19, ROYAL],
  ] as const)
    stage.stand(
      stage.site(s, lat),
      (b, far) => {
        umbrella(b, far, c, '#fff8ec', 0, 0, 3)
        lathe(
          b,
          '#fff8ec',
          0,
          0.9,
          0,
          [
            [1.1, 0],
            [1.1, 0.1],
            [0, 0.1],
          ],
          far ? 6 : 12,
        )
        if (far) return
        const from = b.pos.length
        bench(b)
        b.rework(from, (v) => v.set(v.x, v.y, v.z - 1.7))
        person(b, false, { ...fanLooks(s), arms: [0.4, 2.7] }, 1.8, 0, 0.6)
        person(b, false, { ...fanLooks(s + 1), arms: [2.6, 2.6] }, -1.8, 0, 0.6)
      },
      1.5,
    )
  // Gnomes and flamingos keep watch over the gardens.
  for (let i = 0; i < 9; i++) {
    const at = stage.site(164 + i * 8, 23.4 + hash(i) * 1.6)
    at.y = Math.max(at.y, at.p.y)
    stage.close(
      at,
      (b) => (i % 2 ? gnome(b, i) : flamingo(b)),
      i % 2 ? 1.5 : 1.7,
      hash(i * 3) - 0.5,
    )
  }
}

export function bin(b: Bag, c: string) {
  b.box(c, 0, 0.95, 0, 1.1, 1.7, 1.1)
  b.box(c, 0, 1.86, 0.04, 1.24, 0.16, 1.3)
  b.box('#23283a', 0, 1.6, -0.62, 0.9, 0.12, 0.16)
  for (const s of [-1, 1])
    b.tube('#23283a', s * 0.5, 0.2, -0.5, 0.22, s * 0.62, 0.2, -0.5, 0.22, 7)
}

function gnome(b: Bag, seed: number) {
  const c = [ROYAL, '#2fae5e', '#8d6be0'][seed % 3]
  lathe(
    b,
    c,
    0,
    0,
    0,
    [
      [0.42, 0],
      [0.4, 0.5],
      [0.2, 0.8],
    ],
    8,
  )
  ball(b, '#f3cfae', 0, 1, 0.04, 0.26, undefined, 8, 5)
  lathe(
    b,
    '#ffffff',
    0,
    0.56,
    0.12,
    [
      [0.06, 0],
      [0.26, 0.24],
      [0.24, 0.42],
    ],
    7,
  )
  ball(b, '#e8907c', 0, 1.02, 0.32, 0.08, undefined, 6, 4)
  b.cone(RED, 0, 1.12, 0, 0.32, 0.8, 8, 0, 0.85)
}

function flamingo(b: Bag) {
  const c = '#ff7fa8'
  for (const s of [-0.1, 0.1])
    b.tube('#2b3145', s, 0, 0, 0.03, s, 0.8, 0, 0.03, 4)
  ball(b, c, 0, 1.05, -0.05, 0.3, 0.28, 8, 5)
  b.cone('#ff9cbc', 0, 1, -0.55, 0.16, 0.42, 5)
  for (const [y0, z0, y1, z1] of [
    [1.1, 0.16, 1.55, 0.42],
    [1.55, 0.42, 1.95, 0.24],
  ])
    b.tube(c, 0, y0, z0, 0.1, 0, y1, z1, 0.08, 6)
  ball(b, c, 0, 2, 0.32, 0.15, undefined, 7, 4)
  b.tube('#23283a', 0, 1.98, 0.42, 0.07, 0, 1.84, 0.6, 0.03, 5)
}

export function* street(stage: Stage): Generator<string, void> {
  yield* neighbours(stage)
  yield 'neighbours'
  lemonade(stage)
  yield 'lemonade'
  overhead(stage)
  yield 'overhead'
  chalk(stage)
  yield 'chalk'
  clutter(stage)
  yield 'clutter'
  const arch = stage.onRoad(156)
  stage.plot.at(156).forEach((b, level) => {
    // It reaches from the kerb to the edge of the gardens.
    const at = stage.onRoad(156, 3.4)
    b.place(at.x, at.y, at.z, at.yaw)
    balloonArch(b, level === 1, 15.4, 10.4)
    b.home()
  })
  const across = stage.onRoad(156, 3.4)
  stage.signs.add(
    'ROSEMARY ROW STREET PARTY',
    'banner',
    across.x,
    arch.y + 7.6,
    across.z,
    arch.yaw,
    17,
    2.7,
  )
  stage.notice(108, -11.6, 'ROSEMARY ROW', 5.4, 1.4, 'street', 4)
  stage.notice(166, 11.6, 'GARDENS: BOUNCE NICELY', 6, 1.6, 'wood', 4)
  stage.notice(148.5, 12.6, 'SLOW DOWN. OR DO NOT.', 5, 1.5, 'warn', 3)
  yield 'signs'
  // Bushes along the kerb and round the gardens.
  for (let s = 104, i = 0; s < 246; s += 5, i++)
    for (const side of [-1, 1]) {
      if (hash(i * 3 + side) < 0.35) continue
      if (side > 0 && s < 140) continue
      const at = stage.site(s, side < 0 ? -12.4 : 24.5 + hash(i) * 2)
      stage.stand(
        at,
        (b, far) => bush(b, far, i * 2.7 + side),
        1 + hash(i) * 0.5,
      )
    }
  for (let s = R.gardens[0] + 8; s < R.gardens[1] - 4; s += 9.5) {
    const at = stage.onRoad(s, stage.sample(s).rightW - 0.3)
    at.y += 0.3
    stage.stand(at, (b, far) => bush(b, far, s), 0.7)
  }
}

export const TERRACE = { tones: ['#79c556', '#6db84c'], edge: TERRACOTTA }
