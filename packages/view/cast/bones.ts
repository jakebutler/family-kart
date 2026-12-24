import type * as T from 'three'
import { driverOf } from '../../contracts/crew'
import type { KartModel } from '../kart'
import { type Clay, mix, mold, type Rib, type Triple } from './clay'
import { MAT } from './mats'

/**
 * What a customs officer sees: the bones of driver and kart, drawn into the
 * joints of a model that has lost its skin. They move with everything else.
 */

const BONE = '#d9efff'
const FRAME = '#5aa6ee'
const HOLE = '#06142c'
const TAU = Math.PI * 2
const wave = Math.sin

/** Light that shines through: brightest where it is thickest. */
const lit = (c: Clay) => c.as(MAT.glow, 0.14, 0, 0.5)
const hole = (c: Clay) => c.as(MAT.rubber, 0)

/** A bone as in cartoons, with two knobs at each end. */
function bone(c: Clay, from: Triple, to: Triple, r: number, knob = 1.6) {
  const p = lit(c)
  p.rod(BONE, from, to, r, r)
  const [x, y, z] = to.map((v, i) => v - from[i])
  const long = Math.hypot(x, y, z)
  if (!knob || long < r) return
  // Across, and level.
  const wide = Math.hypot(x, z) || 1
  const [a, b] = [(z / wide) * r * 0.8, (-x / wide) * r * 0.8]
  for (const [e] of [[from], [to]])
    for (const s of [-1, 1])
      p.ball(BONE, e[0] + a * s, e[1], e[2] + b * s, r * knob)
}

type Skull = {
  /** Width, height and length of the muzzle, and how low it is. */
  snout?: [w: number, h: number, long: number, y: number]
  /** The same of a beak, and how far its tip hangs down. */
  beak?: [w: number, h: number, long: number, droop: number]
  horns?: 'cow' | 'dragon'
  teeth: 'fangs' | 'buck' | 'flat' | 'none'
}

const SKULLS: readonly Skull[] = [
  { snout: [0.13, 0.1, 0.3, -0.12], teeth: 'fangs' },
  { snout: [0.13, 0.12, 0.13, -0.14], teeth: 'buck' },
  { snout: [0.2, 0.15, 0.19, -0.12], teeth: 'fangs' },
  { snout: [0.25, 0.14, 0.3, -0.13], horns: 'dragon', teeth: 'fangs' },
  { snout: [0.14, 0.11, 0.31, -0.12], teeth: 'fangs' },
  { snout: [0.24, 0.17, 0.24, -0.18], horns: 'cow', teeth: 'flat' },
  { snout: [0.13, 0.09, 0.09, -0.14], teeth: 'fangs' },
  { snout: [0.17, 0.11, 0.1, -0.13], teeth: 'fangs' },
  { beak: [0.11, 0.09, 0.42, 0.08], teeth: 'none' },
  { beak: [0.07, 0.07, 0.52, 0.03], teeth: 'none' },
]

function skullOf(
  c: Clay,
  k: Skull,
  { w, h, d }: Record<'w' | 'h' | 'd', number>,
) {
  const p = lit(c)
  p.ball(BONE, 0, h * 0.12, d * 0.04, w * 0.84, h * 0.76, d * 0.84)
  c.both((q) => {
    lit(q).ball(
      BONE,
      w * 0.42,
      -h * 0.34,
      -d * 0.42,
      w * 0.32,
      h * 0.26,
      d * 0.36,
    )
    hole(q).ball(
      HOLE,
      w * 0.4,
      h * 0.06,
      -d * 0.7,
      w * 0.3,
      h * 0.34,
      d * 0.2,
      {
        y: -0.42,
        z: 0.12,
      },
    )
    // An arch under each eye.
    lit(q).skin(
      BONE,
      [
        [w * 0.1, -h * 0.22, -d * 0.86, 0.03],
        [w * 0.46, -h * 0.34, -d * 0.76, 0.035],
        [w * 0.82, -h * 0.12, -d * 0.4, 0.03],
        [w * 0.86, h * 0.1, 0, 0.02],
      ],
      { steps: 9, sides: 8 },
    )
  })
  if (k.snout) {
    const [a, b, long, y] = k.snout
    const from = -d * 0.62
    p.skin(
      BONE,
      [
        [0, y + 0.03, from + 0.1, a * 1.1, b * 1.1],
        [0, y, from - long * 0.4, a, b],
        [0, y - 0.01, from - long * 0.85, a * 0.8, b * 0.75],
        [0, y - 0.01, from - long, 0, 0],
      ],
      { steps: 9, sides: 16, square: 2.4 },
    )
    c.both((q) =>
      hole(q).ball(
        HOLE,
        a * 0.3,
        y + b * 0.35,
        from - long * 0.9,
        a * 0.24,
        b * 0.34,
        0.05,
      ),
    )
    const n = k.teeth === 'flat' ? 7 : 6
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1
      const at: Triple = [
        u * a * 0.78,
        y - b * 0.72,
        from - long * (0.92 - 0.55 * u * u),
      ]
      const fang = k.teeth === 'fangs' && (i === 1 || i === n - 2)
      const buck = k.teeth === 'buck' && (i === 2 || i === 3)
      if (k.teeth === 'buck' && !buck) continue
      p.soft(
        '#ffffff',
        at[0],
        at[1] - (fang || buck ? 0.02 : 0),
        at[2],
        buck ? 0.055 : 0.032,
        fang ? 0.11 : buck ? 0.12 : 0.055,
        0.03,
        0.01,
      )
    }
  }
  if (k.beak) {
    const [a, b, long, droop] = k.beak
    p.skin(
      BONE,
      [
        [0, -h * 0.12, -d * 0.6, a * 1.2, b],
        [0, -h * 0.14, -d * 0.6 - long * 0.5, a * 0.7, b * 0.7],
        [0, -h * 0.14 - droop, -d * 0.6 - long, 0, 0],
      ],
      { steps: 9, sides: 14 },
    )
    c.both((q) =>
      hole(q).ball(
        HOLE,
        a * 0.6,
        -h * 0.06,
        -d * 0.62 - long * 0.3,
        0.02,
        0.02,
        0.06,
      ),
    )
  }
  if (k.horns)
    c.both((q) =>
      lit(q).skin(
        BONE,
        k.horns === 'cow'
          ? [
              [w * 0.55, h * 0.62, 0, 0.06],
              [w * 0.95, h * 0.86, 0, 0.05],
              [w * 1.02, h * 1.3, -0.03, 0],
            ]
          : [
              [w * 0.42, h * 0.72, 0.02, 0.075],
              [w * 0.55, h * 1.3, 0.05, 0.055],
              [w * 0.72, h * 1.72, 0.2, 0],
            ],
        { steps: 9, sides: 10 },
      ),
    )
}

/** Two arms of bone that meet in front, with teeth. */
function mandible(c: Clay, k: Skull) {
  if (k.beak) {
    const [a, , long] = k.beak
    lit(c).skin(
      BONE,
      [
        [0, -0.03, 0.05, a, 0.03],
        [0, -0.04, -long * 0.45, a * 0.6, 0.025],
        [0, -0.03, -long * 0.85, 0, 0],
      ],
      { steps: 7, sides: 10 },
    )
    return
  }
  const [a, , long] = k.snout!
  const line = Array.from({ length: 9 }, (_, i): Triple => {
    const u = i / 4 - 1
    return [
      u * a * 0.95,
      -0.05 - 0.03 * (1 - u * u),
      0.1 - (long + 0.2) * (1 - u ** 4),
    ]
  })
  lit(c).skin(
    BONE,
    line.map((p): Rib => [...p, 0.03, 0.035]),
    { steps: 18, sides: 8 },
  )
  for (const i of [2, 3, 4, 5, 6])
    lit(c).soft(
      '#ffffff',
      line[i][0],
      line[i][1] + 0.045,
      line[i][2],
      0.032,
      0.05,
      0.028,
      0.009,
    )
}

// ---------------------------------------------------------------- in the boot

/** What nobody mentioned at the counter. One for each driver. */
const HIDDEN: readonly ((c: Clay) => void)[] = [
  // A cup that says FIRST, brought along to be safe.
  (c) => {
    lit(c).lathe(FRAME, 0, -0.12, 0, [
      [0.1, 0],
      [0.09, 0.03],
      [0.025, 0.05],
      [0.025, 0.11],
      [0.1, 0.16],
      [0.13, 0.3],
      [0.115, 0.3],
      [0, 0.18],
    ])
    c.both((p) =>
      lit(p).hoop(BONE, 0.14, 0.1, 0, 0.055, 0.014, { x: Math.PI / 2 }),
    )
  },
  // Three carrots.
  (c) => {
    for (const s of [-1, 0, 1]) {
      const p = c.at(s * 0.13, -0.04 + 0.03 * s, 0, { y: s * 0.3, z: 0.1 * s })
      lit(p).skin(
        BONE,
        [
          [0, 0, 0.12, 0.05],
          [0, 0, -0.05, 0.035],
          [0, 0, -0.22, 0],
        ],
        { steps: 7, sides: 10 },
      )
      for (const k of [-1, 0, 1])
        lit(p).rod(FRAME, [0, 0, 0.12], [k * 0.05, 0.03, 0.24], 0.012, 0.004)
    }
  },
  // Honey, two jars, and a spoon.
  (c) => {
    for (const s of [-1, 1]) {
      const p = c.at(s * 0.13, -0.12, 0)
      lit(p).lathe(FRAME, 0, 0, 0, [
        [0.09, 0],
        [0.115, 0.06],
        [0.1, 0.18],
        [0.075, 0.2],
        [0.08, 0.24],
        [0, 0.245],
      ])
      lit(p).ball(BONE, 0, 0.09, 0, 0.075, 0.06, 0.075)
    }
    lit(c).rod(BONE, [-0.2, 0.16, 0.1], [0.12, 0.2, 0.1], 0.012)
    lit(c).ball(BONE, 0.16, 0.205, 0.1, 0.05, 0.012, 0.035)
  },
  // A rubber duck.
  (c) => {
    const p = lit(c)
    p.ball(FRAME, 0, -0.03, 0.02, 0.13, 0.09, 0.16)
    p.ball(FRAME, 0, 0.12, -0.08, 0.085)
    p.skin(
      BONE,
      [
        [0, 0.11, -0.15, 0.045, 0.02],
        [0, 0.1, -0.22, 0.04, 0.012],
        [0, 0.1, -0.235, 0, 0],
      ],
      { steps: 5, sides: 8 },
    )
    c.both((q) => hole(q).ball(HOLE, 0.045, 0.14, -0.145, 0.018))
  },
  // The best bone in the county, and somebody's slipper.
  (c) => {
    bone(c, [-0.2, 0.05, 0], [0.2, 0.05, 0.05], 0.035, 1.8)
    lit(c).skin(
      FRAME,
      [
        [0.05, -0.11, 0.16, 0.055, 0.025],
        [0.0, -0.11, 0.02, 0.05, 0.02],
        [-0.04, -0.1, -0.12, 0.07, 0.045],
        [-0.05, -0.1, -0.18, 0, 0],
      ],
      { steps: 9, sides: 12 },
    )
  },
  // An alarm clock, so that she never misses milking.
  (c) => {
    const p = lit(c)
    p.disc(FRAME, 0, 0, 0, 0.14, 0.08, 'z')
    p.hoop(BONE, 0, 0, -0.045, 0.14, 0.016, { x: Math.PI / 2 })
    p.rod(BONE, [0, 0, -0.06], [0, 0.09, -0.06], 0.012)
    p.rod(BONE, [0, 0, -0.06], [0.06, 0.02, -0.06], 0.012)
    c.both((q) => lit(q).ball(BONE, 0.08, 0.15, 0, 0.055, 0.045, 0.055))
  },
  // Coins, stacked.
  (c) => {
    for (const [x, n] of [
      [-0.16, 5],
      [0, 8],
      [0.16, 3],
    ])
      for (let i = 0; i < n; i++)
        lit(c).disc(
          i % 2 ? BONE : FRAME,
          x + 0.012 * wave(i * 5),
          -0.11 + i * 0.035,
          0.01 * wave(i * 3),
          0.07,
          0.028,
          'y',
        )
  },
  // Fish. All of it.
  (c) => {
    for (const i of [0, 1, 2, 3])
      fish(c.at(0, -0.12 + i * 0.1, 0, { y: i * 0.5 - 0.6, x: Math.PI / 2 }))
  },
  // Hot chips, still hot.
  (c) => {
    lit(c).lathe(FRAME, 0, -0.13, 0, [
      [0.08, 0],
      [0.13, 0.17],
      [0.12, 0.17],
      [0.07, 0.01],
    ])
    for (let i = 0; i < 11; i++)
      lit(c).soft(
        BONE,
        0.085 * wave(i * 2.4),
        0.08 + 0.03 * wave(i * 5),
        0.085 * wave(i * 2.4 + 1.6),
        0.026,
        0.2,
        0.026,
        0.006,
        { x: 0.2 * wave(i * 3), z: 0.22 * wave(i * 1.7) },
      )
  },
  // A bowling ball. That is why it is so heavy.
  (c) => {
    lit(c).ball(FRAME, 0, 0, 0, 0.17)
    for (const [x, y] of [
      [-0.035, 0.05],
      [0.035, 0.05],
      [0, -0.01],
    ])
      hole(c).ball(HOLE, x, y + 0.04, -0.15, 0.022, 0.022, 0.03)
  },
]

/** A fish that has been eaten. It lies along x. */
function fish(c: Clay) {
  const p = lit(c)
  p.rod(BONE, [-0.14, 0, 0], [0.18, 0, 0], 0.012)
  p.ball(BONE, -0.18, 0, 0, 0.07, 0.055, 0.025)
  hole(c).ball(HOLE, -0.2, 0.015, 0.02, 0.016)
  for (let i = 0; i < 5; i++) {
    const x = -0.08 + i * 0.05
    const l = 0.075 - i * 0.008
    p.rod(BONE, [x, -l, 0], [x, l, 0], 0.008)
  }
  for (const s of [-1, 1]) p.rod(BONE, [0.17, 0, 0], [0.25, s * 0.07, 0], 0.014)
}

// ---------------------------------------------------------------- all together

/** Takes the skin off a model, and puts its bones in. */
export function strip(k: KartModel, root: T.Object3D, look: number) {
  const who = driverOf(look)
  const gone: T.Object3D[] = []
  root.traverse((o) => {
    if ('geometry' in o) gone.push(o)
  })
  for (const o of gone) {
    o.removeFromParent()
    ;(o as T.Mesh).geometry.dispose()
  }
  const { figure } = k
  const spec = SKULLS[who]
  const { skull, chest } = figure
  mold(figure.head, (c) => {
    skullOf(c.at(0, skull.y, skull.z), spec, skull)
    bone(c, [0, -0.02, 0], [0, skull.y * 0.5, skull.z], 0.04, 0)
  })
  const hands = new Set<T.Object3D>(figure.arms)
  figure.root.traverse((o) => {
    if (o.userData.jaw) mold(o, (c) => mandible(c, spec))
    const to = o.userData.along as Triple | undefined
    if (!to) return
    const long = Math.hypot(...to)
    const thin = long < 0.12 ? 0.018 : 0.028
    mold(o, (c) => bone(c, [0, 0, 0], to, thin))
  })
  for (const hand of hands) {
    const lower = hand.parent!
    const upper = lower.parent!
    const [elbow, wrist] = [lower, hand].map((o) => o.position.toArray())
    mold(upper, (c) => bone(c, [0, 0, 0], elbow, 0.04))
    mold(lower, (c) => {
      const off = 0.028
      bone(c, [off, 0, 0], [wrist[0] + off, wrist[1], wrist[2]], 0.02, 1.4)
      bone(c, [-off, 0, 0], [wrist[0] - off, wrist[1], wrist[2]], 0.02, 1.4)
    })
    mold(hand, (c) => {
      lit(c).ball(BONE, 0, 0, -0.02, 0.05, 0.03, 0.05)
      for (const s of [-1, 0, 1]) {
        bone(c, [s * 0.03, 0, -0.05], [s * 0.05, 0.01, -0.12], 0.012, 1.3)
        bone(c, [s * 0.05, 0.01, -0.12], [s * 0.05, -0.03, -0.17], 0.01, 1.2)
      }
    })
  }
  mold(figure.torso, (c) => {
    const [top, back] = chest.neck
    const n = 6
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1)
      const [y, z] = [u * top, 0.1 - 0.05 * wave(u * Math.PI) + back * u]
      lit(c).soft(BONE, 0, y, z, 0.11, (top / n) * 0.72, 0.1, 0.025)
      lit(c).rod(BONE, [0, y, z], [0, y - 0.02, z + 0.11], 0.02, 0.01)
    }
    // Ribs, from the spine round to the front.
    const [w, d] = [chest.w * 0.8, chest.d * 0.85]
    for (let i = 0; i < 4; i++) {
      const y = top * (0.9 - i * 0.17)
      const k = [0.72, 0.92, 1, 0.9][i]
      c.both((q) =>
        lit(q).skin(
          BONE,
          Array.from({ length: 8 }, (_, j): Rib => {
            const a = (j / 7) * Math.PI * 0.94
            return [
              Math.sin(a) * w * k,
              y - 0.1 * (j / 7),
              0.08 + Math.cos(a) * d * k - d * 0.15,
              0.022,
              0.03,
            ]
          }),
          { steps: 14, sides: 8, across: [0, 1, 0] },
        ),
      )
    }
    lit(c).soft(
      BONE,
      0,
      top * 0.55,
      0.08 - d * 1.1,
      0.07,
      top * 0.55,
      0.04,
      0.02,
    )
    c.both((q) =>
      bone(
        q,
        [0.05, top * 0.95, -d * 0.5],
        [w * 0.95, top * 0.92, 0],
        0.022,
        1.5,
      ),
    )
  })
  mold(figure.root, (c) =>
    c.both((q) => {
      lit(q).ball(BONE, 0.12, 0, 0.04, 0.13, 0.1, 0.07, { z: 0.5 })
      const w = Math.max(0.16, chest.w * 0.45)
      bone(q, [w * 0.8, -0.06, 0], [w, 0.0, -0.42], 0.045)
      bone(q, [w, 0.0, -0.42], [w, -0.26, -0.72], 0.034)
      lit(q).ball(BONE, w, -0.28, -0.79, 0.05, 0.035, 0.1)
    }),
  )
  // The kart: rails, hoops, an engine and whatever lies in its boot.
  mold(k.body, (c) => {
    const p = lit(c)
    const pipe = (line: Triple[], r = 0.022) =>
      p.skin(
        FRAME,
        line.map((q): Rib => [...q, r]),
        { steps: line.length * 4, sides: 8 },
      )
    for (const s of [-1, 1]) {
      pipe([
        [s * 0.2, 0.42, -1.2],
        [s * 0.4, 0.3, -0.75],
        [s * 0.44, 0.28, 0.1],
        [s * 0.4, 0.3, 0.8],
        [s * 0.26, 0.42, 1.12],
      ])
      pipe([
        [s * 0.44, 0.28, 0.42],
        [s * 0.42, 0.8, 0.44],
        [s * 0.28, 1.02, 0.44],
        [0, 1.06, 0.44],
      ])
    }
    for (const z of [-1.15, -0.62, 0.1, 0.62, 1.08])
      p.rod(FRAME, [-0.4, 0.3, z], [0.4, 0.3, z], 0.018)
    p.rod(FRAME, [0, 0.45, -0.75], [0, 0.72, -0.42], 0.018)
    for (const z of [-0.626, 0.626])
      p.rod(FRAME, [-0.72, 0.3, z], [0.72, 0.3, z], 0.026)
    // Two pistons on each side of a shaft.
    p.rod(BONE, [0, 0.34, 0.55], [0, 0.34, 1.0], 0.03)
    for (const [i, z] of [0.62, 0.8].entries())
      for (const s of [-1, 1]) {
        const a = c.at(0, 0.34, z, { z: -s * 0.7 })
        lit(a).lathe(FRAME, 0, 0.13, 0, [
          [0.075, 0],
          [0.075, 0.14],
          [0.062, 0.14],
          [0.062, 0],
        ])
        lit(a).disc(
          BONE,
          0,
          0.16 + 0.05 * ((i + (s + 1) / 2) % 2),
          0,
          0.055,
          0.05,
          'y',
        )
        lit(a).rod(BONE, [0, 0, 0], [0, 0.16, 0], 0.018)
      }
    HIDDEN[who](c.at(0, 0.62, 0.92, { y: 0.4 }, 1.25))
  })
  k.spins.forEach((spin, i) => {
    const r = k.radii[i]
    mold(spin, (c) => {
      const p = lit(c)
      p.hoop(FRAME, 0, 0, 0, r * 0.93, 0.02, { z: Math.PI / 2 })
      p.hoop(FRAME, 0, 0, 0, r * 0.58, 0.014, { z: Math.PI / 2 })
      p.disc(BONE, 0, 0, 0, r * 0.2, 0.12, 'x')
      for (let j = 0; j < 6; j++) {
        const a = (j / 6) * TAU
        p.rod(
          mix(BONE, FRAME, 0.4),
          [0, 0, 0],
          [0, Math.cos(a) * r * 0.58, wave(a) * r * 0.58],
          0.014,
        )
      }
    })
  })
}
