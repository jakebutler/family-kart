import type { Bag } from '../../mesh'
import { hash, KIND } from '../../mesh'
import { figure, person } from '../../people'
import { joint } from '../../rig'
import { ball, hoop, lathe, pipe } from '../../shapes'
import { loft, type P3 } from './bay'
import { CREAM, DUSK, GOLD, PAPER } from './palette'
import { tinyCat } from './storeys'

// The cable car. It looks along -z, and +x is its right.

const WINE = '#8f1f2e'
const DARK = '#5b1420'
const BRASS = '#e0b04a'
const OAK = '#b9783c'

/** The way round a car seen from above, with rounded ends. */
function around(w: number, z0: number, z1: number, r: number, n: number) {
  const out: [number, number][] = []
  for (const [cx, cz, a0] of [
    [w - r, z0 + r, -Math.PI / 2],
    [w - r, z1 - r, 0],
    [-w + r, z1 - r, Math.PI / 2],
    [-w + r, z0 + r, Math.PI],
  ])
    for (let k = 0; k <= n; k++) {
      const a = a0 + (k / n) * (Math.PI / 2)
      out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r])
    }
  return out
}

/** Panels, sills and roofs: one outline after another, from below. */
function shell(
  b: Bag,
  far: boolean,
  rows: readonly (readonly [
    y: number,
    w: number,
    z0: number,
    z1: number,
    r: number,
    c: string,
  ])[],
) {
  const n = far ? 2 : 6
  loft(
    b,
    (i) => rows[i][5],
    rows.map(([y, w, z0, z1, r]) =>
      around(w, z0, z1, r, n).map(([x, z]): P3 => [x, y, z]),
    ),
  )
}

export function cableCar(far: boolean) {
  const n = far ? 8 : 20
  const root = joint(null, 0, 0, 0, (b) => {
    // Under the floor: wheels, springs and the grip on the cable.
    b.kind = KIND.steel
    b.box(DUSK, 0, 0.5, 0, 1.9, 0.36, 7.2)
    for (const z of [-2.6, -1.7, 1.7, 2.6])
      for (const s of [-1, 1])
        hoop(b, '#3a3d4a', s * 0.95, 0.42, z, 0.42, 0.42, 0.16, n)
    b.kind = KIND.planks
    b.box(OAK, 0, 0.84, 0, 2.5, 0.12, 8)
    // Running boards, worn by a hundred years of shoes.
    for (const s of [-1, 1]) {
      b.box('#a5682f', s * 1.42, 0.66, -0.4, 0.46, 0.08, 6.6)
      b.kind = KIND.steel
      b.box(BRASS, s * 1.66, 0.67, -0.4, 0.05, 0.12, 6.6)
      b.kind = KIND.planks
    }
    // The closed half behind.
    b.kind = KIND.gloss
    shell(b, far, [
      [0.78, 1.3, 0.1, 4.05, 0.34, DARK],
      [0.92, 1.3, 0.1, 4.05, 0.34, WINE],
      [1.14, 1.32, 0.08, 4.07, 0.35, WINE],
      [1.16, 1.33, 0.07, 4.08, 0.35, BRASS],
      [1.22, 1.33, 0.07, 4.08, 0.35, CREAM],
      [1.62, 1.33, 0.07, 4.08, 0.35, BRASS],
      [1.68, 1.33, 0.07, 4.08, 0.35, WINE],
      [1.86, 1.34, 0.06, 4.09, 0.35, OAK],
      [1.94, 1.37, 0.03, 4.12, 0.35, OAK],
      [1.95, 1.28, 0.12, 4.03, 0.32, OAK],
    ])
    b.kind = KIND.glass
    b.glow = 0.4
    shell(b, far, [
      [1.94, 1.25, 0.15, 4, 0.32, '#ffe6ac'],
      [3.12, 1.25, 0.15, 4, 0.32, '#ffe6ac'],
    ])
    b.glow = 0
    // Posts, and arches between them.
    b.kind = KIND.gloss
    const posts = far ? [0.3, 3.9] : [0.34, 1.23, 2.12, 3.01, 3.9]
    for (const s of [-1, 1])
      posts.forEach((z, i) => {
        b.box(WINE, s * 1.28, 2.5, z, 0.1, 1.3, 0.13)
        if (far || !i) return
        pipe(
          b,
          WINE,
          Array.from({ length: 9 }, (_, k): P3 => {
            const a = (k / 8) * Math.PI
            return [
              s * 1.28,
              2.72 + Math.sin(a) * 0.3,
              z - 0.445 + Math.cos(a) * 0.42,
            ]
          }),
          0.06,
          6,
        )
      })
    if (!far)
      for (const x of [-0.44, 0.44]) b.box(WINE, x, 2.5, 4.05, 0.1, 1.3, 0.1)
    b.box(WINE, 0, 3.12, 2.08, 2.62, 0.22, 4.06)

    // The open half in front, with benches that look out over the street.
    shell(b, far, [
      [0.78, 1.18, -4.06, -3.66, 0.18, DARK],
      [1.1, 1.2, -4.08, -3.66, 0.2, BRASS],
      [1.16, 1.2, -4.08, -3.66, 0.2, CREAM],
      [1.66, 1.2, -4.08, -3.66, 0.2, BRASS],
      [1.72, 1.2, -4.08, -3.66, 0.2, WINE],
      [1.98, 1.22, -4.1, -3.64, 0.2, OAK],
      [2.04, 1.1, -4, -3.74, 0.12, OAK],
    ])
    b.kind = KIND.wood
    for (const s of [-1, 1])
      for (let k = 0; k < (far ? 1 : 4); k++) {
        b.box(
          OAK,
          s * (0.4 + k * 0.15),
          1.34,
          -1.7,
          far ? 0.7 : 0.12,
          0.06,
          3.2,
        )
        b.box(OAK, s * 0.27, 1.54 + k * 0.15, -1.7, 0.06, 0.12, 3.2)
      }
    b.kind = KIND.steel
    for (const s of [-1, 1])
      for (const z of far ? [-3.6] : [-3.6, -2.6, -1.5, -0.4]) {
        b.tube(BRASS, s * 1.3, 0.84, z, 0.045, s * 1.3, 3.2, z, 0.045, 8)
        if (!far) ball(b, BRASS, s * 1.3, 2, z, 0.075, 0.05, 10, 6)
      }
    // A curved roof with a raised row of small windows.
    b.kind = KIND.gloss
    shell(b, far, [
      [3.2, 1.36, -4.24, 4.24, 0.5, CREAM],
      [3.22, 1.56, -4.42, 4.42, 0.6, CREAM],
      [3.3, 1.58, -4.44, 4.44, 0.6, BRASS],
      [3.36, 1.56, -4.42, 4.42, 0.6, WINE],
      [3.46, 1.4, -4.24, 4.24, 0.56, WINE],
      [3.55, 0.86, -3.4, 3.8, 0.4, WINE],
      [3.56, 0.8, -3.3, 3.7, 0.36, WINE],
    ])
    b.kind = KIND.glass
    b.glow = 0.5
    shell(b, far, [
      [3.54, 0.76, -3.2, 3.6, 0.3, '#ffe6ac'],
      [3.82, 0.76, -3.2, 3.6, 0.3, '#ffe6ac'],
    ])
    b.glow = 0
    b.kind = KIND.gloss
    if (!far)
      for (let z = -3; z < 3.6; z += 0.72)
        for (const s of [-1, 1]) b.box(WINE, s * 0.77, 3.68, z, 0.06, 0.3, 0.1)
    shell(b, far, [
      [3.8, 0.8, -3.3, 3.7, 0.34, WINE],
      [3.82, 1, -3.5, 3.9, 0.44, BRASS],
      [3.88, 0.98, -3.48, 3.88, 0.44, DARK],
      [3.99, 0.6, -2.9, 3.3, 0.4, DARK],
      [4.02, 0.05, -2.2, 2.6, 0.05, DARK],
    ])
    // The number, the lamp and its brass ring.
    b.kind = KIND.steel
    b.tube(BRASS, 0, 1.46, -4.04, 0.36, 0, 1.46, -4.3, 0.33, n)
    b.kind = KIND.plain
    b.glow = 1
    b.tube('#fff3c8', 0, 1.46, -4.28, 0.27, 0, 1.46, -4.33, 0.22, n)
    b.box('#ffdf9a', 0, 3.02, -4.1, 1.5, 0.3, 0.06)
    for (const s of [-1, 1])
      ball(b, '#ff3b2f', s * 0.9, 1.2, 4.1, 0.1, 0.1, 10, 6)
    b.glow = 0
    b.kind = KIND.gloss
    b.box(WINE, 0, 3.02, -4.06, 1.7, 0.44, 0.08)
    if (far) return
    // The gripman leans on his lever. He has never been late.
    figure(b, {
      x: 0,
      y: 0.88,
      z: -0.5,
      turn: Math.PI,
      seed: 5,
      hat: 'cap',
      hair: '#26386a',
      top: '#26386a',
      pants: '#2d3448',
      shirt: 'uniform',
      sleeves: 'long',
      beard: true,
      belly: 1.25,
      hands: [
        [-0.12, 1.2, 0.42],
        [-0.2, 1.05, 0.42],
      ],
    })
    b.kind = KIND.steel
    b.tube('#5a6070', 0.2, 0.9, -1.15, 0.05, 0.16, 2.25, -0.9, 0.04, 8)
    ball(b, BRASS, 0.16, 2.28, -0.9, 0.08, 0.08, 10, 6)
    b.kind = KIND.plain
    // Passengers sit back to back.
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        person(b, i * 7 + s * 3 + 40, {
          x: s * 0.56,
          y: 1.37,
          z: -2.9 + i * 1.05,
          turn: (s * Math.PI) / 2,
          sits: true,
        })
    // Somebody always sleeps on the roof.
    tinyCat(b, false, 0.1, 4.02, 1.6, 0.34, '#ffb76a')
    void hash
    void lathe
    void PAPER
  })
  joint(root, 0, 4.2, -2.6, (b) => {
    b.kind = KIND.steel
    lathe(
      b,
      GOLD,
      0,
      -0.12,
      0,
      [
        [0.3, 0],
        [0.27, 0.05],
        [0.2, 0.2],
        [0.15, 0.32],
        [0, 0.36],
      ],
      n,
    )
    ball(b, '#3a3d4a', 0, -0.14, 0, 0.07, 0.07, 8, 5)
    b.kind = KIND.plain
  }).name = 'bell'
  // Those who hang on outside, one hand on a pole.
  for (const s of [-1, 1])
    joint(root, s * 1.46, 0.95, 0, (b) => {
      for (let i = 0; i < (far ? 1 : 3); i++)
        figure(b, {
          x: 0,
          y: -0.25,
          z: -3.1 + i * 1.1,
          turn: (s * Math.PI) / 2 - s * 0.5,
          seed: i * 5 + s * 2 + 11,
          cut: (['short', 'long', 'tail'] as const)[(i + (s > 0 ? 1 : 0)) % 3],
          shirt: (['stripes', 'plain', 'yoke'] as const)[i],
          legs: (['long', 'shorts', 'skirt'] as const)[(i + 1) % 3],
          hands: s > 0 ? [null, [-0.3, 1.72, 0.05]] : [[0.3, 1.72, 0.05], null],
          glasses: i === 1,
        })
    }).name = s < 0 ? 'left' : 'right'
  return root
}
