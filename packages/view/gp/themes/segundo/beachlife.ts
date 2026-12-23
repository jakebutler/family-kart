// The beach comes right up to the road, and goes on up the bluff.
import * as T from 'three'
import { fan } from '../../kit'
import { type Bag, hash, KIND } from '../../mesh'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { bench, car, stringLights, umbrella } from '../../town'
import { duneGrass, fire, icePlant, onBed } from './coast'
import { across, between, C } from './draw'
import { blockText } from './movers'

/** A place on the sand beside the road; its front looks at the road. */
export function sandy(stage: Stage, s: number, lat: number, turn = 0): Site {
  const q = stage.site(s, lat)
  return { ...onBed(stage, q.x, q.z), yaw: q.yaw + turn, s }
}

const WAVES = [C.teal, '#ff8b3d', '#ffd24a', '#ff6f91', '#4aa8e0', '#fff3dc']

/** A surfboard on edge, in x and y, from its tail to its nose. */
function board(
  b: Bag,
  far: boolean,
  long: number,
  half: number,
  colors: readonly [string, string, string],
  thick = 0.5,
) {
  const n = far ? 6 : 12
  const lens = (w: number) => {
    const side = (m: number) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const u = i / n
        const r = Math.sin(Math.PI * (0.14 + 0.86 * u) ** 0.8) * w
        return [m * r, u * long] as const
      })
    return [...side(-1), ...side(1).reverse()]
  }
  plate(b, colors[0], lens(half), thick / 2, -thick / 2, colors[1])
  plate(b, colors[1], lens(half * 0.42), thick / 2 + 0.05, -thick / 2 - 0.05)
  plate(b, colors[2], lens(half * 0.12), thick / 2 + 0.1, -thick / 2 - 0.1)
}

/** Two boards as tall as a house cross over the way out of the water. */
function arch(stage: Stage) {
  const s = 1021
  const at = across(stage, s, 0)
  for (const side of [-1, 1])
    stage.stand(at, (b, far) => {
      const from = b.pos.length
      board(
        b,
        far,
        22.6,
        1.9,
        side < 0
          ? [C.teal, '#fff3dc', '#ffd24a']
          : ['#ff8b3d', '#fff3dc', '#e5382f'],
        0.6,
      )
      const a = side * 0.62
      const [c, q] = [Math.cos(a), Math.sin(a)]
      b.rework(from, (v) =>
        v.set(
          side * 17.4 + v.x * c - v.y * q,
          -1.6 + v.x * q + v.y * c,
          v.z + side * 0.5,
        ),
      )
      // A heap of sand holds each foot.
      b.kind = KIND.sand
      ball(b, '#ecd9ab', side * 17.4, -0.8, 0, 2.6, 1.5, far ? 6 : 10, 4)
      b.kind = KIND.plain
    })
  stage.signs.add(
    'WELCOME ASHORE. WIPE YOUR FEET.',
    { slim: true, back: '#fff3dc', edge: C.teal, ink: C.deep, lit: true },
    at.x,
    at.y + 8.4,
    at.z,
    at.yaw,
    13,
    2.3,
  )
  stage.lamp(at, '#ffd98a', 15, 1.3, 8)
}

/** A tall flag shaped like a feather. */
function feather(b: Bag, far: boolean, color: string, seed: number) {
  b.tube('#e8edf2', 0, -0.4, 0, 0.09, 0, 6, 0, 0.05, 4)
  b.phase = hash(seed)
  const n = far ? 2 : 5
  for (let i = 0; i < n; i++) {
    const [u, w] = [i / n, (i + 1) / n]
    const wide = (k: number) => 1.5 * Math.sin(0.5 + k * 2.2) + 0.1
    b.sway = 0.14
    plate(
      b,
      i % 2 ? '#fff8ec' : color,
      [
        [0.04, 1.3 + u * 4.7],
        [wide(u), 1.2 + u * 4.7],
        [wide(w), 1.2 + w * 4.7],
        [0.04, 1.3 + w * 4.7],
      ],
      0.03,
      -0.03,
    )
  }
  b.sway = 0
}

/** Lunch, four times as large as life. */
function taco(b: Bag, far: boolean) {
  const n = far ? 7 : 14
  const half = (r: number) => [
    ...Array.from({ length: n + 1 }, (_, i) => {
      const a = (Math.PI * i) / n
      return [Math.cos(a) * r, Math.sin(a) * r * 0.86] as const
    }),
  ]
  plate(b, '#f0b53a', half(2.6), 0.9, 0.62, '#d9932a')
  plate(b, '#f0b53a', half(2.6), -0.62, -0.9, '#d9932a')
  plate(b, '#7a4326', half(2.36), 0.5, -0.5)
  for (let i = 0; i < (far ? 5 : 13); i++) {
    const a = 0.2 + (i / (far ? 5 : 13)) * 2.8
    b.lump(
      ['#6fcf4a', '#e5382f', '#fff3dc', '#8fdc5a'][i % 4],
      Math.cos(a) * 2.5,
      Math.sin(a) * 2.25,
      (hash(i) - 0.5) * 0.7,
      0.5,
      0.42,
      0.5,
      i,
    )
  }
}

function cone(b: Bag, far: boolean) {
  const n = far ? 7 : 12
  lathe(
    b,
    (j, k) => ((j + k) % 2 ? '#e2a55a' : '#cf8d42'),
    0,
    0,
    0,
    [
      [0.06, 0],
      [0.5, 1.1],
      [1, 2.3],
      [1.06, 2.5],
    ],
    n,
  )
  for (const [y, r, c] of [
    [2.9, 1.25, '#ff9ecb'],
    [4.1, 1.05, '#8fe0e8'],
    [5.1, 0.8, '#ffe08a'],
  ] as const)
    ball(b, c, 0, y, 0, r, r * 0.86, n, far ? 4 : 7)
  b.lump('#e5382f', 0, 5.95, 0, 0.34, 0.34, 0.34, 2)
}

/** A hut with a counter, a striped roof and something enormous on top. */
function hut(b: Bag, far: boolean, color: string, seed: number) {
  b.kind = KIND.wood
  b.box('#b9824e', 0, 0.5, -1, 6, 1, 3.4)
  b.box('#d9a468', 0, 1.24, 0.9, 6.4, 0.2, 1)
  b.box('#8a5a36', 0, 1.9, -2.6, 6, 3, 0.2)
  b.kind = KIND.plain
  for (const x of [-2.9, 2.9])
    for (const z of [-2.5, 1]) b.box('#fff3dc', x, 2, z, 0.22, 3.4, 0.22)
  const n = far ? 4 : 8
  for (let i = 0; i < n; i++)
    b.box(
      i % 2 ? '#fff8ec' : color,
      -3.5 + ((i + 0.5) * 7) / n,
      3.9,
      -0.5,
      7 / n,
      0.3,
      5,
      { x: 0.12 },
    )
  for (let i = 0; i < 2; i++) fan(b, -1.4 + i * 2.6, 1, -1, seed + i, far)
  b.glow = 1
  for (let i = 0; i < (far ? 3 : 7); i++)
    b.lump('#ffe08a', -3 + i * (far ? 3 : 1), 3.4, 2, 0.16, 0.16, 0.16, i)
  b.glow = 0
}

function lunch(stage: Stage) {
  for (const [s, lat, color, name, top] of [
    [1054, -18.6, C.orange, 'FISH TACOS', taco],
    [1068, -18.6, '#ff6fa0', 'SHAVE ICE', cone],
  ] as const) {
    const at = sandy(stage, s, lat)
    stage.stand(at, (b, far) => hut(b, far, color, s), 1.35)
    stage.stand({ ...at, y: at.y + 5.6 }, top, name === 'FISH TACOS' ? 1.5 : 1)
    stage.letter(at, name, 5.6, 2.6, 8, 1.7, {
      back: '#fff3dc',
      edge: color,
      ink: '#5b2433',
      lit: true,
    })
    stage.lamp(at, '#ffd98a', 13, 1.5, 4)
    // The queue.
    stage.stand(sandy(stage, s - 5, lat + 2.2), (b, far) => {
      for (let i = 0; i < 4; i++) fan(b, i * 1.4 - 2, 0, 0, s + i * 3, far)
    })
  }
}

/** People and their things, close enough to smell the sun cream. */
function camp(stage: Stage) {
  for (let i = 0, s = 1031; s < 1114; s += 10.4, i++)
    for (const side of [-1, 1]) {
      const at = sandy(stage, s, side * 14.7)
      stage.stand({ ...at, yaw: between(stage, s).yaw }, (b, far) =>
        feather(b, far, WAVES[(i + (side < 0 ? 0 : 3)) % 6], i * 2 + side),
      )
    }
  // Torches along the road.
  for (let i = 0, s = 1027; s < 1112; s += 10.4, i++)
    for (const side of [-1, 1]) {
      if (side > 0 && s > 1070) continue
      const at = sandy(stage, s, side * 13.9)
      stage.stand(at, (b, far) => {
        b.kind = KIND.wood
        b.tube('#a9753f', 0, -0.4, 0, 0.12, 0, 2.7, 0, 0.16, far ? 4 : 6)
        b.kind = KIND.plain
        b.tube('#5b3a22', 0, 2.6, 0, 0.18, 0, 3.1, 0, 0.34, far ? 4 : 7)
        b.glow = 1
        b.sway = 0.1
        b.phase = hash(s)
        b.cone('#ff9a2e', 0, 3, 0, 0.3, 1.2, far ? 4 : 6)
        b.cone('#ffe27a', 0, 3.05, 0, 0.18, 0.8, far ? 4 : 6)
        b.sway = b.glow = 0
      })
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0)
        stage.lamp(at, '#ffab5a', 14, 1.7, 3.2)
    }
  const spots: [number, number][] = [
    [1034, 17.5],
    [1043, 17.4],
    [1052, 17.6],
    [1074, 17.8],
    [1084, 17.2],
    [1106, 17.4],
    [1116, 18],
    [1036, -17],
    [1080, -17.4],
    [1108, -17.6],
    [1116, -18],
  ]
  spots.forEach(([s, lat], i) =>
    stage.stand(
      sandy(stage, s, lat),
      (b, far) => {
        const c = WAVES[i % 5]
        umbrella(b, far, c, '#fff8ec', 0, 0, 2.7)
        for (const x of [-1.1, 1.1]) {
          b.box(WAVES[(i + (x > 0 ? 2 : 4)) % 6], x, 0.06, 0.4, 1, 0.1, 2.2)
          fan(b, x, 0, 0.7, i * 7 + x, far)
        }
        if (far) return
        b.box('#e5382f', 0, 0.34, 1, 0.8, 0.6, 0.5)
        b.box('#ffffff', 0, 0.7, 1, 0.86, 0.12, 0.56)
        ball(b, WAVES[(i + 1) % 5], 2.3, 0.4, 1.2, 0.4, 0.4, 7, 5)
      },
      1.5,
    ),
  )
  // The net. The players are in life.ts.
  stage.stand(
    { ...sandy(stage, 1062, 20.4), yaw: between(stage, 1062).yaw },
    (b, far) => {
      for (const z of [-6, 6])
        b.tube('#e5382f', 0, -0.4, z, 0.18, 0, 4.4, z, 0.18, 5)
      for (const y of [2.6, 4.3]) b.box('#ffffff', 0, y, 0, 0.08, 0.2, 12)
      if (!far) {
        for (let i = 0; i < 20; i++)
          b.box('#ffffff', 0, 3.45, -5.7 + i * 0.6, 0.04, 1.6, 0.05)
        for (let i = 1; i < 4; i++)
          b.box('#ffffff', 0, 2.6 + i * 0.42, 0, 0.04, 0.05, 12)
      }
      for (const x of [-7, 7]) b.box('#2f7fd0', x, 0.12, 0, 0.3, 0.06, 13)
      for (const z of [-6.5, 6.5]) b.box('#2f7fd0', 0, 0.12, z, 14, 0.06, 0.3)
    },
  )
  // The drum circle sits round a fire of its own.
  const drums = sandy(stage, 1093, -19)
  stage.stand(drums, (b, far) => {
    fire(b, far, 1.1, 1.8)
    b.kind = KIND.wood
    for (let i = 0; i < 6; i++) {
      const a = 0.5 + (i / 6) * Math.PI * 2
      b.tube(
        '#8a6240',
        Math.cos(a) * 4.6 - Math.sin(a),
        0.3,
        Math.sin(a) * 4.6 + Math.cos(a),
        0.34,
        Math.cos(a) * 4.6 + Math.sin(a),
        0.3,
        Math.sin(a) * 4.6 - Math.cos(a),
        0.34,
        6,
      )
    }
    b.kind = KIND.plain
  })
  stage.lamp(drums, '#ff9440', 16, 2, 2)
  const truck = sandy(stage, 1101, 19.4)
  stage.stand(
    { ...truck, yaw: truck.yaw + 0.5 },
    (b, far) => {
      car(b, far, '#e5382f', 'pickup')
      b.kind = KIND.gloss
      for (const x of [-0.5, 0.5])
        b.tube('#ffd24a', x, 2.3, -2, 0.24, x, 2.3, 2, 0.24, far ? 4 : 7)
      b.kind = KIND.plain
    },
    1.3,
  )
}

/** The boardwalk up the bluff: lights overhead, flowers and big letters. */
function boardwalk(stage: Stage) {
  // Not before the raised lane ends, or karts would leap into the lights.
  for (let s = 1130, i = 0; s < 1200; s += 11.6, i++) {
    const p = between(stage, s)
    const l = p.leftW + p.leftShoulder + 1
    const r = p.rightW + p.rightShoulder + 1
    stage.stand(across(stage, s, 0), (b, far) => {
      for (const x of [-l, r]) {
        b.kind = KIND.wood
        b.tube('#7d5233', x, -2.4, 0, 0.26, x, 7.4, 0, 0.18, 6)
        b.kind = KIND.plain
        if (far) continue
        b.box(WAVES[i % 5], x, 7.5, 0, 0.6, 0.6, 0.6, { y: 0.8 })
      }
      stringLights(b, [-l, 7.2, 0], [r, 7.2, 0], {
        sag: 1.5,
        n: far ? 4 : 14,
        size: far ? 0.34 : 0.24,
        colors: i % 2 ? ['#ffe08a'] : ['#ffe08a', '#ff9a6a', '#8fe8ff'],
      })
    })
    if (i % 2) stage.lamp(across(stage, s, 0), '#ffcf8a', 14, 1.1, 6)
    if (s < 1180)
      stage.stand(
        { ...across(stage, s + 5.6, r - 1.6), yaw: p.yaw - Math.PI / 2 },
        (b) => bench(b, WAVES[(i + 2) % 5]),
        1.2,
      )
  }
  // Ice plant pours down the bank in three colours.
  for (let i = 0; i < 26; i++) {
    const s = 1112 + i * 3.4
    const lat = -15.2 - (i % 3) * 3.4 - hash(i) * 2
    const at = sandy(stage, s, lat)
    stage.stand(at, (b, far) => icePlant(b, far, i + 40, 1.9))
    if (i % 2)
      stage.close(sandy(stage, s + 1.7, lat + 1.4), (b) => duneGrass(b, i, 1.5))
  }
  // The town signs its name on the hill, as towns in California do. It faces
  // the karts as they come up the beach, and stands clear of the bridge.
  const p = between(stage, 1150)
  const name = { ...sandy(stage, 1150, -23), yaw: p.yaw - 0.34 }
  stage.stand(name, (b, far) => {
    const from = b.pos.length
    b.glow = 0.24
    blockText(b, 'EL SEGUNDO', '#fff6dc', 0.74, 0)
    b.glow = 0
    b.rework(from, (v) => v.set(v.x, v.y + 7, v.z * 3 + 0.5))
    // A dark copy behind it, so that it reads against sand, sky and sunset.
    const back = b.pos.length
    blockText(b, 'EL SEGUNDO', '#8f2f1c', 0.74, 0)
    b.rework(back, (v) => v.set(v.x + 0.3, v.y + 6.7, v.z - 0.5))
    if (far) return
    b.kind = KIND.wood
    for (let x = -10; x < 11; x += 4)
      b.tube('#8a6240', x, -1.4, -1.4, 0.18, x, 7, -0.4, 0.14, 4)
    b.kind = KIND.plain
  })
  for (const x of [-7, 7])
    stage.lamps.add(name.x + x, name.y + 7, name.z, '#ffe9c0', 11, 1.2)
}

// ---- The house ---------------------------------------------------------------

/** Where Steve and Mary live: straight ahead at the top of the bluff. */
export const HOME = { s: 1211, lat: 24.5, porch: 4.9 }

function home(stage: Stage) {
  const at = { ...stage.site(HOME.s, HOME.lat) }
  at.yaw -= 0.42
  stage.stand(at, (b, far) => {
    b.kind = KIND.stucco
    b.box('#38b0a8', 0, 1.9, -4, 17, 5, 8)
    b.box('#fff3dc', 1, 6.9, -4.4, 15, 4.6, 7.2)
    b.kind = KIND.plain
    b.box('#cfc8b6', 0, -1.4, -4, 17.6, 2.6, 8.6)
    // A roof like wings: it lifts at both ends.
    for (const s of [-1, 1])
      b.box(C.orange, 1 + s * 4.6, 10.1, -4, 9.6, 0.5, 10, { z: s * 0.16 })
    b.box('#ffd24a', 1, 9.4, -4, 0.8, 0.8, 10.2)
    // The balcony, the door and windows with somebody always in.
    b.box('#fffaf0', 1, 4.6, 0.8, 15.6, 0.4, 3.4)
    for (let x = -6.6; x < 9; x += far ? 5 : 1.25)
      b.box('#ffffff', x, 5.3, 2.4, 0.14, 1.1, 0.14)
    b.box('#ffffff', 1, 5.9, 2.4, 15.6, 0.18, 0.24)
    for (const x of [-6, 8]) b.box('#ffffff', x, 2, 2.2, 0.4, 5, 0.4)
    b.box('#d9551f', -2, 1.5, 0.06, 1.8, 3.6, 0.2)
    b.kind = KIND.glass
    for (const [x, y, w, h] of [
      [2.4, 1.9, 5, 2.2],
      [-5.6, 1.9, 2.6, 2],
      [-3.4, 7.2, 3, 2.4],
      [5.6, 7.2, 3.4, 2.4],
    ]) {
      b.phase = hash(x) * 0.6 + 0.3
      b.box('#ffd98a', x, y, y > 5 ? -0.74 : 0.06, w, h, 0.16)
    }
    b.kind = KIND.plain
    if (far) return
    // A mailbox, two flamingos, and a propeller where others have a doorbell.
    b.tube('#ffffff', -10.4, -0.6, 5, 0.1, -10.4, 1.5, 5, 0.1, 5)
    b.box('#e5382f', -10.4, 1.9, 5, 0.8, 0.8, 1.4)
    for (const [x, z] of [
      [-7.4, 5.4],
      [-6, 6.2],
      [6.4, 5.6],
    ]) {
      b.tube('#5b3a30', x, -0.6, z, 0.05, x, 1, z, 0.05, 4)
      ball(b, '#ff7fa8', x, 1.4, z, 0.55, 0.42, 7, 5)
      pipe(
        b,
        '#ff7fa8',
        [
          [x + 0.4, 1.5, z],
          [x + 0.8, 2.1, z],
          [x + 0.5, 2.6, z],
          [x + 0.9, 2.5, z],
        ],
        0.12,
        5,
      )
    }
    for (let i = 0; i < 4; i++)
      b.box('#8a5a36', -2, 4.1, 0.3, 0.26, 2, 0.16, { z: (i * Math.PI) / 4 })
  })
  const sign = (
    text: string,
    up: number,
    out: number,
    w: number,
    h: number,
    back: string,
    ink: string,
  ) =>
    stage.letter(at, text, up, out, w, h, { back, edge: ink, ink, lit: true })
  sign("STEVE & MARY'S", 11.9, 0.4, 14, 2.6, '#2a1746', '#ffb04a')
  sign('HONK IF YOU LOVE US', 3.7, 2.6, 11, 1.3, '#fff3dc', '#d9551f')
  stage.lamp(at, '#ffb04a', 20, 1.8, 9)
  stage.land.cast(at.x, at.z, 11, 8, 0.4)
}

/** Half of a jet seen from above, nose first, as `[side, ahead]`. */
const JET: [number, number][] = [
  [0, 6],
  [0.75, 4.6],
  [0.85, 1.8],
  [6, -1.7],
  [6, -2.8],
  [0.85, -1.3],
  [0.6, -4],
  [2.3, -5.2],
  [2.3, -6.1],
  [0, -5.5],
]

/** Jets painted on Main Street. Everybody here parks with their nose out. */
function streetArt(stage: Stage) {
  const whole = [
    ...JET,
    ...JET.slice(1, -1)
      .reverse()
      .map(([x, z]): [number, number] => [-x, z]),
  ]
  const faces = T.ShapeUtils.triangulateShape(
    whole.map(([x, z]) => new T.Vector2(x, z)),
    [],
  )
  for (const [s, lat, size, color] of [
    [17, 0, 0.95, C.orange],
    [44, -5.6, 0.6, C.yellow],
    [44, 5.6, 0.6, '#3cc0b4'],
    [1254, 0, 0.8, '#3cc0b4'],
    [1282, 0, 0.95, C.yellow],
  ] as const) {
    const c = new T.Color(color)
    for (const bag of stage.plot.at(s)) {
      const row = whole.map(([x, z]) => {
        const q = across(stage, s + z * size, lat + x * size, 0.045)
        return bag.vert(q.x, q.y, q.z, c)
      })
      for (const [i, j, k] of faces) bag.idx.push(row[i], row[j], row[k])
    }
  }
}

export function* beachlife(stage: Stage) {
  streetArt(stage)
  yield 'streetArt'
  spotters(stage)
  yield 'spotters'
  arch(stage)
  yield 'arch'
  camp(stage)
  yield 'camp'
  lunch(stage)
  yield 'lunch'
  boardwalk(stage)
  yield 'boardwalk'
  home(stage)
  yield 'home'
}

/**
 * Decks for the people who come to look at aeroplanes. They stand between the
 * runway and the wheels, under the wings, and would not swap with anybody.
 */
function spotters(stage: Stage) {
  for (const [s, side] of [
    [574, -1],
    [586, 1],
    [622, 1],
    [632, -1],
  ] as const) {
    const p = between(stage, s)
    const edge =
      (side < 0 ? p.leftW + p.leftShoulder : p.rightW + p.rightShoulder) + 2.4
    const at = across(stage, s, side * edge)
    const n = 11
    stage.stand({ ...at, yaw: p.yaw + (side * Math.PI) / 2 }, (b, far) => {
      b.kind = KIND.wood
      b.box('#c98f56', 0, -0.9, -0.4, 17, 2.2, 3.4)
      b.kind = KIND.plain
      b.box(C.teal, 0, 0.9, 1.36, 17, 0.16, 0.16)
      b.box(C.orange, 0, 0.06, 1.34, 17.2, 0.34, 0.14)
      for (let x = -8.4; x < 9; x += far ? 8.4 : 2.1)
        b.box(C.cream, x, 0.5, 1.36, 0.14, 0.9, 0.14)
      for (let i = 0; i < n; i++)
        fan(b, -7.6 + i * 1.5, 0.2, i % 2 ? 0.5 : -0.9, s + i * 7, far)
      if (far) return
      // One of them has brought a flag, and one a telescope for the front row.
      b.sway = 0.1
      b.tube('#eef2f5', -5, 0.2, 0.2, 0.06, -5, 5, 0.2, 0.05, 4)
      b.box(side < 0 ? '#ffd24a' : '#ff6fa0', -3.8, 4.3, 0.2, 2.4, 1.4, 0.06)
      b.sway = 0
      b.tube('#20262f', 5, 0.2, 0.9, 0.05, 5, 1.5, 0.9, 0.05, 4)
      b.tube('#2f7fd0', 5, 1.5, 0.4, 0.16, 5, 1.9, 1.7, 0.24, 7)
    })
  }
}
