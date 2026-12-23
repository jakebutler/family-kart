import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { reach } from '../../land'
import { type Bag, hash, ink, KIND } from '../../mesh'
import { weed } from '../../plants'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { boat, broadleaf } from '../../town'
import { BRIDGE, bridgeSite } from './bridge'
import { lantern, one } from './draw'
import { person, toro } from './festival'
import { bamboo, cherry, hydrangea, pine } from './flora'
import { kawara, noren } from './houses'
import { KANJI, wallLetters } from './letters'
import { BRASS, CEDAR, DEEP, DUSK, GOLD, INK, PAPER, RED } from './palette'

const {
  water: [, SHORE],
} = JAPANTOWN

/** A lily pad, seen from above and from below. */
function pad(
  b: Bag,
  far: boolean,
  x: number,
  z: number,
  r: number,
  seed: number,
) {
  const n = far ? 6 : 11
  const turn = hash(seed) * 6
  const gap = 0.5
  const at = (k: number, k2: number, y: number) => {
    const a = turn + gap / 2 + (k / n) * (Math.PI * 2 - gap)
    return [x + Math.cos(a) * r * k2, y, z + Math.sin(a) * r * k2] as const
  }
  const c = one(['#4f9a4a', '#5fae52', '#468c4e'], seed)
  const vert = (
    [px, py, pz]: readonly [number, number, number],
    tone: string,
    shade = 1,
  ) => b.vert(px, py, pz, ink(tone), shade)
  const hub = vert([x, 0.12, z], c, 1.1)
  const low = vert([x, 0.02, z], '#2f7a4a', 1)
  for (let k = 0; k < n; k++) {
    b.tri(hub, vert(at(k + 1, 1, 0.2), c), vert(at(k, 1, 0.2), c))
    b.tri(
      low,
      vert(at(k, 1, 0.08), '#3f8f52'),
      vert(at(k + 1, 1, 0.08), '#3f8f52'),
    )
  }
}

/** A lotus in flower. */
function lotus(b: Bag, far: boolean, x: number, z: number, r: number) {
  for (const [n, k, y, c] of far
    ? ([[5, 1, 0.2, '#ff9fc4']] as const)
    : ([
        [7, 1, 0.16, '#ff8fbc'],
        [6, 0.72, 0.36, '#ffb0d0'],
        [4, 0.4, 0.56, '#ffd0e2'],
      ] as const))
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + y * 3
      const [px, pz] = [Math.cos(a), Math.sin(a)]
      const c0 = ink(c)
      const hub = b.vert(x, y, z, c0, 0.8)
      const l = b.vert(
        x + px * r * k * 0.6 - pz * r * 0.28,
        y + r * 0.3,
        z + pz * r * k * 0.6 + px * r * 0.28,
        c0,
      )
      const m = b.vert(x + px * r * k, y + r * 0.75, z + pz * r * k, c0, 1.15)
      const q = b.vert(
        x + px * r * k * 0.6 + pz * r * 0.28,
        y + r * 0.3,
        z + pz * r * k * 0.6 - px * r * 0.28,
        c0,
      )
      b.tri(hub, l, m)
      b.tri(hub, m, q)
      b.tri(hub, m, l)
      b.tri(hub, q, m)
    }
  b.glow = 0.3
  ball(b, GOLD, x, 0.62, z, r * 0.2, r * 0.16, 6, 3)
  b.glow = 0
}

/** A tea house on stilts over the water. Its porch faces +z. */
function teaHouse(b: Bag, far: boolean) {
  b.kind = KIND.wood
  for (const x of [-5.6, 0, 5.6])
    for (const z of [-3, 5.4]) b.box('#5b3226', x, -2.6, z, 0.5, 7, 0.5)
  b.box(CEDAR[0], 0, 0.8, 1.2, 13.4, 0.36, 10.8)
  b.kind = KIND.plain
  b.box(PAPER, 0, 2.8, -0.6, 11, 3.8, 6)
  for (const x of [-5.5, -1.8, 1.8, 5.5])
    b.box('#6b3d2a', x, 2.8, 2.45, 0.32, 3.8, 0.3)
  b.kind = KIND.glass
  for (const [i, x] of [-3.65, 0, 3.65].entries()) {
    b.phase = 0.2 + i * 0.1
    b.box('#ffd98a', x, 2.6, 2.44, 3.2, 3, 0.14)
  }
  b.phase = 0
  b.kind = KIND.plain
  if (!far) {
    for (const x of [-4.4, -3.65, -2.9, -0.75, 0, 0.75, 2.9, 3.65, 4.4])
      b.box('#6b3d2a', x, 2.6, 2.54, 0.08, 3, 0.08)
    for (const y of [1.9, 2.8, 3.6])
      b.box('#6b3d2a', 0, y, 2.54, 11, 0.08, 0.08)
    noren(b, 0, 4.4, 2.75, 3, '#2f7f5b', 4, 1.1)
    for (const x of [-6.4, 6.4]) b.box(RED, x, 1.5, 3.6, 0.16, 0.16, 5.6)
    b.box(RED, 0, 1.5, 6.4, 13, 0.16, 0.16)
    for (let i = 0; i < 7; i++)
      b.box(RED, -6.4 + i * 2.13, 1.3, 6.4, 0.2, 1, 0.2)
    for (const x of [-5, 5]) lantern(b, far, x, 4.6, 4.4, 0.6)
    person(b, -2.6, 0.95, 4.6, 5)
    person(b, 2.4, 0.95, 4.2, 8, '#2f7f76')
  }
  kawara(b, far, '#3f6f6a', 4.7, 11, 7.4, 3, 1.8, PAPER)
}

/** The red moon bridge. Together with its mirror image it makes a circle. */
function moonBridge(stage: Stage, s: number) {
  const at = stage.onRoad(s)
  const half = Math.max(reach(at.p, -1), reach(at.p, 1)) + 2.6
  stage.stand({ ...at, y: 0 }, (b, far) => {
    const n = far ? 8 : 18
    const yAt = (u: number) => 1.6 + 6.6 * (1 - u * u)
    for (let i = 0; i < n; i++) {
      const [u0, u1] = [-1 + (2 * i) / n, -1 + (2 * (i + 1)) / n]
      const [x0, y0, x1, y1] = [u0 * half, yAt(u0), u1 * half, yAt(u1)]
      const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]
      const len = Math.hypot(x1 - x0, y1 - y0) + 0.08
      const z = Math.atan2(y1 - y0, x1 - x0)
      b.kind = KIND.wood
      b.box(CEDAR[i % 3], mx, my, 0, len, 0.3, 4.2, { z })
      b.kind = KIND.plain
      for (const side of [-2.1, 2.1]) {
        b.box(RED, mx, my - 0.3, side, len, 0.8, 0.34, { z })
        b.box(RED, mx, my + 1.45, side, len, 0.2, 0.24, { z })
        if (far) continue
        b.box(RED, mx, my + 0.85, side, len, 0.12, 0.14, { z })
        b.box(RED, x0, y0 + 0.8, side, 0.26, 1.7, 0.26)
        if (i % 3 === 0) b.box(GOLD, x0, y0 + 1.75, side, 0.34, 0.24, 0.34)
      }
    }
    // Posts down into the water.
    for (const u of [-0.72, 0.72])
      for (const z of [-1.9, 1.9])
        b.tube(
          DEEP,
          u * half,
          at.p.y,
          z,
          0.5,
          u * half,
          yAt(u) - 0.5,
          z,
          0.42,
          far ? 4 : 7,
          false,
        )
    for (const u of [-0.5, 0, 0.5])
      lantern(b, far, u * half, yAt(u) - 0.65, 2.1, 0.55)
  })
  for (const u of [-0.6, 0, 0.6])
    stage.lamp({ ...stage.onRoad(s, u * half), y: 0 }, '#ff9a55', 12, 1.2, 5)
}

/** Lost a long time ago: a teapot the size of a truck. */
function teapot(b: Bag, far: boolean) {
  const n = far ? 8 : 16
  b.wet = 1
  b.kind = KIND.gloss
  lathe(
    b,
    (j) => (j === 2 ? GOLD : '#3f8f8a'),
    0,
    0,
    0,
    [
      [1.4, 0],
      [2.7, 1],
      [2.9, 2],
      [2.8, 2.3],
      [1.3, 3.4],
      [0.5, 3.6],
      [0.5, 4],
      [0, 4.2],
    ],
    n,
  )
  pipe(
    b,
    '#3f8f8a',
    [
      [2.4, 1.4, 0],
      [3.8, 2.2, 0],
      [4.3, 3.4, 0],
    ],
    (u) => 0.62 - u * 0.24,
    far ? 4 : 8,
  )
  pipe(
    b,
    '#3f8f8a',
    [
      [-2.6, 2.6, 0],
      [-4.2, 2.9, 0],
      [-4.3, 1.4, 0],
      [-2.7, 0.9, 0],
    ],
    0.26,
    far ? 3 : 6,
  )
  b.kind = KIND.plain
  b.wet = 0
}

/** Rocks at the water's edge. */
const rocks = (b: Bag, far: boolean, seed: number, size: number) => {
  b.kind = KIND.rock
  const n = far ? 1 : 3
  for (let i = 0; i < n; i++)
    b.lump(
      one(['#76828f', '#8a95a1', '#697683'], seed + i),
      (hash(seed + i) - 0.5) * size * 1.8,
      size * 0.1,
      (hash(seed * 2 + i) - 0.5) * size * 1.5,
      size * (0.9 - i * 0.2),
      size * (0.8 - i * 0.16),
      size * (0.8 - i * 0.15),
      seed + i,
      0,
      i ? undefined : '#7fae6a',
    )
  b.kind = KIND.plain
}

export function* plantGarden(stage: Stage) {
  const { land } = stage
  // Bamboo closes in where the road leaves the water.
  for (let s = 1192; s < 1244; s += 3.4) {
    yield 'bamboo'
    for (const side of [-1, 1]) {
      const p = stage.sample(s)
      for (let k = 0; k < 2; k++) {
        const seed = s * 1.9 + k * 13 + side * 5
        const lat = side * (reach(p, side) + 3.2 + k * 4 + hash(seed) * 1.8)
        const at = stage.site(s, lat)
        land.cast(at.x, at.z, 2, 3, 0.3)
        stage.stand(at, (b, far) =>
          bamboo(b, far, 9 + hash(seed * 3) * 4, seed),
        )
      }
    }
  }
  const tree = (s: number, out: number, tall: number, kind: number) => {
    const p = stage.sample(s)
    const side = Math.sign(out)
    const at = stage.site(s, side * reach(p, side) + out)
    if (at.y < 0.6) return
    const seed = s * 0.7 + out
    land.cast(at.x, at.z, 3, 4, 0.3)
    stage.stand(at, (b, far) => {
      if (kind === 0) pine(b, far, tall, seed)
      else if (kind === 1) cherry(b, far, tall, seed)
      else broadleaf(b, far, tall, seed, ['#c2452f', '#ff8a4a'])
    })
  }
  for (const [s, out, tall, kind] of [
    [1114, -8, 8, 1],
    [1122, -14, 9, 0],
    [1130, -7, 6, 2],
    [1140, -15, 10, 1],
    [1144, -7, 7, 0],
    [1158, -7, 8, 1],
    [1180, -8, 7, 2],
    [1188, -14, 9, 1],
    [1126, 8, 8, 0],
    [1134, 14, 9, 1],
    [1142, 7, 6, 2],
    [1152, 13, 9, 0],
    [1160, 7, 8, 1],
    [1170, 13, 10, 1],
    [1178, 7, 7, 0],
    [1186, 13, 9, 2],
    [1150, 24, 11, 1],
    [1172, 25, 11, 0],
    [1136, 26, 10, 0],
    [1190, 25, 10, 1],
  ]) {
    tree(s, out, tall, kind)
    yield 'trees of the garden'
  }
  for (let s = 1112; s < 1196; s += 4.6) {
    yield 'bank of the pond'
    for (const side of [-1, 1]) {
      const p = stage.sample(s)
      const at = stage.site(s, side * (reach(p, side) + 3.4 + hash(s) * 3))
      if (at.y < 0.8) continue
      const seed = s + side * 9
      if (hash(seed) < 0.5)
        stage.stand(at, (b, far) => rocks(b, far, seed, 1.3 + hash(seed * 3)))
      else stage.stand(at, (b, far) => hydrangea(b, far, 1.1, seed))
    }
  }
}

export function garden(stage: Stage) {
  moonBridge(stage, 1146)
  // The tea house, over the inner bank.
  const p = stage.sample(1168)
  const at = stage.site(1168, -(reach(p, -1) + 7.6), 0.6)
  stage.stand(at, teaHouse)
  stage.letter(at, 'お茶', 5.9, 6.2, 3.4, 1.5, KANJI.gold)
  stage.lamp(at, '#ffc06a', 16, 1.4, 4)
  // Pads crowd both sides and leave the middle clear.
  for (let s = 1110; s < SHORE - 8; s += 3.1)
    for (const side of [-1, 1]) {
      const q = stage.sample(s)
      const wide = reach(q, side)
      const seed = s * 2.3 + side
      const lat = side * (wide * (0.5 + 0.5 * hash(seed)) + 0.4)
      if (Math.abs(lat) > wide - 0.6 && hash(seed * 3) < 0.5) continue
      if (s > 1163 && s < 1181 && Math.abs(lat) > 4.6 && Math.abs(lat) < 11.4)
        continue
      const o = stage.onRoad(s, lat)
      const r = 1.3 + hash(seed * 5) * 1.5
      stage.stand({ ...o, y: 0 }, (b, far) => {
        pad(b, far, 0, 0, r, seed)
        if (hash(seed * 7) < 0.34) lotus(b, far, r * 0.5, 0.3, 0.95)
      })
    }
  // On the bed: lanterns that still burn, weeds, and a teapot.
  for (let s = 1116, i = 0; s < 1204; s += 11, i++) {
    const side = i % 2 ? 1 : -1
    const q = stage.sample(s)
    if (s > 1160 && s < 1182) continue
    const lat = side * (reach(q, side) - 2.4)
    const o = stage.onRoad(s, lat)
    stage.stand(o, (b, far) => {
      b.wet = 1
      toro(b, far, 1.25)
      b.wet = 0
    })
    stage.lamp(o, '#ffae42', 11, 1.5, 2.4)
  }
  for (let s = 1012; s < 1206; s += 3.3)
    for (const side of [-1, 1]) {
      const q = stage.sample(s)
      const seed = s * 1.1 + side * 3
      const lat = side * (reach(q, side) - 0.8 - hash(seed) * 3)
      stage.close(stage.onRoad(s, lat), (b) => {
        weed(b, 2.4 + hash(seed) * 3, seed)
        b.wet = 0
      })
    }
  const pot = stage.onRoad(1130, 9)
  stage.stand(pot, teapot, 1.15, 0.9)
  // Coins of old, half in the sand.
  stage.stand(stage.onRoad(1188, -8), (b, far) => {
    b.wet = 1
    b.kind = KIND.gloss
    for (let i = 0; i < (far ? 1 : 5); i++)
      plate(
        b,
        i % 2 ? GOLD : BRASS,
        Array.from({ length: 10 }, (_, k) => {
          const a = (k / 10) * Math.PI * 2
          return [
            (i - 2) * 1.5 + Math.cos(a) * 1.1,
            0.7 + hash(i) * 0.5 + Math.sin(a) * 1.6,
          ] as const
        }),
        i * 0.5,
        i * 0.5 + 0.22,
      )
    b.kind = KIND.plain
    b.wet = 0
  })
  const gate = stage.site(1200, reach(stage.sample(1200), 1) + 2.6)
  wallLetters(stage, gate, '鯉', [PAPER, RED, INK], 2.4, 0.2, 1.5, 1.5)
  void DUSK
}

/** Boats, a lonely rock with a light, and visitors from the pier. */
export function sea(stage: Stage) {
  const at = bridgeSite(stage)
  const place = (along: number, off: number) => {
    const c = Math.cos(at.yaw)
    const s = Math.sin(at.yaw)
    return {
      ...at,
      x: at.x + along * c - off * s,
      y: 0,
      z: at.z + along * s + off * c,
    }
  }
  const sails: [number, number, string, string, number][] = [
    [22, 34, '#fffaf0', '#fff3dc', 0.6],
    [58, 26, '#e2472d', '#ffcf4a', 2.4],
    [74, -30, '#26386a', '#ff9fbe', 1.2],
    [52, -46, '#fffaf0', '#89cde9', 4],
  ]
  for (const [a, o, hull, sail, turn] of sails)
    stage.stand(
      { ...place(a, o), s: 1070 },
      (b, far) => boat(b, far, hull, '#2f7fd0', sail),
      2.1,
      turn,
    )
  // The headland where the bridge lands. Its top looks out of the fog.
  stage.stand({ ...place(BRIDGE.west + 44, 4), s: 1062 }, (b, far) => {
    const d = far ? 1 : 2
    b.lump('#8a6f58', 0, -6, 0, 54, 27, 40, 3, d, '#7fae5c')
    b.lump('#8a6f58', 30, -4, 22, 40, 38, 36, 7, d, '#6f9f54')
    b.lump('#8a6f58', -26, -5, -20, 26, 16, 20, 5, far ? 0 : 1, '#8fb866')
    for (const [x, y, z, h] of [
      [12, 20, 8, 12],
      [20, 27, 14, 14],
      [34, 32, 20, 15],
      [44, 29, 12, 12],
      [4, 19, 18, 11],
      [28, 30, 32, 13],
    ]) {
      b.tube('#6a4a3c', x, y - 4, z, 0.9, x + 1, y + h * 0.5, z, 0.5, 5)
      b.lump('#2f6f4f', x + 1, y + h * 0.55, z, 6, 2.6, 5, x, 0, '#4f9a5c')
      if (!far)
        b.lump(
          '#2f6f4f',
          x - 1.5,
          y + h * 0.3,
          z + 1,
          4,
          1.8,
          3.6,
          z,
          0,
          '#4f9a5c',
        )
    }
    // Room for one house with a very good view.
    b.box('#fd9c99', 16, 24.5, 26, 7, 6, 6)
    b.cone('#5a5f7a', 16, 27.4, 26, 5.6, 3.6, 4, Math.PI / 4)
    b.glow = 0.6
    b.box('#ffd98a', 12.4, 24.6, 26, 0.2, 1.6, 3)
    b.box('#ffd98a', 16, 24.6, 29.1, 3, 1.6, 0.2)
    b.glow = 0
  })
  // The rock.
  const rock = { ...place(150, -70), s: 1070 }
  stage.stand(rock, (b, far) => {
    b.kind = KIND.rock
    b.lump('#7d7a86', 0, 0, 0, 30, 10, 19, 4, far ? 0 : 1, '#7fa06a')
    b.lump('#8a8792', -16, 0, 5, 16, 6, 12, 9, 0, '#7fa06a')
    b.kind = KIND.stucco
    b.box('#e8dcc4', 2, 12, 0, 24, 6, 9)
    b.box('#d8cab0', -5, 16, 0, 8, 4, 7)
    b.kind = KIND.plain
    b.tube(PAPER, 15, 8, 3, 1.8, 15, 22, 3, 1.3, far ? 5 : 9)
    b.glow = 1
    b.box('#ffe9a8', 15, 23, 3, 2, 1.8, 2)
    b.glow = 0
    b.cone(RED, 15, 23.9, 3, 2, 1.8, 8)
    if (!far) {
      b.kind = KIND.glass
      for (let i = 0; i < 9; i++) {
        b.phase = hash(i)
        b.box('#ffd98a', -8 + i * 2.5, 12.4, 4.55, 1.2, 1.8, 0.1)
      }
      b.phase = 0
      b.kind = KIND.plain
    }
  })
  // Sea lions on a float, far from home.
  const q = stage.sample(1104)
  const raft = stage.site(1104, reach(q, 1) + 7, 0)
  stage.stand(raft, (b, far) => {
    b.kind = KIND.wood
    b.box('#b08a5c', 0, 0.2, 0, 11, 0.8, 6.4)
    for (const x of [-5, 5])
      b.tube('#7d5233', x, -4, 2.6, 0.34, x, 3, 2.6, 0.3, 6)
    b.kind = KIND.plain
    for (let i = 0; i < (far ? 3 : 7); i++) {
      const x = -4 + (i % 4) * 2.6 + (i > 3 ? 1.2 : 0)
      const z = i > 3 ? -1.4 : 1.2
      const c = one(['#6b4a3c', '#7d5a48', '#574038'], i * 3)
      b.phase = hash(i)
      b.cheer = 0.25
      b.kind = KIND.gloss
      pipe(
        b,
        c,
        [
          [x + 0.2, 0.9, z - 1.3],
          [x, 1, z - 0.3],
          [x, 1.7, z + 0.5],
          [x, 2.3, z + 0.8],
        ],
        (u) => 0.72 - Math.abs(u - 0.35) * 0.62,
        far ? 4 : 8,
      )
      ball(b, c, x, 2.5, z + 0.95, 0.42, 0.38, far ? 5 : 8, 5)
      b.kind = KIND.plain
      if (!far) {
        b.box('#2a2030', x, 2.45, z + 1.36, 0.16, 0.12, 0.1)
        for (const s of [-1, 1]) {
          b.box('#2a2030', x + s * 0.2, 2.62, z + 1.28, 0.09, 0.09, 0.06)
          b.box(c, x + s * 0.7, 0.95, z + 0.5, 0.8, 0.12, 0.4, { z: s * -0.4 })
        }
      }
      b.cheer = 0
      b.phase = 0
    }
  })
  stage.letter(raft, 'PIER PRESSURE', 3.5, 2.6, 6.4, 1.4, 'warn')
}
