// Trees, vineyards, and a hill with the street's name on it.
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import type { GpSample } from '../../../../gp/types'
import { reach } from '../../land'
import { type Bag, hash, KIND } from '../../mesh'
import { flower } from '../../plants'
import { lathe } from '../../shapes'
import { Grove, type Stage } from '../../stage'
import { broadleaf, palm } from '../../town'
import { strokes, width } from './letters'
import { CHALK, GOLD, RED, ROYAL } from './palette'

const R = ROSEMARY

/** Dark green flames beside every villa. */
export function cypress(b: Bag, far: boolean, tall: number, seed: number) {
  const r = tall * 0.12
  b.kind = KIND.leaf
  b.phase = hash(seed)
  b.sway = 0.04
  lathe(
    b,
    (j) =>
      ['#2f6b3f', '#3a7a48', '#35733f', '#478a50'][(j + Math.floor(seed)) % 4],
    0,
    0.2,
    0,
    [
      [r * 0.5, 0],
      [r, tall * 0.18],
      [r * 0.96, tall * 0.42],
      [r * 0.7, tall * 0.68],
      [r * 0.34, tall * 0.88],
      [0, tall],
    ],
    far ? 5 : 8,
    seed,
  )
  b.sway = 0
  b.kind = KIND.wood
  b.tube('#7a5136', 0, -0.6, 0, 0.3, 0, 0.8, 0, 0.3, 5, false)
  b.kind = KIND.plain
  b.phase = 0
}

const KINDS = {
  palm: (b: Bag, far: boolean, k: number) =>
    palm(b, far, 12 + hash(k * 3) * 6, k),
  date: (b: Bag, far: boolean, k: number) =>
    palm(b, far, 7 + hash(k * 3) * 3, k, 1.6),
  orange: (b: Bag, far: boolean, k: number) =>
    broadleaf(
      b,
      far,
      6 + hash(k * 3) * 2,
      k,
      ['#3f8a3c', '#62ad45'],
      '#ff9a2e',
    ),
  lemon: (b: Bag, far: boolean, k: number) =>
    broadleaf(
      b,
      far,
      6 + hash(k * 3) * 2,
      k,
      ['#4f9a3c', '#86c455'],
      '#ffe04a',
    ),
  plum: (b: Bag, far: boolean, k: number) =>
    broadleaf(b, far, 9 + hash(k * 3) * 3, k, ['#8d6bd0', '#b08cf0']),
  oak: (b: Bag, far: boolean, k: number) =>
    broadleaf(b, far, 11 + hash(k * 3) * 6, k, ['#4a8038', '#7fae4a']),
  gum: (b: Bag, far: boolean, k: number) =>
    broadleaf(b, far, 15 + hash(k * 3) * 7, k, ['#5f9a62', '#94c28a']),
  cypress: (b: Bag, far: boolean, k: number) =>
    cypress(b, far, 10 + hash(k * 3) * 6, k),
}
type Tree = keyof typeof KINDS

/** Which trees belong where. */
function mix(s: number, k: number): Tree {
  const of = (list: Tree[]) => list[Math.floor(hash(k * 4.3) * list.length)]
  if (s < 250) return of(['palm', 'orange', 'plum', 'cypress', 'lemon', 'date'])
  if (s < 640) return of(['gum', 'cypress', 'palm', 'gum', 'oak'])
  if (s < 830) return of(['oak', 'cypress', 'oak', 'orange'])
  if (s < 1030) return of(['gum', 'oak', 'gum'])
  return of(['orange', 'cypress', 'lemon', 'palm', 'plum'])
}

/** Places that stay clear: buildings, stands, signs and views. */
const CLEAR = [
  [106, -30, 15],
  [129, -29, 15],
  [176, -27, 15],
  [226, -29, 15],
  [156, 39, 15],
  [184, 41, 15],
  [212, 41, 15],
  [240, 38, 15],
  [203, -20, 11],
  [151, -14, 9],
  [941, -20, 9],
  [941, 26, 9],
  [1150, -17, 9],
  [1190, -15, 9],
  [1196, 15, 9],
].map(([s, lat, r]) => ({ s, lat, r }))

const inside = (x: number, z: number, [x0, z0, x1, z1]: readonly number[]) =>
  x > x0 && x < x1 && z > z0 && z < z1
/** Ground that is not for trees: [x0, z0, x1, z1]. */
const OPEN = [
  [-50, -66, 48, 52], // the house
  [138, -178, 302, -100], // the pitch and its stands
  [196, -300, 346, -150], // the ballpark
  [200, -120, 276, -60], // over the drain
  [-56, -262, 68, -196], // the letters
  [262, -70, 336, 40], // vineyards
  [112, -84, 200, 6],
] as const

/** Grass would drown in there. */
function inPool(land: Stage['land'], x: number, z: number) {
  const { p } = land.nearest(x, z)
  const lat = -((x - p.x) * p.nx + (z - p.z) * p.nz)
  return p.s > R.pool[0] - 3 && p.s < R.pool[1] + 3 && lat > -9.6 && lat < 6.6
}

/** Rows of vines on posts, from the north to the south of a field. */
function* vineyard(
  stage: Stage,
  [x0, z0, x1, z1]: readonly number[],
  gap: number,
): Generator<string, void> {
  const { land } = stage
  for (let x = x0, r = 0; x < x1; x += gap, r++) {
    if (r % 4 === 3) yield 'vines'
    for (let z = z0; z < z1; z += 7) {
      const y = land.height(x, z)
      const end = land.height(x, z + 7)
      const hit = land.nearest(x, z + 3)
      if (hit.d < 9) continue
      const tilt = Math.atan2(y - end, 7)
      const k = r * 13 + z
      for (const [level, b] of stage.plot.at(hit.p.s).entries()) {
        b.place(x, (y + end) / 2, z + 3.5, 0, 1, tilt)
        b.kind = KIND.leaf
        b.sway = 0.015
        b.phase = hash(k)
        b.box(hash(k) < 0.5 ? '#5f9a35' : '#6fae40', 0, 1.5, 0, 1.5, 1.4, 7.1)
        if (!level) {
          // Grapes can only be told from close by.
          const close = hit.d < 26
          const n = close ? 3 : 1
          for (let i = 0; i < n; i++)
            b.lump(
              '#86c04a',
              (hash(k + i) - 0.5) * 0.7,
              2.2,
              close ? -2.4 + i * 2.4 : 0,
              0.85,
              0.6,
              close ? 1.3 : 3,
              k + i,
            )
          b.kind = KIND.plain
          for (let i = 0; close && i < 2; i++)
            for (const m of [-1, 1])
              b.box('#7a3fa0', m * 0.78, 0.8, -1.8 + i * 3.4, 0.4, 0.7, 0.5)
        }
        b.sway = 0
        b.kind = KIND.wood
        b.box('#8a6a48', 0, 0.8, -3.4, 0.2, 2.6, 0.2)
        b.kind = KIND.plain
        b.phase = 0
        b.home()
      }
    }
  }
}

/** ROSEMARY ROW, in toy blocks as tall as houses. */
function hill(stage: Stage) {
  const { land } = stage
  const cell = 1.6
  const text = 'ROSEMARY ROW'
  const left = (-width(text) * cell) / 2
  const z = -222
  const block = (letter: number) => {
    const x = left + (letter * 6 + 2.5) * cell
    return {
      x,
      // Clear of the roofs, and none too straight.
      y: Math.max(land.height(x, z), 34) + hash(letter * 7) * 1.6,
      lean: (hash(letter * 3) - 0.5) * 0.16,
    }
  }
  const [near, far] = stage.plot.at(84)
  ;[...text].forEach((c, letter) => {
    if (c === ' ') return
    const { x, y, lean } = block(letter)
    const paint = [ROYAL, RED, '#1f8f4e', '#7a4fc4'][letter % 4]
    for (const b of [near, far]) {
      b.box(paint, x, y + 4, z - 2, 8.9, 9.4, 3.4, { z: lean })
      b.box(GOLD, x, y + 4, z - 2.3, 9.5, 10, 3.2, { z: lean })
    }
    for (const side of [-3, 3])
      near.tube(
        '#8a6a48',
        x + side,
        land.height(x + side, z) - 1,
        z - 2,
        0.3,
        x + side,
        y,
        z - 2,
        0.3,
        4,
      )
  })
  strokes(text, (col, row, run, letter) => {
    const { x, y, lean } = block(letter)
    // Each stroke turns with its block, about the middle of it.
    const dx = (col - letter * 6 + run / 2 - 2.5) * cell
    const dy = (2 - row) * cell
    const [cos, sin] = [Math.cos(lean), Math.sin(lean)]
    for (const b of [near, far]) {
      // Bright enough for the haze of the evening, and lit at night.
      b.glow = 0.4
      b.box(
        CHALK,
        x + dx * cos - dy * sin,
        y + 4 + dx * sin + dy * cos,
        z - 0.2,
        run * cell + 0.04,
        cell + 0.04,
        0.6,
        { z: lean },
      )
      b.glow = 0
    }
  })
  for (const x of [-38, 0, 38]) stage.lamps.add(x, 41, -212, '#ffdca0', 26, 2)
}

export function* plant(stage: Stage): Generator<string, void> {
  const { plot, land } = stage
  Object.assign(plot.turf, {
    density: 0.85,
    height: 1,
    tip: '#c4e86a',
    flowers: ['#ffffff', '#ffe25a', '#ff9ecb', '#a99bf0'],
    bare: (x: number, z: number) =>
      inside(x, z, [146, -162, 274, -117]) ||
      inside(x, z, [210, -100, 266, -80]) ||
      (inside(x, z, [-14, 66, 40, 124]) && inPool(land, x, z)),
  })
  const grove = new Grove(stage, CLEAR)
  const tree = (x: number, z: number, seed: number, close: boolean) => {
    if (OPEN.some((o) => inside(x, z, o))) return
    const y = land.height(x, z)
    if (y < 0.4) return
    const hit = land.nearest(x, z)
    const { s } = hit.p
    // Nobody comes near the trees on the hills.
    const plain = !close && hit.d > 24
    const kind = mix(s, seed)
    land.cast(x, z, 4, 6, 0.4)
    grove.take(x, z)
    plot.at(s).forEach((b, level) => {
      if (level && !close && hash(seed * 9.1) < 0.3) return
      b.place(x, y, z, hash(seed) * 6)
      KINDS[kind](b, level === 1 || plain, seed)
      b.home()
      b.kind = KIND.plain
      b.sway = b.phase = 0
    })
  }
  let seed = 1
  const avenue = (s0: number, s1: number) => ({
    density(p: GpSample) {
      if (p.s < s0 || p.s >= s1) return 0
      if (p.s > 640 && p.s < 750) return 0
      return p.s > 826 && p.s < 1030 ? 0.3 : 0.62
    },
    out: (p: GpSample, _side: number, k: number) =>
      p.s > 1126
        ? 13 + hash(k * 3) * 5
        : p.s > 750 && p.s < 830
          ? 9 + hash(k * 3) * 9
          : 7 + hash(k * 3) * 10,
    tree: (x: number, z: number, k: number) => tree(x, z, k, true),
    gap: 5,
    seed,
  })
  for (const [s0, s1] of [
    [R.steps + 10, 380],
    [380, 640],
    [640, 890],
    [890, 1020],
    [1020, R.patio],
  ]) {
    seed = grove.line(avenue(s0, s1))
    yield 'avenue'
  }
  // In parts: every tree looks for a free place, and that takes a while.
  for (let part = 0; part < 5; part++) {
    seed = grove.wood({
      count: Math.round((stage.caps.woods * stage.caps.trees) / 5),
      meadow: 0.35,
      seed,
      near: 14,
      far: 90,
      gap: 6,
      skip: (x, z) => OPEN.some((o) => inside(x, z, o)),
      tree: (x, z, k) => tree(x, z, k, false),
    })
    yield 'wood'
  }
  // A row of cypresses behind the ballpark.
  for (let i = 0; i < 26; i++) {
    const [x, z] = i < 14 ? [214 + i * 9, -298] : [348, -290 + (i - 14) * 12]
    const y = land.height(x, z)
    plot.at(i < 14 ? 540 : 470).forEach((b, level) => {
      b.place(x, y, z)
      cypress(b, level === 1, 15 + hash(i) * 6, i)
      b.home()
      b.phase = 0
    })
  }
  yield 'cypresses'
  yield* vineyard(stage, [264, -66, 334, 36], 6.4)
  yield* vineyard(stage, [116, -82, 198, 2], 6.4)
  yield* vineyard(stage, [92, 184, 170, 232], 6.4)
  yield 'vines'
  hill(stage)
  yield 'hill'
  // Flowers at the foot of fences.
  for (const p of stage.track.samples) {
    if (p.i % 3 || p.level < 0 || p.s < 86 || p.s > R.patio - 8) continue
    if (p.s > 246 && p.s < 830) continue
    for (const side of [-1, 1]) {
      if (hash(p.i * 3 + side) > 0.55 * stage.caps.plants) continue
      const at = stage.site(p.s, side * (reach(p, side) + 1.2 + hash(p.i) * 2))
      stage.close(at, (b) => flower(b, p.i + side), 1.3)
    }
  }
  void seed
}
