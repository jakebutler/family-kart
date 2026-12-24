import { blend, brows, dig, egg, orbs, pill, Swing, twin } from './anatomy'
import { type Animal, jawOf } from './beaks'
import { pelt, scruff, tailOf } from './breed'
import { chain, type Clay, mix, mold, rise, split, type Triple } from './clay'
import { figure } from './figure'
import { MAT } from './mats'
import { dressArms, trunk } from './wear'

const WHITE = '#fffefa'
const GREY = '#8d9db4'
const SLATE = '#6b7b94'
const INK = '#1c2133'
const wave = Math.sin
const plume = (c: Clay) => c.as(MAT.feather, 0.35)

/** One feather that lies along +z, its shaft in the middle. */
export function feather(
  c: Clay,
  tone: Parameters<Clay['skin']>[0],
  long: number,
  wide: number,
  bend = 0,
  tip = 0.35,
) {
  plume(c).skin(
    tone,
    [
      [0, 0, 0, wide * 0.45, 0.008],
      [0, bend * 0.15, long * 0.3, wide * 0.95, 0.009],
      [0, bend * 0.5, long * 0.68, wide, 0.008],
      [0, bend * 0.85, long * 0.92, wide * tip * 1.6, 0.006],
      [0, bend, long, 0, 0],
    ],
    { steps: 7, sides: 10, cup: -0.35, flat: true },
  )
}

/** Three feathers for a hand. */
export function quills(tone: Parameters<Clay['skin']>[0], root: string) {
  return (c: Clay, r: number) => {
    pelt(c, 0.018).ball(root, 0, 0, 0, r * 0.8, r * 0.62, r * 0.9)
    for (const u of [-1, 0, 1])
      plume(c)
        .at(u * r * 0.5, r * 0.12, -r * 0.3, { y: Math.PI - u * 0.22 })
        .skin(
          tone,
          [
            [0, 0, 0, r * 0.34, r * 0.2],
            [0, r * 0.1, r * 0.7, r * 0.42, r * 0.16],
            [0, -r * 0.2, r * 1.25, r * 0.3, r * 0.12],
            [0, -r * 0.5, r * 1.5, 0, 0],
          ],
          { steps: 7, sides: 10, flat: true },
        )
  }
}

/** Captain Gil: folded grey wings with black tips, and a beak for hot chips. */
export const gull: Animal = (seat, wear) => {
  const f = figure(seat, {
    skull: { w: 0.42, h: 0.41, d: 0.42 },
    neck: [0.46, -0.05],
    chest: [0.4, 0.36],
    collar: 0.33,
  })
  trunk(f, wear, { paint: WHITE, fur: 0.026 }, 0.56)
  mold(f.head, (c) => {
    pelt(c, 0.02).sculpt(
      (x, y, z) => {
        const eye = Math.hypot((Math.abs(x) - 0.17) / 0.13, (y - 0.47) / 0.13)
        return split(
          mix(
            WHITE,
            '#d9e2ec',
            rise(0.1, 0.4, z) * 0.7 + rise(0.2, 0, y) * 0.4,
          ),
          '#e6ebf2',
          -1,
          undefined,
          1 - 0.6 * rise(1.3, 0.9, eye) * rise(0.1, -0.1, z),
        )
      },
      dig(
        0.07,
        blend(
          0.14,
          egg(0, 0.43, 0.02, 0.41, 0.39, 0.41),
          egg(0, 0.05, 0.0, 0.33, 0.24, 0.32),
          egg(0, 0.35, -0.26, 0.17, 0.14, 0.14),
        ),
        twin(egg(0.18, 0.49, -0.49, 0.105, 0.105, 0.12)),
      ),
      [0, 0.28, 0],
      0.8,
      { fine: 1.45, front: 1.1 },
    )
    // Rows of small feathers lie over each other down to the scarf.
    const row = (
      egg: Parameters<typeof scruff>[1],
      up: number,
      n: number,
      long = 0.2,
    ) =>
      scruff(
        c,
        egg,
        [
          {
            up,
            n,
            spread: 2.8,
            long,
            wide: 0.088,
            tone: (_x: number, y: number) => {
              const top = egg[0] + egg[3] * wave(up)
              return mix(WHITE, '#b4c5d8', rise(-0.03, -0.18, y - top))
            },
          },
        ],
        0.012,
      )
    row([0.2, 0, 0.375, 0.36, 0.36], -0.5, 8)
    row([0.28, 0, 0.385, 0.42, 0.37], -0.22, 9)
    row([0.43, 0.02, 0.41, 0.39, 0.41], -0.22, 8)
    row([0.43, 0.02, 0.41, 0.39, 0.41], 0.12, 9)
    beakOf(c)
  })
  jawOf(f, [0, 0.29, -0.28], (c) => {
    c.as(MAT.skin, 0.6, 0, 0.1).skin(
      (u) => split('#f39a1c', '#e2321f', (0.13 - Math.abs(u - 0.68)) * 9),
      [
        [0, 0, 0.06, 0.115, 0.05],
        [0, -0.012, -0.16, 0.09, 0.052],
        [0, -0.022, -0.32, 0.055, 0.045],
        [0, -0.012, -0.42, 0.022, 0.02],
        [0, -0.008, -0.45, 0, 0],
      ],
      { steps: 12, sides: 14 },
    )
  })
  orbs(f, {
    at: [0.185, 0.49, -0.315],
    r: 0.112,
    size: [1, 1.06, 0.8],
    iris: '#f3c02a',
    big: 0.72,
    out: 0.46,
    lid: '#e9eef4',
    rim: '#d8452c',
    rest: 0.18,
    skin: (c) => c.as(MAT.skin, 0.2),
  })
  brows(f, [0.18, 0.655, -0.345], 0.085, 0.022, '#8d9db4', { tilt: -0.12 })
  dressArms(
    f,
    wear,
    {
      paint: (u: number) => mix(GREY, '#c3cedc', u),
      mat: (c) => pelt(c, 0.018),
      hand: quills((u: number) => mix('#c3cedc', WHITE, u), '#aab7c8'),
      r: 0.1,
    },
    { thick: [0.1, 0.082, 0.064] },
  )
  for (const s of [1, -1]) {
    // Half open, so that everyone sees them: rows of feathers, black at the tip.
    const line: Triple[] = [
      [0, 0, 0],
      [s * 0.3, 0.1, 0.03],
      [s * 0.62, 0.05, 0.14],
    ]
    const links = chain(f.torso, [s * 0.3, 0.32, 0.12], line, (pen) => {
      const c = s > 0 ? pen : pen.at(0, 0, 0, {}, [-1, 1, 1])
      const at = (u: number): Triple => [
        0.72 * u,
        0.11 * wave(u * 2.6) - 0.05 * u * u,
        0.02 + 0.17 * u * u,
      ]
      pelt(c, 0.016).skin(
        (u) => mix(GREY, SLATE, u),
        [0, 0.25, 0.5, 0.75, 0.95].map((u) => [
          ...at(u),
          0.062 - 0.035 * u,
          0.05 - 0.03 * u,
        ]),
        { steps: 12, across: [0, 0, 1] },
      )
      // Long ones below, then two rows that cover their roots.
      for (const [row, n, long, wide, up] of [
        [0, 11, 0.42, 0.064, -0.014],
        [1, 10, 0.25, 0.058, 0.012],
        [2, 9, 0.15, 0.052, 0.034],
      ])
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n
          const [x, y, z] = at(u)
          const far = u > 0.62
          const l = long * (row ? 1 : 0.8 + 0.5 * u * u)
          feather(
            c.at(x, y + up, z, {
              x: 0.12 - row * 0.07,
              y: 0.15 + u * 0.95,
              z: -0.05,
            }),
            (k) =>
              row === 0
                ? far
                  ? split(INK, WHITE, (k - 0.9) * 16)
                  : split(SLATE, WHITE, (k - 0.72) * 10)
                : row === 1
                  ? split(GREY, WHITE, (k - 0.86) * 9)
                  : mix('#a3b1c5', GREY, k),
            l,
            wide,
            -0.03,
          )
        }
    })
    const lag = new Swing(0.08, 0.12)
    f.moves.push((b) => {
      const { t, pace, joy, woe, air } = b
      const flap = Math.max(joy, air * 0.7)
      const late = lag.step(b.turn, b)
      const beat = wave(t * 15)
      links[0].rotation.set(
        0.3 - flap * 0.3,
        -s * (0.6 - 0.15 * pace - flap * 0.6),
        s *
          (0.14 * pace +
            0.05 * wave(t * 2.6) -
            0.6 * woe +
            flap * (0.3 + 0.6 * beat)) -
          late * 0.2,
      )
      links[1].rotation.set(
        0,
        -s * (0.35 * (1 - flap) - 0.1 * pace),
        s * (0.03 * pace * wave(t * 19) + flap * 0.45 * wave(t * 15 - 0.9)),
      )
    })
  }
  tailOf(
    f,
    [0, 0.04, 0.3],
    [
      [0, 0, 0],
      [0, 0.03, 0.16],
      [0, 0.05, 0.3],
    ],
    (c) => {
      pelt(c, 0.026).ball(WHITE, 0, 0, 0.02, 0.16, 0.11, 0.17)
      for (let i = 0; i < 7; i++) {
        const u = i / 3 - 1
        feather(
          c.at(u * 0.05, 0.02 + 0.012 * (i % 2), 0.06, {
            y: u * 0.55,
            x: -0.08,
          }),
          (k) => mix('#e4eaf1', WHITE, k),
          0.4 - 0.05 * u * u,
          0.075,
          0.02,
          0.7,
        )
      }
    },
    { wag: 0.12, speed: 3, lift: 0.35 },
  )
  return f
}

/** The upper beak: long, yellow, hooked. */
function beakOf(c: Clay) {
  const p = c.as(MAT.skin, 0.62, 0, 0.1)
  p.sculpt(
    (_x, y, z) =>
      mix(
        '#ffb21f',
        '#ff8f0e',
        rise(-0.6, -0.82, z) + rise(0.4, 0.34, y) * 0.3,
      ),
    dig(
      0.02,
      blend(
        0.06,
        pill([0, 0.37, -0.3], [0, 0.355, -0.64], 0.115, 0.07),
        pill([0, 0.34, -0.7], [0, 0.265, -0.79], 0.062, 0.026),
      ),
      blend(
        0.01,
        egg(0, 0.2, -0.45, 0.3, 0.09, 0.28),
        twin(egg(0.075, 0.4, -0.5, 0.05, 0.012, 0.035)),
      ),
    ),
    [0, 0.36, -0.48],
    0.42,
    { fine: 1.7 },
  )
}
