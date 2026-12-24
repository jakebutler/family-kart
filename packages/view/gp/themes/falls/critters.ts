// The small ones: squirrels with pinecones, salmon on their way home, and the
// eagle who has caught one of them.
import * as T from 'three'
import type { GpHazardPose } from '../../../../gp/types'
import { blend, brows, egg, jaw, orbs, pill, twin } from '../../../cast/anatomy'
import { pelt, snout } from '../../../cast/breed'
import {
  chain,
  type Clay,
  type Hue,
  limb,
  mix,
  mold,
  type Rib,
  rise,
  split,
  type Triple,
} from '../../../cast/clay'
import { ear } from '../../../cast/figure'
import { MAT } from '../../../cast/mats'
import type { Frame } from '../../theme'
import {
  creature,
  enliven,
  frame,
  glide,
  lerp,
  shag,
  stir,
  Trail,
  wave,
} from './beast'

// ---- Pinecones ------------------------------------------------------------

/** Scales in the spirals that real ones have, open and tipped with light. */
function cone(c: Clay, seed: number) {
  const p = c.as(MAT.wood, 0.25)
  p.ball('#4a2c1a', 0, 0, 0, 0.42, 0.56, 0.42)
  const n = 58
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n
    const y = 0.56 - u * 1.12
    const r = 0.44 * Math.sqrt(Math.max(0.05, 1 - (y / 0.68) ** 2))
    const a = i * 2.39996 + seed
    const [x, z] = [Math.cos(a), Math.sin(a)]
    const long = 0.2 + 0.1 * Math.sin(u * Math.PI)
    const up = lerp(0.75, -0.35, u)
    const at = (k: number, rise = 0): Triple => [
      x * (r * 0.8 + k * long),
      y + k * long * up + rise,
      z * (r * 0.8 + k * long),
    ]
    p.skin(
      (v) => mix('#6b3f22', v > 0.75 ? '#d9a86a' : '#9a6234', v),
      [
        [...at(0), 0.05, 0.03],
        [...at(0.7), 0.125, 0.035],
        [...at(1.1, 0.02), 0.075, 0.03],
        [...at(1.2, 0.03), 0, 0],
      ],
      { steps: 3, sides: 6, across: [-z, 0, x] },
    )
  }
  p.rod('#5a3a22', [0, 0.5, 0], [0.05, 0.86, 0], 0.09, 0.06, 7)
  // One needle always comes along.
  for (let i = 0; i < 3; i++)
    c.as(MAT.plain, 0.3).rod(
      '#4f8a3c',
      [0.05, 0.74, 0],
      [0.3 - i * 0.24, 1.06, 0.2 - i * 0.16],
      0.018,
      0.004,
      4,
    )
}

export const cones = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    for (let i = 0; i < 3; i++)
      limb(limb(root, 0, 0, 0), 0, 0.6, 0, (c) => cone(c, i))
    return root
  })

// ---- Squirrels --------------------------------------------------------------

const REDS = [
  { back: '#c4622e', dark: '#7d3518', belly: '#fbe8cc' },
  { back: '#8d8f9c', dark: '#565867', belly: '#f6f2ea' },
  { back: '#5b3a2a', dark: '#33201a', belly: '#e2b98a' },
] as const

type Pitcher = {
  f: ReturnType<typeof frame>
  arms: { s: number; bones: T.Group[] }[]
  legs: T.Group[]
  tail: T.Group[]
  wind: Trail
  glee: Trail
}

function squirrel(root: T.Object3D, nth: number) {
  const { back, dark, belly } = REDS[nth]
  const spot = limb(root, 0, 0, 0)
  spot.scale.setScalar(1.55)
  const f = frame(spot, [0, 0.26, 0], [0.62, -0.06])
  mold(f.torso, (c) => {
    pelt(c, 0.03).sculpt(
      (x, y, z) => {
        const front = 1 - Math.hypot(x / 0.2, (y - 0.26) / 0.34)
        return split(
          mix(back, dark, rise(0.1, 0.35, z) * 0.6),
          belly,
          z < 0 ? front * 6 : -1,
        )
      },
      blend(
        0.14,
        egg(0, 0.14, 0.03, 0.31, 0.28, 0.29),
        egg(0, 0.46, -0.02, 0.22, 0.24, 0.2),
      ),
      [0, 0.26, 0],
      0.8,
      { fine: 1.3 },
    )
  })
  mold(f.head, (c) => {
    pelt(c, 0.022).sculpt(
      (x, y, z) => {
        const a = Math.abs(x)
        const cheek = 1 - Math.hypot((a - 0.12) / 0.14, (y - 0.08) / 0.12)
        const ring = 1 - Math.hypot((a - 0.15) / 0.1, (y - 0.25) / 0.11)
        return split(
          mix(back, dark, rise(0.35, 0.55, y) * 0.5),
          belly,
          z < -0.08 ? Math.max(cheek, ring) * 7 : -1,
        )
      },
      blend(
        0.1,
        egg(0, 0.24, 0, 0.27, 0.25, 0.26),
        // Cheeks full of supplies.
        twin(egg(0.15, 0.1, -0.12, 0.15, 0.13, 0.15)),
        egg(0, 0.13, -0.24, 0.1, 0.08, 0.1),
      ),
      [0, 0.2, 0],
      0.62,
      { fine: 1.5 },
    )
    snout(c, '#33201a', 0, 0.175, -0.335, 0.036, 0.85)
    c.as(MAT.skin, 0.4).ball('#5a1a24', 0, 0.06, -0.24, 0.07, 0.05, 0.07)
    for (const s of [1, -1])
      c.as(MAT.skin, 0.9).soft(
        '#fffdf2',
        s * 0.026,
        0.06,
        -0.315,
        0.05,
        0.085,
        0.024,
        0.01,
      )
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++)
        c.as(MAT.plain, 0.3).rod(
          '#2a1a14',
          [s * 0.1, 0.13 - i * 0.02, -0.29],
          [s * 0.38, 0.17 - i * 0.07, -0.26],
          0.004,
          0.002,
          4,
        )
  })
  jaw(
    f,
    [0, 0.05, -0.12],
    (c) => pelt(c, 0.015).ball(belly, 0, -0.01, -0.1, 0.075, 0.045, 0.1),
    0.5,
  )
  orbs(f, {
    at: [0.135, 0.255, -0.205],
    r: 0.072,
    size: [1, 1.18, 0.8],
    iris: '#2e1a10',
    big: 1.1,
    out: 0.42,
    lid: back,
    rim: '#1e100a',
    rest: 0.04,
  })
  brows(f, [0.13, 0.385, -0.21], 0.05, 0.018, dark, { tilt: -0.25 })
  for (const s of [1, -1]) {
    ear(f, s, {
      at: [0.16, 0.42, 0.04],
      tall: 0.2,
      wide: 0.075,
      lean: [0.22, 0.05, 0],
      back,
      inner: '#f2b8a0',
      hair: belly,
      round: 0.2,
      thick: 0.03,
      loose: 0.5,
      fur: 0.02,
    })
    // Tufts on their tips.
    mold(f.head, (c) => {
      for (let i = 0; i < 4; i++)
        c.as(MAT.fur, 0.25, 0, 0.7).skin(
          dark,
          [
            [s * 0.21, 0.58, 0.04, 0.02],
            [s * (0.22 + i * 0.012), 0.68, 0.04 + (i - 1.5) * 0.02, 0.016],
            [s * (0.23 + i * 0.024), 0.78, 0.05 + (i - 1.5) * 0.04, 0],
          ],
          { steps: 3, sides: 4 },
        )
    })
  }
  dress(f, nth)
  // The tail curls up behind and over, as tall as the rest of it.
  const tail = chain(
    f.root,
    [0, 0.02, 0.24],
    [
      [0, 0, 0],
      [0, 0.14, 0.3],
      [0, 0.52, 0.42],
      [0, 0.92, 0.3],
      [0, 1.14, 0.42],
    ],
    (c) => {
      const ribs: Rib[] = [
        [0, 0, -0.04, 0.09],
        [0, 0.12, 0.28, 0.2],
        [0, 0.5, 0.42, 0.27],
        [0, 0.88, 0.32, 0.25],
        [0, 1.1, 0.38, 0.17],
        [0, 1.18, 0.52, 0],
      ]
      const tone = (x: number, y: number, z: number): Hue =>
        mix(
          mix(dark, back, rise(0.32, 0.05, Math.abs(x) + z * 0.1)),
          belly,
          rise(0.17, 0.3, Math.abs(x)) * 0.55 + y * 0.1,
        )
      pelt(c, 0.085).skin((_u, _a, x, y, z) => tone(x, y, z), ribs, {
        steps: 12,
        sides: 14,
      })
    },
  ) as T.Group[]
  const arms = [1, -1].map((s) => ({
    s,
    bones: chain(
      f.torso,
      [0.19 * s, 0.5, -0.04],
      [
        [0, 0, 0],
        [0.1 * s, -0.24, -0.02],
        [0.06 * s, -0.46, -0.14],
      ],
      (c) => {
        pelt(c, 0.02).skin(
          back,
          [
            [-0.03 * s, 0.04, 0.01, 0.06],
            [0.02 * s, -0.02, 0, 0.085],
            [0.1 * s, -0.24, -0.02, 0.066],
            [0.06 * s, -0.45, -0.13, 0.05],
            [0.06 * s, -0.47, -0.14, 0],
          ],
          { steps: 9, sides: 10 },
        )
        for (let i = -1; i < 2; i++)
          c.as(MAT.skin, 0.4).rod(
            dark,
            [(0.06 + i * 0.024) * s, -0.45, -0.13],
            [(0.06 + i * 0.056) * s, -0.56, -0.19],
            0.022,
            0.014,
            6,
          )
      },
    ) as T.Group[],
  }))
  const legs = [1, -1].map((s) =>
    limb(f.root, 0.2 * s, 0.06, 0, (c) => {
      pelt(c, 0.025).sculpt(
        back,
        blend(
          0.06,
          egg(0.02 * s, 0, 0, 0.14, 0.2, 0.2),
          pill([0.03 * s, -0.25, 0.04], [0.04 * s, -0.27, -0.24], 0.06, 0.07),
        ),
        [0.02 * s, -0.1, 0],
        0.5,
      )
    }),
  )
  spot.userData.parts = {
    f,
    arms,
    legs,
    tail,
    wind: new Trail(),
    glee: new Trail(),
  } satisfies Pitcher
  enliven(spot, f)
}

/** The captain, the pilot and the one with the sweatband. */
function dress(f: ReturnType<typeof frame>, nth: number) {
  mold(f.head, (c) => {
    if (nth === 0) {
      // A cap made of an acorn's.
      const p = c.at(0, 0.44, 0.02, { x: -0.12 })
      p.as(MAT.wood, 0.3).dome('#8a5a2e', 0, 0, 0, 0.23, 0.16, 0.22)
      for (let i = 0; i < 26; i++) {
        const u = (i + 0.5) / 26
        const a = i * 2.4
        const r = Math.sin(u * 1.45)
        p.as(MAT.wood, 0.3).ball(
          '#a8733c',
          Math.cos(a) * r * 0.225,
          Math.cos(u * 1.45) * 0.158,
          Math.sin(a) * r * 0.215,
          0.034,
          0.024,
          0.034,
        )
      }
      p.as(MAT.wood, 0.3).rod(
        '#6e4424',
        [0, 0.15, 0],
        [0.03, 0.27, 0.02],
        0.024,
        0.018,
        6,
      )
    } else if (nth === 1) {
      // Goggles, pushed up. He has the hands for it.
      c.as(MAT.leather, 0.4).hoop('#5a3420', 0, 0.38, -0.01, 0.262, 0.02, {
        x: 0.35,
      })
      for (const s of [1, -1]) {
        const p = c.at(s * 0.1, 0.44, -0.2, { x: -0.75, y: -s * 0.35 })
        p.as(MAT.metal, 0.9).hoop('#d8a83a', 0, 0, 0, 0.076, 0.02, {
          x: Math.PI / 2,
        })
        p.as(MAT.glass, 0.9, 0, 0.5).ball(
          '#7fd0e8',
          0,
          0,
          0.01,
          0.07,
          0.07,
          0.026,
        )
      }
    } else
      c.as(MAT.knit, 0.2).hoop('#e8402f', 0, 0.37, 0, 0.258, 0.036, { x: 0.16 })
  })
  mold(f.torso, (c) => {
    if (nth !== 0) return
    c.as(MAT.knit, 0.2).hoop('#e8402f', 0, 0.6, -0.02, 0.17, 0.05, { x: 0.1 })
    c.as(MAT.knit, 0.2).skin(
      ['#e8402f', '#fff4dc', '#e8402f', '#fff4dc'],
      [
        [0.13, 0.56, -0.17, 0.05, 0.02],
        [0.17, 0.42, -0.24, 0.055, 0.018],
        [0.15, 0.24, -0.29, 0.06, 0.016],
      ],
      { steps: 6, sides: 8 },
    )
  })
}

export const pitchers = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    for (let i = 0; i < 3; i++) squirrel(root, i)
    return root
  })

/** How high above the rope its hands hold a cone. */
export const HELD = 2.55

/** Winds up on the cue, throws, and is very pleased with itself. */
export function pitch(o: T.Object3D, p: GpHazardPose, f: Frame, nth: number) {
  const { f: fig, arms, legs, tail, wind, glee } = o.userData.parts as Pitcher
  const { t, dt } = f
  const up = wind.to(+p.cue, dt, p.cue ? 9 : 22)
  const fun = glee.to(+p.active, dt, p.active ? 5 : 2)
  const shake = up * wave(t * 31) * 0.05
  const hop = Math.abs(wave(t * 8 + nth)) * fun
  const sway = wave(t * 1.4 + nth * 2) * 0.05
  fig.root.position.y = 0.26 - up * 0.05 + hop * 0.16
  fig.torso.rotation.set(
    -0.2 * up + 0.5 * fun * Math.exp(-fun * 3) + 0.06,
    shake,
    sway + shake,
  )
  fig.head.rotation.set(
    -0.1 + 0.42 * up * -1 + 0.12 * fun + 0.28,
    0.35 * wave(t * 0.9 + nth * 2) * (1 - up) * (1 - fun),
    0.14 * wave(t * 8 + nth) * fun,
  )
  for (const { s, bones } of arms) {
    // Overhead with both hands, then a clap of joy.
    const clap = fun * (0.5 + 0.5 * wave(t * 16))
    bones[0].rotation.set(
      up * 2.9 + fun * (1.2 + clap * 0.2) + 0.5 * (1 - up) * (1 - fun),
      0,
      s * (0.1 + up * 0.1 + fun * (0.55 - clap * 0.6)),
    )
    bones[1].rotation.set(0.4 + up * -0.35 + fun * 0.7, -s * 0.4 * fun, 0)
  }
  legs.forEach((leg, i) => {
    leg.rotation.x = -0.25 * hop * (i ? 1 : -1)
  })
  tail.forEach((joint, i) => {
    const flick = Math.max(0, wave(t * 1.7 + nth)) ** 6 * wave(t * 22 - i)
    joint.rotation.set(
      0.1 * wave(t * 2.2 - i * 0.7 + nth) +
        up * 0.12 -
        fun * 0.14 +
        flick * 0.12,
      0,
      0.13 * wave(t * 1.6 - i * 0.8 + nth) + 0.16 * fun * wave(t * 8 - i * 0.7),
    )
  })
  stir(o, t, {
    gape: up * 0.4 + fun * (0.5 + 0.4 * wave(t * 16)),
    joy: fun,
    squint: up,
  })
}

// ---- Salmon -----------------------------------------------------------------

type Swimmer = {
  f: ReturnType<typeof frame>
  spine: T.Group[]
  fins: T.Group[]
}

/** A sockeye in its wedding clothes: a red coat, a green head and a hooked jaw. */
function sockeye(root: T.Object3D, at: Triple, size: number, seed: number) {
  const spot = limb(root, ...at)
  const body = limb(spot, 0, 0, 0)
  body.scale.setScalar(size)
  const f = frame(body, [0, 0, 0], [0, -0.42])
  const RED = seed % 2 ? '#d8322a' : '#e4472e'
  const paint = (x: number, y: number, z: number) => {
    const spots = wave(x * 40 + z * 31) * wave(z * 37 + y * 23) > 0.72
    return mix(
      mix(RED, '#8f1a24', rise(0.08, 0.3, y) * 0.7),
      spots && y > 0.02 ? '#5a1220' : '#ff9a72',
      spots && y > 0.02 ? 0.8 : rise(-0.12, -0.32, y) * 0.8,
    )
  }
  // Its back has the hump that they grow on the way up.
  const spine = chain(
    f.torso,
    [0, 0, -0.34],
    [
      [0, 0, 0],
      [0, 0, 0.42],
      [0, 0, 0.82],
      [0, 0, 1.16],
      [0, 0, 1.6],
    ],
    (c) => {
      c.as(MAT.scale, 0.75).skin(
        (_u, _a, x, y, z) => paint(x, y, z),
        [
          [0, 0.0, -0.1, 0.17, 0.25],
          [0, 0.03, 0.1, 0.215, 0.34],
          [0, 0.04, 0.36, 0.2, 0.35],
          [0, 0.0, 0.72, 0.135, 0.24],
          [0, 0, 1.06, 0.065, 0.12],
          [0, 0, 1.2, 0.045, 0.12],
          [0, 0, 1.26, 0.0, 0.05],
        ],
        { steps: 16, sides: 16 },
      )
      const fin = (ribs: Rib[], tone = '#a8242a') =>
        c
          .as(MAT.scale, 0.5, 0, 0.3)
          .skin(
            (u, a) =>
              mix(tone, '#ff8a5a', 0.25 + 0.4 * u + 0.12 * wave(a * 24)),
            ribs,
            { steps: 6, sides: 10, across: [0, 0, 1] },
          )
      // Back, small back, belly, and the tail in two halves.
      fin([
        [0, 0.3, 0.3, 0.2, 0.026],
        [0, 0.46, 0.38, 0.16, 0.018],
        [0, 0.62, 0.52, 0.06, 0.006],
        [0, 0.64, 0.54, 0],
      ])
      fin([
        [0, 0.16, 0.86, 0.05, 0.018],
        [0, 0.26, 0.95, 0.03, 0.01],
        [0, 0.29, 0.99, 0],
      ])
      fin([
        [0, -0.16, 0.76, 0.12, 0.02],
        [0, -0.32, 0.86, 0.08, 0.012],
        [0, -0.42, 0.95, 0],
      ])
      for (const s of [1, -1])
        fin([
          [0, s * 0.02, 1.18, 0.09, 0.03],
          [0, s * 0.22, 1.4, 0.12, 0.016],
          [0, s * 0.42, 1.62, 0.05, 0.008],
          [0, s * 0.46, 1.68, 0],
        ])
    },
  ) as T.Group[]
  mold(f.head, (c) => {
    c.as(MAT.scale, 0.8, 0, 0.1).sculpt(
      (_x, y, z) =>
        mix(
          mix('#3f6e46', '#1f3f30', rise(0.02, 0.2, y)),
          '#dfe0a8',
          rise(-0.04, -0.16, y) * 0.7 + rise(-0.35, -0.5, z) * 0.2,
        ),
      blend(
        0.1,
        egg(0, 0.02, 0.08, 0.18, 0.25, 0.24),
        egg(0, 0.02, -0.14, 0.135, 0.16, 0.24),
        // The hook.
        pill([0, 0.02, -0.32], [0, -0.09, -0.45], 0.065, 0.035),
        twin(egg(0.12, 0.1, -0.1, 0.05, 0.06, 0.07)),
      ),
      [0, 0.02, -0.06],
      0.7,
      { fine: 1.4 },
    )
    c.as(MAT.skin, 0.5).ball('#4a1018', 0, -0.055, -0.2, 0.09, 0.05, 0.16)
    // Gills.
    for (const s of [1, -1])
      c.as(MAT.scale, 0.8).skin(
        '#2f5a3c',
        [
          [s * 0.165, 0.16, 0.16, 0.02, 0.02],
          [s * 0.2, 0, 0.24, 0.028, 0.028],
          [s * 0.14, -0.16, 0.14, 0.02, 0.02],
        ],
        { steps: 6, sides: 6 },
      )
  })
  jaw(
    f,
    [0, -0.06, 0.02],
    (c) => {
      c.as(MAT.scale, 0.75).sculpt(
        (_x, y) => mix('#dfe0a8', '#4f7a4c', rise(-0.1, 0, y)),
        blend(
          0.06,
          egg(0, -0.06, -0.12, 0.1, 0.06, 0.2),
          pill([0, -0.04, -0.28], [0, 0.05, -0.38], 0.05, 0.025),
        ),
        [0, -0.05, -0.16],
        0.5,
      )
      for (const s of [1, -1])
        for (let i = 0; i < 3; i++)
          c.as(MAT.skin, 0.9).ball(
            '#fff6e0',
            s * (0.05 + i * 0.012),
            0.0,
            -0.3 + i * 0.08,
            0.012,
            0.03,
            0.012,
          )
    },
    0.7,
  )
  orbs(f, {
    at: [0.125, 0.1, -0.13],
    r: 0.07,
    size: [0.9, 1, 1],
    iris: '#ffc02e',
    white: '#fff8e6',
    big: 0.72,
    out: 0.95,
    lid: '#2f5a3c',
    rim: '#122018',
    rest: 0.1,
    skin: (c) => c.as(MAT.scale, 0.7),
  })
  const fins = [1, -1].map((s) =>
    limb(f.torso, 0.17 * s, -0.12, -0.18, (c) =>
      c.as(MAT.scale, 0.5, 0, 0.3).skin(
        (u, a) =>
          mix('#a8242a', '#ff8a5a', 0.2 + 0.5 * u + 0.12 * wave(a * 24)),
        [
          [0, 0, 0, 0.07, 0.025],
          [0.16 * s, -0.08, 0.1, 0.1, 0.016],
          [0.3 * s, -0.14, 0.24, 0.05, 0.008],
          [0.33 * s, -0.15, 0.27, 0],
        ],
        { steps: 5, sides: 8, across: [0, 0, 1] },
      ),
    ),
  )
  spot.userData.parts = { f, spine, fins } satisfies Swimmer
  enliven(spot, f)
}

const SCHOOL: [Triple, number][] = [
  [[-0.25, 0.1, -1.1], 1.15],
  [[0.75, -0.42, -0.2], 0.95],
  [[-0.9, 0.5, 0.5], 0.85],
  [[0.2, 0.65, 1.1], 1],
  [[-0.35, -0.65, 1.3], 0.8],
]
export const school = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    SCHOOL.forEach(([at, size], i) => sockeye(root, at, size, i))
    return root
  })

/** Waves run down their bodies, and quicker the harder they push. */
export function swim(o: T.Object3D, f: Frame, nth: number, push = 1) {
  const { f: fig, spine, fins } = o.userData.parts as Swimmer
  const { t } = f
  const a = t * (8 + 4 * push) + nth * 1.4
  fig.root.rotation.set(
    0.08 * wave(t * 2.1 + nth),
    0.13 * wave(a),
    0.12 * wave(t * 1.7 + nth),
  )
  fig.head.rotation.y = 0.12 * wave(a + 0.9)
  spine.forEach((joint, i) => {
    joint.rotation.y = (0.08 + i * 0.13) * wave(a - 0.6 - i * 0.85)
  })
  fins.forEach((fin, i) => {
    fin.rotation.z = (i ? -1 : 1) * (0.2 + 0.3 * wave(t * 6 + nth))
  })
  stir(o, t, {
    gape: 0.3 + 0.35 * wave(t * 5 + nth * 2),
    joy: 0,
    squint: 0.3 * push,
  })
}

// ---- Eagle --------------------------------------------------------------------

type Wing = { s: number; bones: T.Group[] }
type Eagle = {
  f: ReturnType<typeof frame>
  wings: Wing[]
  tail: T.Group
  legs: T.Group
  catch: T.Object3D
  dive: Trail
}

/** One long feather with a pale shaft. */
function plume(
  c: Clay,
  tone: Hue,
  from: Triple,
  way: Triple,
  long: number,
  wide: number,
  across: Triple,
) {
  const at = (k: number, sag = 0): Triple => [
    from[0] + way[0] * long * k,
    from[1] + way[1] * long * k - sag,
    from[2] + way[2] * long * k,
  ]
  c.as(MAT.feather, 0.3).skin(
    (u) => mix(tone, '#1c120c', u * 0.55),
    [
      [...at(0), wide * 0.5, 0.02],
      [...at(0.45, long * 0.01), wide, 0.016],
      [...at(0.88, long * 0.05), wide * 0.72, 0.012],
      [...at(1, long * 0.07), 0, 0],
    ],
    { steps: 4, sides: 6, across, flat: true },
  )
}

export const eagle = (far: boolean) =>
  creature(far, () => {
    const root = new T.Group()
    const f = frame(root, [0, 0, 0], [0.2, -0.78])
    mold(f.torso, (c) => {
      const form = blend(
        0.2,
        egg(0, 0.02, 0, 0.4, 0.38, 0.78),
        egg(0, 0.14, -0.6, 0.26, 0.27, 0.34),
      )
      const tone = (_x: number, y: number, z: number): Hue =>
        mix(
          mix('#5a3a24', '#3a2417', rise(-0.1, 0.3, y)),
          '#fffaf0',
          rise(-0.66, -0.76, z + 0.03 * wave(y * 40)),
        )
      c.as(MAT.feather, 0.3).sculpt(tone, form, [0, 0.05, -0.1], 1.1)
      shag(c, tone, form, [0, 0.05, -0.1], 1.1, {
        n: 210,
        long: 0.24,
        wide: 0.062,
        fall: [0, -0.1, 1],
        lift: 0.12,
      })
    })
    const skull = blend(
      0.1,
      egg(0, 0.06, -0.02, 0.24, 0.23, 0.27),
      twin(egg(0.12, 0.15, -0.16, 0.09, 0.05, 0.11)),
    )
    mold(f.head, (c) => {
      c.as(MAT.feather, 0.3).sculpt('#fffdf6', skull, [0, 0.05, 0], 0.5, {
        fine: 1.3,
      })
      shag(c, '#fff8ea', skull, [0, 0.05, 0], 0.5, {
        n: 120,
        long: 0.2,
        wide: 0.04,
        fall: [0, 0, 1],
        lift: 0.3,
        where: (_x, _y, z) => (z > -0.12 ? 1 : 0),
      })
      // The hook of its beak.
      c.as(MAT.skin, 0.7).skin(
        (u) => mix('#ffb92e', '#f08a1e', u),
        [
          [0, 0.05, -0.16, 0.125, 0.12],
          [0, 0.06, -0.32, 0.1, 0.1],
          [0, 0.02, -0.46, 0.062, 0.07],
          [0, -0.1, -0.53, 0.026, 0.03],
          [0, -0.17, -0.52, 0],
        ],
        { steps: 9, sides: 10 },
      )
      c.as(MAT.skin, 0.5).ball('#7a1f1c', 0, -0.03, -0.24, 0.07, 0.035, 0.12)
    })
    jaw(
      f,
      [0, -0.03, -0.1],
      (c) =>
        c.as(MAT.skin, 0.6).skin(
          '#f29a22',
          [
            [0, -0.03, -0.04, 0.09, 0.03],
            [0, -0.035, -0.2, 0.066, 0.03],
            [0, -0.03, -0.32, 0.02, 0.014],
            [0, -0.03, -0.34, 0],
          ],
          { steps: 5, sides: 8 },
        ),
      0.8,
    )
    orbs(f, {
      at: [0.165, 0.085, -0.155],
      r: 0.066,
      size: [0.9, 1, 1],
      iris: '#ffd21e',
      big: 0.9,
      out: 0.62,
      lid: '#f4e6cc',
      rim: '#241812',
      rest: 0.22,
    })
    brows(f, [0.165, 0.165, -0.2], 0.09, 0.028, '#fff6e2', { tilt: -0.42 })
    const wings = [1, -1].map((s): Wing => {
      const bones = chain(
        f.torso,
        [0.26 * s, 0.2, -0.36],
        [
          [0, 0, 0],
          [0.82 * s, 0.06, -0.2],
          [1.7 * s, 0.04, 0.02],
          [2.5 * s, 0, 0.26],
        ],
        (c) => {
          c.as(MAT.feather, 0.3).skin(
            '#4a2f1d',
            [
              [-0.1 * s, 0, 0.06, 0.05, 0.12],
              [0.1 * s, 0.01, 0.02, 0.1, 0.2],
              [0.82 * s, 0.06, -0.14, 0.075, 0.16],
              [1.7 * s, 0.04, 0.04, 0.05, 0.1],
              [2.3 * s, 0.01, 0.2, 0, 0],
            ],
            { steps: 12, sides: 9, across: [0, 1, 0] },
          )
          const arm = (u: number): Triple =>
            u < 0.36
              ? [lerp(0, 0.82, u / 0.36) * s, 0.05, lerp(0.06, -0.14, u / 0.36)]
              : u < 0.72
                ? [
                    lerp(0.82, 1.7, (u - 0.36) / 0.36) * s,
                    0.04,
                    lerp(-0.14, 0.04, (u - 0.36) / 0.36),
                  ]
                : [
                    lerp(1.7, 2.3, (u - 0.72) / 0.28) * s,
                    0.02,
                    lerp(0.04, 0.2, (u - 0.72) / 0.28),
                  ]
          // Flight feathers: they fan out towards the tip, like fingers.
          for (let i = 0; i < 21; i++) {
            const u = i / 20
            const fan = glide(0.5, 1, u) * 1.12
            const long =
              0.85 + 0.42 * glide(0.4, 0.85, u) - 0.16 * glide(0.88, 1, u)
            plume(
              c,
              '#4a3020',
              arm(u),
              [Math.sin(fan) * s, 0, Math.cos(fan)],
              long,
              0.105,
              [Math.cos(fan), 0.12, -Math.sin(fan) * s],
            )
          }
          // Two rows of coverts lie on them.
          for (const [n, y, long, tone] of [
            [22, 0.045, 0.52, '#6b4629'],
            [20, 0.08, 0.3, '#8a5d38'],
          ] as const)
            for (let i = 0; i < n; i++) {
              const u = (i / n) * 0.92
              const fan = glide(0.5, 1, u) * 0.9
              const [x, h, z] = arm(u)
              for (const side of y > 0.05 ? [1] : [1, -1])
                plume(
                  c,
                  tone,
                  [x, h + y * side, z - 0.05],
                  [Math.sin(fan) * s, -0.03 * side, Math.cos(fan)],
                  long,
                  0.085,
                  [Math.cos(fan), 0.1, -Math.sin(fan) * s],
                )
            }
        },
        0.3,
      ) as T.Group[]
      return { s, bones }
    })
    const tail = limb(f.torso, 0, 0.02, 0.62, (c) => {
      for (let i = 0; i < 9; i++) {
        const a = (i - 4) * 0.13
        plume(
          c,
          '#fffaf0',
          [(i - 4) * 0.03, 0.02 - Math.abs(i - 4) * 0.008, 0],
          [Math.sin(a), 0, Math.cos(a)],
          0.86,
          0.1,
          [Math.cos(a), 0, -Math.sin(a)],
        )
      }
    })
    const legs = limb(f.torso, 0, -0.3, 0.2, (c) => {
      for (const s of [1, -1]) {
        c.as(MAT.feather, 0.3).ball(
          '#4a2f1d',
          s * 0.14,
          0.02,
          0,
          0.12,
          0.2,
          0.15,
        )
        c.as(MAT.skin, 0.5).rod(
          '#ffb52e',
          [s * 0.14, -0.1, 0],
          [s * 0.13, -0.34, -0.03],
          0.045,
          0.04,
          8,
        )
        for (let i = 0; i < 4; i++) {
          const a = i * 1.57 + 0.78
          const [x, z] = [Math.cos(a), Math.sin(a)]
          c.as(MAT.skin, 0.5).skin(
            (u) => mix('#ffb52e', '#1d1a1c', u > 0.7 ? 1 : 0),
            [
              [s * 0.13, -0.33, -0.03, 0.035],
              [s * 0.13 + x * 0.1, -0.37, -0.03 + z * 0.13, 0.034],
              [s * 0.13 + x * 0.12, -0.48, -0.03 + z * 0.15, 0.024],
              [s * 0.13 + x * 0.06, -0.56, -0.03 + z * 0.09, 0],
            ],
            { steps: 7, sides: 7 },
          )
        }
      }
    })
    // Dinner. It has other plans.
    const dinner = limb(legs, 0, -0.66, 0.1)
    sockeye(dinner, [0, 0, -0.1], 0.72, 1)
    root.userData.parts = {
      f,
      wings,
      tail,
      legs,
      catch: dinner.children[0],
      dive: new Trail(),
    } satisfies Eagle
    enliven(root, f)
    return root
  })

/** Flaps and glides on its rounds, screams, folds its wings and drops. */
export function stoop(o: T.Object3D, p: GpHazardPose, f: Frame) {
  const parts = o.userData.parts as Eagle
  const { f: fig, wings, tail, legs } = parts
  const { t, dt } = f
  const dive = parts.dive.to(+p.active, dt, 6)
  const warn = p.cue ? 1 : 0
  // Three strokes, then a long glide.
  const beat = t * 5.4
  const power = (1 - dive) * (0.25 + 0.75 * glide(-0.2, 0.5, wave(t * 0.85)))
  const stroke = wave(beat)
  fig.root.position.y = -stroke * 0.12 * power
  fig.torso.rotation.set(
    -0.62 * dive + 0.1 * warn,
    0,
    0.3 * (1 - dive) * wave(t * 0.5),
  )
  fig.head.rotation.set(
    0.42 * dive - 0.2 * warn,
    0.4 * (1 - dive) * wave(t * 0.8),
    0,
  )
  for (const { s, bones } of wings) {
    bones[0].rotation.set(
      -0.12 * power * wave(beat + 1.4),
      s * dive * -0.95,
      s * (stroke * 0.62 * power + 0.1 - dive * 0.28),
    )
    bones[1].rotation.set(
      0,
      s * dive * 0.3,
      s * (wave(beat - 0.8) * 0.42 * power - 0.05),
    )
    bones[2].rotation.set(
      0,
      s * dive * -0.95,
      s * (wave(beat - 1.6) * 0.5 * power + 0.12),
    )
  }
  tail.rotation.set(
    0.12 * wave(beat - 1) * power + 0.35 * dive,
    0,
    0.12 * wave(t * 0.9),
  )
  tail.scale.x = 1 - dive * 0.45
  legs.rotation.x = 0.5 * wave(t * 1.1) * 0.2 - 0.4 * dive
  swim(parts.catch, f, 3, 1.2)
  stir(o, t, {
    gape: warn * (0.7 + 0.3 * wave(t * 19)) + dive * 0.25,
    squint: 0.5 + dive * 0.5,
    look: 0,
  })
}
