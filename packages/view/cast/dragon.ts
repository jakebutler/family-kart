import type * as T from 'three'
import { blend, brows, dig, egg, jaw, orbs, pill, Swing, twin } from './anatomy'
import { type Animal, chin, tailOf, throat, tongue } from './breed'
import {
  chain,
  type Clay,
  limb,
  mix,
  mold,
  type Rib,
  rise,
  split,
  type Tint,
  type Triple,
} from './clay'
import { partDetail } from '../geometry'
import { arc, figure } from './figure'
import { MAT } from './mats'
import { dressArms, trunk } from './wear'

const JADE = '#17b377'
const DEEP = '#0a7355'
const LIME = '#c9f03f'
const PALE = '#eef7ae'
const wave = Math.sin

const scales = (c: Clay) => c.as(MAT.scale, 0.5)
const hornOf = (c: Clay) => c.as(MAT.skin, 0.6, 0, 0.2)
const web = (c: Clay) => c.as(MAT.skin, 0.5, 0, 0.5)

function hideOf(x: number, y: number, z: number): Tint {
  const h = y - 0.41
  const a = Math.abs(x)
  const base = mix(
    JADE,
    DEEP,
    rise(0.05, 0.42, h) * 0.8 + rise(0, 0.4, z) * 0.3,
  )
  // Freckles on the cheeks, and a pale upper lip.
  const spot = Math.max(
    ...[
      [0.33, 0.33],
      [0.39, 0.4],
      [0.31, 0.24],
    ].map(([p, q], i) => 1 - Math.hypot(a - p, y - q) / (0.032 - i * 0.005)),
  )
  const lip = 0.262 - y + 0.25 * Math.max(0, a - 0.1)
  return split(
    base,
    mix(LIME, PALE, z < -0.4 ? 1 : 0),
    z < -0.3
      ? Math.max(lip * 24, z > -0.4 ? spot * 1.4 : -1)
      : z < 0.05
        ? spot * 1.4
        : -1,
  )
}

/** How finely skin between two bones is drawn, along them and across. */
const folds = () => (partDetail() > 2 ? [0.03, 1] : [0.03, 0.3, 0.6, 0.85, 1])
const across = () => [14, 10, 6, 4, 2][partDetail()]

/** Fins of skin between three bones, for ears. */
function fin(f: ReturnType<typeof figure>, s: number) {
  const bones: Triple[] = [
    [0.33, 0.3, 0.12],
    [0.42, 0.1, 0.16],
    [0.34, -0.12, 0.18],
  ]
  const g = limb(f.head, s * 0.42, 0.42, 0.06, (pen) => {
    const c = s > 0 ? pen : pen.at(0, 0, 0, {}, [-1, 1, 1])
    bones.forEach(([x, y, z], i) => {
      scales(c).skin(
        (u) => mix(DEEP, LIME, rise(0.5, 1, u)),
        [
          [-0.05, (1 - i) * 0.05, 0, 0.034],
          [x * 0.5, y * 0.55 + 0.02, z * 0.4, 0.024],
          [x, y, z, 0.015],
          [x * 1.1, y * 1.12, z * 1.15, 0],
        ],
        { steps: 7, sides: 8 },
      )
      const next = bones[i + 1]
      if (!next) return
      // The skin sags between one bone and the next.
      const at = (u: number, v: number): Triple => {
        const p = [x * u, y * u + (1 - i) * 0.05 * (1 - u), z * u]
        const q = [next[0] * u, next[1] * u - i * 0.05 * (1 - u), next[2] * u]
        const sag = Math.sin(v * Math.PI) * u
        return p.map(
          (a, k) => (a + (q[k] - a) * v) * (1 - 0.16 * sag * +(k === 0)),
        ) as Triple
      }
      for (const side of [0.007, -0.007])
        web(c).loft(
          (px) => mix('#3ddc8d', LIME, rise(0.05, 0.4, px)),
          folds().map((u) =>
            Array.from({ length: across() + 1 }, (_, k): Triple => {
              const [a, b, d] = at(u * 0.94, k / across())
              return [a, b, d + side]
            }),
          ),
          side > 0,
        )
    })
  })
  const sway = new Swing(0.09, 0.12)
  f.moves.push((b) => {
    const late = sway.step(b.turn, b)
    g.rotation.set(
      0,
      -s * (0.25 + b.pace * 0.55 - b.joy * 0.5) + (b.turn - late) * 0.4,
      s *
        (0.06 * wave(b.t * 3 + s) - b.woe * 0.7 + b.joy * 0.2 * wave(b.t * 12)),
    )
  })
}

/** Moss: horns, a comb of spines, leather wings and a tail with a spade on it. */
export const dragon: Animal = (seat, wear) => {
  const f = figure(seat)
  trunk(f, wear, { paint: JADE, fur: 0, mat: scales })
  mold(f.head, (c) => {
    scales(c).sculpt(
      hideOf,
      dig(
        0.07,
        blend(
          0.11,
          egg(0, 0.43, 0.02, 0.46, 0.4, 0.43),
          twin(egg(0.24, 0.3, -0.08, 0.22, 0.16, 0.24)),
          blend(
            0.06,
            egg(0, 0.32, -0.42, 0.265, 0.13, 0.24),
            twin(egg(0.11, 0.415, -0.56, 0.085, 0.07, 0.09)),
          ),
          twin(pill([0.1, 0.62, -0.28], [0.28, 0.63, -0.22], 0.05)),
        ),
        blend(
          0.02,
          twin(egg(0.19, 0.52, -0.52, 0.125, 0.125, 0.13)),
          twin(egg(0.125, 0.43, -0.67, 0.026, 0.022, 0.05, { y: 0.4 })),
        ),
      ),
      [0, 0.38, 0],
      0.95,
      { fine: 1.6 },
    )
    throat(c, 0.215, -0.42, 0.17, 0.19)
    c.both((p) => {
      arc(
        p.as(MAT.skin, 0.3),
        '#0b4f3c',
        0.24,
        0.27,
        -0.42,
        0.04,
        0.03,
        0.008,
        0.1,
      )
      // Small teeth over the lip.
      for (const [x, z, t] of [
        [0.09, -0.635, 0.05],
        [0.17, -0.58, 0.062],
        [0.225, -0.49, 0.045],
      ])
        hornOf(p).skin(
          '#fffdf2',
          [
            [x, 0.235, z, 0.02],
            [x, 0.235 - t * 0.6, z - 0.004, 0.014],
            [x, 0.235 - t, z, 0],
          ],
          { steps: 5, sides: 8 },
        )
      // Horns with rings, swept back.
      const line: Rib[] = [
        [0.19, 0.74, 0.02, 0.1],
        [0.26, 0.94, 0.06, 0.082],
        [0.3, 1.1, 0.18, 0.056],
        [0.3, 1.19, 0.32, 0.026],
        [0.29, 1.21, 0.4, 0],
      ]
      const n = 44
      hornOf(p).skin(
        (u) =>
          mix(
            mix('#b8701a', '#ffd25e', rise(0, 0.45, u)),
            '#fff6d4',
            rise(0.5, 1, u),
          ),
        Array.from({ length: n + 1 }, (_, i): Rib => {
          const u = (i / n) * 4
          const k = Math.min(3, Math.floor(u))
          const s = u - k
          const [a, b] = [line[k], line[k + 1]]
          const e = (j: number) => {
            const o = line[Math.max(0, k - 1)][j]!
            const q = line[Math.min(4, k + 2)][j]!
            const [x, y] = [a[j]!, b[j]!]
            return (
              x +
              0.5 *
                s *
                (y -
                  o +
                  s * (2 * o - 5 * x + 4 * y - q + s * (3 * (x - y) + q - o)))
            )
          }
          const ring = 1 + 0.07 * Math.max(0, wave(i * 1.15)) * (1 - i / n)
          return [e(0), e(1), e(2), Math.max(0, e(3)) * ring]
        }),
        { steps: 26, sides: 12 },
      )
    })
    // The comb runs from the brow down the back of the head.
    for (let i = 0; i < 8; i++) {
      const a = -0.55 + i * 0.36
      const r = 0.25 * (1 - Math.abs(i - 3) * 0.13)
      const [y, z] = [0.43 + Math.cos(a) * 0.38, 0.02 + Math.sin(a) * 0.41]
      web(c).skin(
        (u) => mix('#7fd63a', '#f4ff9c', u),
        [
          [0, y, z, 0.095, 0.04],
          [
            0,
            y + Math.cos(a + 0.35) * r * 0.6,
            z + Math.sin(a + 0.35) * r * 0.6,
            0.062,
            0.024,
          ],
          [0, y + Math.cos(a + 0.75) * r, z + Math.sin(a + 0.75) * r, 0],
        ],
        { across: [0, -Math.sin(a), Math.cos(a)], steps: 6, sides: 10 },
      )
    }
  })
  jaw(
    f,
    [0, 0.21, -0.18],
    (c) => {
      scales(c).sculpt(PALE, chin(0.17, 0.42, 0.045), [0, -0.04, -0.2], 0.42)
      tongue(c.at(0, 0.012, 0), 0.07, 0.4)
    },
    0.42,
  )
  orbs(f, {
    at: [0.195, 0.52, -0.35],
    r: 0.132,
    size: [1, 1.06, 0.8],
    iris: '#ffa51c',
    big: 0.72,
    slit: 0.7,
    out: 0.34,
    tilt: 0.1,
    lid: JADE,
    rim: '#073d2e',
    skin: scales,
    rest: 0.1,
  })
  if (!wear.closed)
    brows(f, [0.19, 0.7, -0.33], 0.085, 0.03, LIME, {
      tilt: 0.06,
      mat: (c) => hornOf(c),
    })
  for (const s of [1, -1]) {
    fin(f, s)
    wing(f, s)
  }
  dressArms(f, wear, {
    paint: (u: number) => mix(DEEP, JADE, u),
    mat: scales,
    hand: claws,
  })
  const line: Triple[] = [
    [0, 0, 0],
    [-0.1, -0.02, 0.24],
    [-0.28, 0.06, 0.44],
    [-0.46, 0.24, 0.56],
    [-0.56, 0.48, 0.6],
    [-0.54, 0.7, 0.6],
  ]
  tailOf(
    f,
    [-0.05, 0.04, 0.22],
    line,
    (c, ribs) => {
      const all = ribs([0.17, 0.165, 0.145, 0.12, 0.09, 0.065, 0.05])
      scales(c).skin(
        (_u, a) => split(JADE, PALE, (-0.55 - Math.sin(a)) * 3),
        all,
        { steps: 20, sides: 16 },
      )
      // Plates along the top.
      const n = partDetail() > 2 ? 5 : 9
      for (let i = 0; i < n; i++) {
        const u = 0.08 + (i * 0.76) / (n - 1)
        const [x, y, z] = place(line, u)
        const [p, q, r] = place(line, u + 0.03)
        const thick = 0.17 - u * 0.12
        const side: Triple = [p - x, q - y, r - z]
        // Up from the tail: across its own way, toward the sky and the back.
        const up = [
          -side[1] * side[0],
          side[0] ** 2 + side[2] ** 2,
          -side[1] * side[2],
        ]
        const len = Math.hypot(...up) || 1
        const [a, b, d] = up.map((v) => v / len)
        const tall = thick + 0.09 * (1 - u * 0.5)
        web(c).skin(
          (k) => mix('#7fd63a', '#f4ff9c', k),
          [
            [
              x + a * thick * 0.8,
              y + b * thick * 0.8,
              z + d * thick * 0.8,
              0.055,
              0.024,
            ],
            [
              x + a * tall * 0.95 + side[0],
              y + b * tall * 0.95 + side[1],
              z + d * tall * 0.95 + side[2],
              0.034,
              0.016,
            ],
            [
              x + a * tall * 1.25 + side[0] * 2,
              y + b * tall * 1.25 + side[1] * 2,
              z + d * tall * 1.25 + side[2] * 2,
              0,
              0,
            ],
          ],
          { across: side, steps: 5, sides: 8 },
        )
      }
      const [x, y, z] = line[line.length - 1]
      web(c).skin(
        (u) => mix('#8fdc3c', '#f6ffae', u),
        [
          [x, y - 0.05, z, 0.05, 0.04],
          [x + 0.01, y + 0.05, z, 0.15, 0.045],
          [x + 0.03, y + 0.15, z - 0.01, 0.15, 0.04],
          [x + 0.05, y + 0.25, z - 0.03, 0.08, 0.026],
          [x + 0.07, y + 0.36, z - 0.05, 0, 0],
        ],
        { steps: 12, sides: 14, across: [0.8, 0, 0.6] },
      )
    },
    { wag: 0.12, speed: 2.4, loose: 1.1 },
  )
  return f
}

const place = (line: readonly Triple[], u: number): Triple => {
  const t = Math.max(0, Math.min(1, u)) * (line.length - 1)
  const k = Math.min(line.length - 2, Math.floor(t))
  return line[k].map((v, j) => v + (line[k + 1][j] - v) * (t - k)) as Triple
}

/** Three fingers with claws and a thumb. */
function claws(c: Clay, r: number) {
  const finger = (i: number) => {
    const u = i - 1
    return blend(
      r * 0.1,
      pill(
        [u * r * 0.42, 0, -r * 0.2],
        [u * r * 0.66, r * 0.08, -r * 1.12],
        r * 0.3,
        r * 0.27,
      ),
      pill(
        [u * r * 0.66, r * 0.08, -r * 1.12],
        [u * r * 0.7, -r * 0.36, -r * 1.42],
        r * 0.27,
        r * 0.2,
      ),
    )
  }
  scales(c).sculpt(
    (_x, _y, z) => mix(JADE, DEEP, rise(-r * 0.4, r, z)),
    blend(
      r * 0.14,
      egg(0, 0, r * 0.06, r * 0.86, r * 0.6, r * 0.9),
      finger(0),
      finger(1),
      finger(2),
      pill(
        [-r * 0.7, -r * 0.1, r * 0.1],
        [-r * 0.82, -r * 0.5, -r * 0.62],
        r * 0.28,
        r * 0.22,
      ),
    ),
    [0, 0, -r * 0.3],
    r * 2,
    { fine: 1.6, front: 1 },
  )
  for (let i = 0; i < 3; i++) {
    const u = (i - 1) * 0.7
    hornOf(c).skin(
      '#fff3cf',
      [
        [u * r, -r * 0.34, -r * 1.5, r * 0.15],
        [u * r, -r * 0.5, -r * 1.74, r * 0.09],
        [u * r, -r * 0.74, -r * 1.86, 0],
      ],
      { steps: 5, sides: 8 },
    )
  }
}

/** A wing of skin over three long fingers. It folds at the wrist. */
function wing(f: ReturnType<typeof figure>, s: number) {
  const tips: Triple[] = [
    [0.86, 0.62, 0.16],
    [0.86, 0.3, 0.26],
    [0.68, 0.02, 0.26],
    [0.36, -0.12, 0.14],
  ]
  const wrist: Triple = [0.3, 0.44, 0.04]
  const root: T.Object3D = limb(f.torso, s * 0.15, 0.26, 0.25)
  const line = [
    [0, 0, 0],
    [wrist[0] * s, wrist[1], wrist[2]],
    [0.86 * s, 0.4, 0.2],
  ] as Triple[]
  const links = chain(root, [0, 0, 0], line, (pen) => {
    const c = s > 0 ? pen : pen.at(0, 0, 0, {}, [-1, 1, 1])
    const bone = (a: Triple, b: Triple, r0: number, r1: number, bow = 0.03) =>
      scales(c).skin(
        (u) => mix(DEEP, JADE, u),
        [
          [...a, r0],
          [
            (a[0] + b[0]) / 2,
            (a[1] + b[1]) / 2 + bow,
            (a[2] + b[2]) / 2,
            (r0 + r1) / 2,
          ],
          [...b, r1],
        ],
        { steps: 8, sides: 9 },
      )
    bone([0, -0.02, 0], wrist, 0.052, 0.036, -0.02)
    for (const t of tips) bone(wrist, t, 0.032, 0.009, 0.045)
    hornOf(c).skin(
      '#fff3cf',
      [
        [wrist[0], wrist[1] + 0.01, wrist[2], 0.03],
        [wrist[0] - 0.02, wrist[1] + 0.09, wrist[2] - 0.03, 0.018],
        [wrist[0] + 0.02, wrist[1] + 0.15, wrist[2] - 0.05, 0],
      ],
      { steps: 6, sides: 8 },
    )
    // Skin between the fingers, scalloped along the edge, seen from both sides.
    const rows = [...tips, [0.02, -0.06, 0.02] as Triple]
    for (const side of [0.006, -0.006])
      for (let i = 0; i + 1 < rows.length; i++) {
        const [a, b] = [rows[i], rows[i + 1]]
        web(c).loft(
          (x, y) =>
            mix(
              '#8edb35',
              '#e2fb7a',
              rise(0.1, 0.8, Math.hypot(x - 0.2, y - 0.3)),
            ),
          folds().map((u) =>
            Array.from({ length: across() + 1 }, (_, k): Triple => {
              const v = k / across()
              const sag = 1 - 0.2 * wave(v * Math.PI) * u
              return [0, 1, 2].map((j) => {
                const end = a[j] + (b[j] - a[j]) * v
                const lift =
                  j === 1 ? 0.045 * 4 * u * (1 - u) * Math.abs(1 - 2 * v) : 0
                return (
                  wrist[j] +
                  (end - wrist[j]) * u * sag +
                  lift +
                  (j === 2 ? side : 0)
                )
              }) as Triple
            }),
          ),
          side < 0,
        )
      }
  })
  const lag = new Swing(0.08, 0.14)
  f.moves.push((b) => {
    const { t, pace, joy, woe } = b
    const lift = lag.step((b.bump ?? 0) * 0.5 + b.air * 0.4, b)
    const beat = Math.max(joy, b.air * 0.8)
    root.rotation.y = s * (-0.62 + 0.35 * pace - 0.25 * beat)
    root.rotation.z =
      s * (0.06 * wave(t * 3) - woe * 0.7 + beat * 0.12 + lift * 0.3) +
      s * beat * 0.5 * wave(t * 18)
    links[1].rotation.z =
      s * (0.05 * pace * wave(t * 21 + s) + beat * 0.5 * wave(t * 18 - 0.9))
    links[1].rotation.y = -s * (0.2 - 0.3 * beat + b.turn * s * 0.12)
  })
}
