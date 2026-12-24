import type { Role } from '../../cast'
import { swingFlipper } from '../../pinball'
import { PAW } from '../../../../gp/courses/rosemary'
import {
  across,
  boing,
  brass,
  type Clay,
  clamp,
  cloth,
  cos,
  eyes,
  fuzz,
  gaze,
  get,
  glow,
  hypot,
  letters,
  limb,
  MAT,
  max,
  min,
  mix,
  model,
  named,
  paint,
  PI,
  type Rib,
  rise,
  rubber,
  sin,
  split,
  sway,
  wet,
  wire,
  wood,
} from './critter'
import { blend, dig, egg, pill, twin } from '../../../cast/anatomy'
import { mane, snout } from '../../../cast/breed'

/** What moves in the living room, where karts are as small as toys. */

const RED = '#d3202f'
const GREEN = '#1f8a4c'
const BLUE = '#2a62d8'
const YELLOW = '#ffc02e'
const PINE = '#e2b178'

// ------------------------------------------------------------ the toy train

const wheel = (c: Clay, r: number, tone = YELLOW) => {
  wood(c, 0.7).disc(tone, 0, 0, 0, r, 0.09, 'x', 0.02)
  wood(c, 0.7).disc('#ffffff', 0.045, 0, 0, r * 0.62, 0.02, 'x', 0.005)
  brass(c).ball('#e8b54a', 0.06, 0, 0, r * 0.2)
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * PI * 2
    wood(c).ball(RED, 0.055, sin(a) * r * 0.42, cos(a) * r * 0.42, r * 0.1)
  }
}

/** An engine and two wagons, 3.25 long, which pull 13 metres of trouble. */
const train = model(4, (root) => {
  const engine = named(limb(root, 0, 0, 0), 'car0')
  limb(engine, 0, 0, 0, (c) => {
    const w = wood(c, 0.75)
    w.soft(RED, 0, 0.26, -0.95, 0.56, 0.12, 1.2, 0.04)
    // A cow catcher, ready for cats.
    for (let k = -3; k <= 3; k++)
      w.rod(
        YELLOW,
        [k * 0.075, 0.24, -1.55],
        [k * 0.095, 0.06, -1.72],
        0.024,
        0.02,
        8,
      )
    w.soft(YELLOW, 0, 0.06, -1.73, 0.66, 0.05, 0.05, 0.02)
    const p = paint(c, 0.1)
    p.at(0, 0.56, -0.62, { x: -PI / 2 }).lathe(GREEN, 0, 0, 0, [
      [0, 0],
      [0.27, 0],
      [0.27, 0.8],
    ])
    paint(c)
      .at(0, 0.56, -1.42, { x: -PI / 2 })
      .lathe('#20232b', 0, 0, 0, [
        [0.29, 0],
        [0.3, 0.02],
        [0.3, 0.13],
        [0.27, 0.17],
        [0, 0.18],
      ])
    for (const z of [-0.72, -0.98, -1.24])
      brass(c).hoop('#f0c358', 0, 0.56, z, 0.273, 0.016, { x: PI / 2 })
    // Funnel, dome and a whistle.
    p.lathe(RED, 0, 0.78, -1.36, [
      [0.08, 0],
      [0.09, 0.26],
      [0.17, 0.42],
    ])
    brass(c).lathe('#f0c358', 0, 1.19, -1.36, [
      [0.168, 0],
      [0.19, 0.02],
      [0.18, 0.06],
      [0.13, 0.05],
      [0.12, 0],
    ])
    brass(c).lathe('#f0c358', 0, 0.79, -0.98, [
      [0.12, 0],
      [0.13, 0.06],
      [0.1, 0.13],
      [0.03, 0.17],
      [0, 0.17],
    ])
    brass(c).rod('#f0c358', [0.1, 0.8, -0.78], [0.1, 0.98, -0.78], 0.022, 0.03)
    // The cab, with a roof like a biscuit.
    const cab = p
    cab.soft(RED, 0, 0.52, -0.44, 0.62, 0.42, 0.42, 0.03)
    for (const x of [-0.28, 0.28])
      for (const z of [-0.62, -0.26])
        cab.soft(RED, x, 0.92, z, 0.06, 0.42, 0.06, 0.015)
    p.soft(YELLOW, 0, 1.16, -0.44, 0.76, 0.07, 0.6, 0.035)
    p.soft('#ffd766', 0, 1.2, -0.44, 0.6, 0.05, 0.44, 0.025)
    for (const x of [-0.314, 0.314])
      letters(
        c
          .as(MAT.paint, 0.8)
          .at(x, 0.42, -0.44, { y: x > 0 ? PI / 2 : -PI / 2 }),
        '#ffe9b0',
        '25',
        0.22,
        0.02,
      )
  })
  // Its face, which has seen what comes.
  const face = limb(engine, 0, 0.56, -1.6, (c) => {
    wet(c, 0.6).ball('#ff8d5c', 0, -0.03, -0.03, 0.07, 0.06, 0.06)
    wire(
      c.as(MAT.skin, 0.4),
      '#2a1418',
      0.014,
      [
        [-0.13, -0.1, -0.0],
        [-0.07, -0.155, -0.012],
        [0, -0.172, -0.016],
        [0.07, -0.155, -0.012],
        [0.13, -0.1, -0.0],
      ],
      14,
      6,
    )
    for (const s of [-1, 1])
      c.as(MAT.skin, 0.2).ball(
        '#ff7a86',
        s * 0.18,
        -0.07,
        0.01,
        0.045,
        0.03,
        0.012,
      )
  })
  eyes(face, {
    at: [0.1, 0.07, -0.0],
    r: 0.075,
    iris: '#1d1a24',
    lid: '#2c313c',
    skin: (c) => paint(c),
    big: 0.8,
    out: 0.1,
  })
  // The driver is a wooden peg with a cap.
  const man = named(limb(engine, 0, 0.74, -0.42), 'man')
  limb(man, 0, 0, 0, (c) => {
    wood(c).lathe(BLUE, 0, 0, 0, [
      [0.12, 0],
      [0.13, 0.05],
      [0.09, 0.18],
      [0.05, 0.2],
    ])
    wood(c).ball(PINE, 0, 0.27, 0, 0.095)
    wood(c).dome('#35507e', 0, 0.29, 0, 0.1, 0.09, 0.1, 0)
    wood(c).soft('#35507e', 0, 0.3, -0.1, 0.12, 0.016, 0.08, 0.007)
    for (const s of [-1, 1])
      wood(c).ball('#241a18', s * 0.034, 0.28, -0.09, 0.012)
  })
  const load = [
    (c: Clay) => {
      const tones = [RED, BLUE, GREEN]
      ;[-0.24, 0.02, 0.27].forEach((z, k) => {
        const [x, y, a] = [
          [0.02, 0.56, 0.1],
          [-0.02, 0.56, -0.12],
          [0.01, 0.56, 0.2],
        ][k]
        const p = wood(c, 0.7).at(x, y, z, { y: a })
        p.soft(PINE, 0, 0, 0, 0.3, 0.3, 0.24, 0.03)
        for (const s of [-1, 1]) {
          p.soft(tones[k], s * 0.151, 0, 0, 0.012, 0.25, 0.2, 0.006)
          letters(
            p.at(s * 0.16, -0.08, 0, { y: (s * PI) / 2 }),
            '#fff6dd',
            'E',
            0.17,
            0.012,
          )
        }
      })
      wood(c, 0.7)
        .at(0.0, 0.83, 0, { y: 0.5 })
        .soft(YELLOW, 0, 0, 0, 0.24, 0.22, 0.24, 0.03)
    },
    (c: Clay) => {
      const tones = [RED, '#ffffff', GREEN, YELLOW, '#ff7ac4', BLUE]
      for (let k = 0; k < 15; k++) {
        const a = k * 2.4
        const r = 0.05 + (k % 5) * 0.045
        const y = 0.44 + (k > 8 ? 0.13 : 0) + (k > 12 ? 0.1 : 0)
        c.as(MAT.paint, 1).ball(
          (_x, v) =>
            Math.floor((v + 1) * 2.5) % 2
              ? tones[k % 6]
              : mix(tones[k % 6], '#ffffff', 0.55),
          sin(a) * r * 0.9,
          y,
          cos(a) * r * 1.5,
          0.085,
        )
      }
      wire(
        c.as(MAT.paint, 1),
        '#ffffff',
        0.035,
        [
          [0.1, 0.4, 0.22],
          [0.1, 0.7, 0.26],
          [0.1, 1.02, 0.3],
          [0.1, 1.13, 0.22],
          [0.1, 1.07, 0.12],
          [0.1, 0.97, 0.1],
        ],
        26,
      )
      for (let k = 0; k < 6; k++)
        c.as(MAT.paint, 1).hoop(
          RED,
          0.1,
          0.55 + k * 0.08,
          0.243 + k * 0.012,
          0.03,
          0.012,
          { x: 0.5 },
        )
    },
  ]
  load.forEach((fill, i) => {
    const car = named(limb(root, 0, 0, [0.28, 1.2][i]), `car${i + 1}`)
    limb(car, 0, 0, 0, (c) => {
      const tone = [BLUE, YELLOW][i]
      const w = wood(c, 0.75)
      w.soft(tone, 0, 0.27, 0, 0.6, 0.1, 0.8, 0.03)
      for (const x of [-0.28, 0.28])
        w.soft(tone, x, 0.42, 0, 0.05, 0.24, 0.8, 0.02)
      for (const z of [-0.38, 0.38])
        w.soft(tone, 0, 0.42, z, 0.6, 0.24, 0.05, 0.02)
      for (const [z, t] of [
        [-0.45, RED],
        [0.45, BLUE],
      ] as const)
        c.as(MAT.paint, 0.8).disc(t, 0, 0.27, z, 0.06, 0.05, 'z', 0.012)
      brass(c).rod('#c9ccd4', [0, 0.27, 0.4], [0, 0.27, 0.56], 0.02)
      for (const x of [-0.31, 0.31])
        for (const z of [-0.24, 0, 0.24])
          c.as(MAT.paint, 0.8).ball(
            ['#ffffff', YELLOW, '#ffffff'][z > 0 ? 2 : z < 0 ? 0 : 1],
            x,
            0.42,
            z,
            0.014,
            0.05,
            0.05,
          )
      fill(c)
    })
  })
  const spots: [number, number, number][] = [
    [0, -1.3, 0.17],
    [0, -0.92, 0.17],
    [0, -0.46, 0.25],
    [1, -0.24, 0.17],
    [1, 0.24, 0.17],
    [2, -0.24, 0.17],
    [2, 0.24, 0.17],
  ]
  spots.forEach(([k, z, r], i) => {
    for (const s of [1, -1]) {
      const g = named(limb(get(root, `car${k}`), s * 0.33, r, z), `w${i}${s}`)
      limb(g, 0, 0, 0, (c) =>
        wheel(s > 0 ? c : c.at(0, 0, 0, {}, [-1, 1, 1]), r),
      )
    }
  })
  for (const s of [1, -1])
    named(
      limb(engine, s * 0.42, 0.17, -0.9, (c) =>
        brass(c).soft('#f0c358', 0, 0, 0, 0.03, 0.045, 0.9, 0.014),
      ),
      `rod${s}`,
    )
})

// -------------------------------------------------------- a cushion on springs

const coil = (c: Clay, x: number, z: number, r: number, tall: number) => {
  const pts: [number, number, number][] = []
  for (let k = 0; k <= 24; k++) {
    const a = (k / 24) * PI * 2 * 3
    pts.push([x + sin(a) * r, (k / 24) * tall, z + cos(a) * r])
  }
  wire(brass(c), '#d9dce3', 0.05, pts, 60, 8)
}

const cushion = model(1, (root) => {
  const nest = named(limb(root, 0, 0, 0), 'nest')
  limb(nest, 0, 0, 0, (c) => {
    for (const x of [-1.5, 0, 1.5])
      for (const z of [-1.5, 1.5]) coil(c, x, z, 0.42, 0.62)
  })
  const top = named(limb(root, 0, 0.52, 0), 'top')
  limb(top, 0, 0, 0, (c) => {
    const VELVET = '#f0439c'
    const dent = (x: number, z: number) => {
      let d = 0
      for (const bx of [-1.25, 0, 1.25])
        for (const bz of [-1.25, 0, 1.25])
          d += 0.2 * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / 0.16)
      return d
    }
    c.as(MAT.fur, 0.5, 0.012, 0.6).sculpt(
      (x, y, z) =>
        split(
          mix(VELVET, '#ff7dbd', rise(0, 0.5, y)),
          '#ffd35c',
          0.06 -
            abs3(max(abs3(x), abs3(z)) - 2.02) * 1.0 -
            0.4 * (y < 0 ? 1 : 0),
        ),
      (x, y, z) => {
        const q = [
          abs3(x) - 1.75,
          abs3(y - dent(x, z) * -1) - 0.1,
          abs3(z) - 1.75,
        ]
        const out = hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0))
        return out + min(0, max(q[0], q[1], q[2])) - 0.45
      },
      [0, 0, 0],
      3.2,
      { fine: 1.7, pole: [0, 1, 0], front: 1 },
    )
    for (const x of [-1.25, 0, 1.25])
      for (const z of [-1.25, 0, 1.25])
        c.as(MAT.cloth, 0.6).ball('#ffd35c', x, 0.41, z, 0.14, 0.08, 0.14)
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        for (let k = 0; k < 6; k++) {
          const a = PI * 0.25 + (k - 2.5) * 0.2
          cloth(c).skin(
            '#ffd35c',
            [
              [x * 2.0, 0, z * 2.0, 0.08],
              [
                x * (2.05 + sin(a) * 0.4),
                -0.16,
                z * (2.05 + cos(a) * 0.4),
                0.05,
              ],
              [
                x * (2.05 + sin(a) * 0.62),
                -0.4,
                z * (2.05 + cos(a) * 0.62),
                0.03,
              ],
            ],
            { steps: 4, sides: 5 },
          )
        }
  })
})
const abs3 = Math.abs

// ------------------------------------------------- an ornament that let go

const ornament = model(1.5, (root) => {
  const ball = named(limb(root, 0, 1, 0), 'ball')
  limb(ball, 0, 0, 0, (c) => {
    c.as(MAT.paint, 1, 0, 0.6).ball(
      (x, y, z) => {
        const a = Math.atan2(x, z)
        const band = 0.17 - abs3(y + 0.02 + 0.07 * sin(a * 8))
        return split(RED, '#ffe08a', band * 9)
      },
      0,
      0,
      0,
      0.96,
    )
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * PI * 2
      c.as(MAT.paint, 1).ball(
        '#ffffff',
        sin(a) * 0.86,
        0.42,
        cos(a) * 0.86,
        0.045,
      )
      c.as(MAT.paint, 1).ball(
        '#1fae6a',
        sin(a + 0.26) * 0.86,
        -0.42,
        cos(a + 0.26) * 0.86,
        0.06,
      )
    }
    brass(c).lathe('#f5cf6a', 0, 0.9, 0, [
      [0.22, 0],
      [0.23, 0.02],
      [0.23, 0.18],
      [0.18, 0.22],
      [0, 0.23],
    ])
    brass(c).hoop('#f5cf6a', 0, 1.22, 0, 0.11, 0.028, { x: PI / 2 })
    wet(c, 0.3).ball('#3a0d12', 0, -0.34, -0.87, 0.13, 0.17, 0.08)
  })
  eyes(ball, {
    at: [0.27, 0.16, -0.82],
    r: 0.21,
    iris: '#20161a',
    lid: '#a01522',
    skin: (c) => paint(c),
    big: 0.42,
    out: 0.3,
  })
})

// ------------------------------------------------------ teeth that wind up

const teeth = model(1.35, (root) => {
  const gum = '#e8384f'
  const arch = (c: Clay, y: number, up: number) => {
    wet(c, 0.9).sculpt(
      (x, py, z) => mix(gum, '#ff6f7d', rise(-0.2, 0.25, py * up) + 0 * x * z),
      dig(
        0.06,
        blend(
          0.12,
          pill([-0.42, y, 0.42], [-0.36, y, -0.16], 0.24),
          pill([0.42, y, 0.42], [0.36, y, -0.16], 0.24),
          pill([-0.3, y, -0.3], [0.3, y, -0.3], 0.25),
          egg(0, y + 0.06 * up, 0.2, 0.44, 0.17, 0.42),
        ),
        egg(0, y - 0.24 * up, 0.12, 0.3, 0.2, 0.5),
      ),
      [0, y + 0.03 * up, 0.06],
      0.95,
      { fine: 1.4 },
    )
    for (let k = -4; k <= 4; k++) {
      const u = k / 4
      const a = u * 1.45
      const [x, z] = [sin(a) * 0.52, -cos(a) * 0.56 + 0.08 + abs3(u) * 0.12]
      const big =
        abs3(k) === 0 || abs3(k) === 1 ? 1.1 : abs3(k) === 2 ? 1.18 : 1
      c.as(MAT.paint, 0.85).soft(
        k === 2 && up > 0 ? '#ffcf4a' : '#fffaf0',
        x,
        y - 0.27 * up,
        z,
        0.17,
        0.3 * big,
        0.13,
        0.05,
        { y: -a },
      )
    }
  }
  const feet = [1, -1].map((s) =>
    named(
      limb(root, s * 0.27, 0.32, 0.12, (c) => {
        rubber(c).rod('#2b2f3a', [0, 0.1, 0], [0, -0.2, 0], 0.05)
        paint(c).skin(
          '#ffb91f',
          [
            [0, -0.25, 0.2, 0.0],
            [0, -0.24, 0.14, 0.13, 0.08],
            [0, -0.23, -0.05, 0.17, 0.1],
            [0, -0.25, -0.28, 0.2, 0.07],
            [0, -0.27, -0.36, 0.0],
          ],
          { steps: 10, sides: 14 },
        )
      }),
      `foot${s}`,
    ),
  )
  void feet
  const all = named(limb(root, 0, 0.78, 0), 'all')
  limb(all, 0, 0, 0, (c) => arch(c, -0.16, -1))
  const lid = named(limb(all, 0, 0.02, 0.5), 'jaw')
  limb(lid, 0, 0, -0.5, (c) => arch(c, 0.24, 1))
  eyes(lid, {
    at: [0.2, 0.66, -0.62],
    r: 0.2,
    iris: '#1a1a22',
    lid: '#ff5a6e',
    skin: (c) => paint(c),
    big: 0.36,
    out: 0.06,
  })
  const key = named(limb(all, 0, 0.1, 0.66), 'key')
  limb(key, 0, 0, 0, (c) => {
    const p = brass(c)
    p.rod('#f0c358', [0, 0, -0.1], [0, 0, 0.3], 0.045)
    for (const s of [-1, 1])
      p.hoop('#f0c358', s * 0.2, 0, 0.4, 0.17, 0.055, { x: PI / 2 })
  })
})

// ------------------------------------------------------------------ the dog

const GOLDEN = '#d9a058'
const CREAM = '#f7dfb2'
const EAR = '#b87a35'

/**
 * Asleep since breakfast, with his chin on the floor. He is the size of a bus
 * from here. When he breathes in, everything loose comes along.
 */
const dog = model(
  3.1,
  (root) => {
    const body = named(limb(root, 0, 0, 1.15), 'body')
    limb(body, 0, 0, 0, (c) => {
      fuzz(c, 0.075).sculpt(
        (x, y, z) =>
          mix(
            CREAM,
            GOLDEN,
            rise(0.1, 0.55, y - 0.1 * sin(x * 9) * sin(z * 7)),
          ),
        blend(
          0.3,
          egg(0, 0.5, 0.2, 0.75, 0.62, 0.95),
          egg(0.1, 0.55, 1.05, 0.72, 0.6, 0.72),
          egg(0, 0.52, -0.55, 0.56, 0.5, 0.5),
          twin(egg(0.62, 0.25, 1.05, 0.34, 0.27, 0.55)),
        ),
        [0, 0.45, 0.4],
        2.6,
        { fine: 1.2 },
      )
      // Hind feet that stick out behind.
      c.both((p) =>
        fuzz(p, 0.05).skin(
          (u) => mix(GOLDEN, CREAM, u),
          [
            [0.62, 0.16, 1.3, 0.2, 0.16],
            [0.78, 0.12, 0.95, 0.17, 0.13],
            [0.86, 0.12, 0.62, 0.2, 0.14],
            [0.88, 0.1, 0.42, 0],
          ],
          { steps: 10 },
        ),
      )
    })
    const tail = named(limb(root, 0.35, 0.3, 2.75), 'tail')
    limb(tail, 0, 0, 0, (c) =>
      fuzz(c, 0.11).skin(
        (u) => mix(GOLDEN, CREAM, u * 1.1),
        [
          [0, 0.1, -0.35, 0.14],
          [0.1, 0.02, 0.05, 0.2, 0.2],
          [0.4, -0.06, 0.4, 0.26, 0.22],
          [0.85, -0.1, 0.5, 0.2, 0.18],
          [1.15, -0.12, 0.42, 0],
        ],
        { steps: 18, across: [0, 1, 0] },
      ),
    )
    // Front paws on either side of his chin.
    limb(root, 0, 0, 0, (c) =>
      c.both((p) => {
        fuzz(p, 0.05).skin(
          (u) => mix(GOLDEN, CREAM, u * 1.2),
          [
            [0.5, 0.34, 0.85, 0.2],
            [0.62, 0.2, 0.4, 0.19, 0.17],
            [0.66, 0.17, -0.1, 0.18, 0.15],
            [0.66, 0.17, -0.42, 0.23, 0.17],
            [0.66, 0.14, -0.66, 0],
          ],
          { steps: 14 },
        )
        for (const k of [-1, 0, 1]) {
          fuzz(p, 0.03).ball(
            CREAM,
            0.66 + k * 0.12,
            0.12,
            -0.6 + abs3(k) * 0.04,
            0.085,
            0.1,
            0.13,
          )
          wet(p, 0.7).ball(
            '#2a2023',
            0.66 + k * 0.12,
            0.08,
            -0.74 + abs3(k) * 0.04,
            0.03,
            0.03,
            0.05,
          )
        }
      }),
    )
    const head = named(limb(root, 0, 0.12, 0.15), 'head')
    limb(head, 0, 0, 0, (c) => {
      fuzz(c, 0.045).sculpt(
        (x, y, z) =>
          mix(
            GOLDEN,
            CREAM,
            max(
              rise(-0.35, -0.8, z) * rise(0.55, 0.2, y),
              rise(0.12, 0, abs3(x)) * rise(0, -0.4, z) * 0.7,
              rise(0.2, 0.05, y),
            ),
          ),
        blend(
          0.13,
          egg(0, 0.42, 0, 0.48, 0.42, 0.46),
          twin(egg(0.27, 0.27, -0.12, 0.23, 0.2, 0.26)),
          pill([0, 0.27, -0.3], [0, 0.24, -0.82], 0.23, 0.17),
          twin(egg(0.12, 0.17, -0.72, 0.15, 0.13, 0.22)),
        ),
        [0, 0.33, -0.1],
        1.15,
        { fine: 1.4 },
      )
      mane(fuzz(c, 0.05), (_x, y) => mix(CREAM, GOLDEN, rise(0.1, 0.5, y)), [
        {
          n: 16,
          long: 0.42,
          wide: 0.13,
          at: (u) => [
            sin((u - 0.5) * 4.4) * 0.42,
            0.34 + cos((u - 0.5) * 4.4) * 0.3,
            0.22,
          ],
          way: (u) => [
            sin((u - 0.5) * 4.4) * 0.8,
            cos((u - 0.5) * 4.4) * 0.5 - 0.2,
            0.9,
          ],
        },
      ])
      // Shut eyes: two happy arcs with brows over them.
      c.both((p) => {
        wire(
          wet(p, 0.3),
          '#2a1a16',
          0.016,
          [
            [0.12, 0.45, -0.435],
            [0.17, 0.415, -0.45],
            [0.23, 0.41, -0.425],
            [0.29, 0.44, -0.37],
          ],
          12,
          6,
        )
        fuzz(p, 0.03).ball(CREAM, 0.17, 0.6, -0.36, 0.07, 0.035, 0.05, {
          z: -0.3,
        })
      })
      // A tongue on the floorboards.
      wet(c, 0.9).skin(
        '#f27a90',
        [
          [0.1, 0.1, -0.7, 0.07, 0.03],
          [0.16, 0.02, -0.86, 0.1, 0.02],
          [0.2, -0.09, -0.98, 0.11, 0.02],
          [0.22, -0.105, -1.12, 0.08, 0.018],
          [0.22, -0.11, -1.18, 0],
        ],
        { steps: 14, sides: 12 },
      )
    })
    const nose = named(limb(head, 0, 0.36, -0.98), 'nose')
    limb(nose, 0, 0, 0, (c) => snout(c, '#241c20', 0, 0, 0, 0.12, 0.9))
    for (const s of [1, -1]) {
      named(
        limb(head, s * 0.13, 0.15, -0.72, (c) =>
          fuzz(c, 0.03).ball(CREAM, 0, 0, 0, 0.15, 0.13, 0.2),
        ),
        `lip${s}`,
      )
      const e = named(limb(head, s * 0.36, 0.66, 0.06), `ear${s}`)
      limb(e, 0, 0, 0, (c) =>
        fuzz(c, 0.06).skin(
          (u) => mix(GOLDEN, EAR, u * 1.4),
          [
            [-s * 0.08, 0.02, 0, 0.1, 0.07],
            [s * 0.08, -0.06, -0.02, 0.19, 0.08],
            [s * 0.2, -0.3, -0.04, 0.24, 0.07],
            [s * 0.24, -0.54, -0.06, 0.17, 0.06],
            [s * 0.24, -0.68, -0.07, 0],
          ],
          { steps: 14, across: [0, 0, 1] },
        ),
      )
    }
    // A collar with bells on, because it is Christmas.
    limb(root, 0, 0.42, 0.5, (c) => {
      cloth(c, 0.8).hoop(
        RED,
        0,
        0,
        0,
        0.5,
        0.07,
        { x: PI / 2 - 0.25 },
        PI * 2,
        1.2,
      )
      for (let k = -2; k <= 2; k++) {
        const a = PI + k * 0.42
        brass(c).ball(
          '#f5cf6a',
          sin(a) * 0.55,
          -cos(a) * -0.5 + 0.0,
          -0.12,
          0.07,
        )
      }
    })
  },
  { furry: true, weave: 1.6 },
)

// ------------------------------------------------- a cat under the sofa

const TABBY = '#97a0b4'
const STRIPE = '#565d72'
const MITTEN = '#fff6e6'

/** An arm out of the dark, with tinsel round its wrist. The tip is at -z. */
const catpaw = model(
  3,
  (root) => {
    limb(root, 0, 0, 0, (c) => {
      fuzz(c, 0.07).skin(
        (u) =>
          u > 0.8
            ? MITTEN
            : mix(
                TABBY,
                STRIPE,
                rise(0.1, 0.5, sin(u * 52) + 0.3 * sin(u * 17)),
              ),
        [
          [0, 0.62, 4.2, 0.46, 0.46],
          [0, 0.66, 2.6, 0.46, 0.46],
          [0, 0.74, 1.5, 0.42, 0.44],
          [0, 0.66, 0.6, 0.35, 0.38],
          [0, 0.5, -0.1, 0.3, 0.32],
          [0, 0.4, -0.55, 0.31, 0.31],
          [0, 0.37, -0.95, 0.43, 0.35],
          [0, 0.34, -1.24, 0.42, 0.31],
          [0, 0.31, -1.46, 0],
        ],
        { steps: 60, sides: 22 },
      )
      // Tinsel from the tree, and one small bell. She was never there.
      for (let k = 0; k < 26; k++) {
        const a = (k / 26) * PI * 2
        const q = 0.36 + 0.05 * sin(k * 2.4)
        brass(c).ball(
          k % 3 ? '#46c07a' : '#ffe08a',
          sin(a) * q,
          0.42 + cos(a) * q,
          -0.36 + 0.06 * sin(k * 1.7),
          0.05,
        )
      }
      brass(c).ball('#f5cf6a', 0.34, 0.14, -0.5, 0.11)
    })
    const toes = named(limb(root, 0, 0.29, -1.22), 'toes')
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 0.225
      const z = -0.12 + abs3(k - 1.5) * 0.07
      limb(toes, 0, 0, 0, (c) => {
        fuzz(c, 0.04).ball(MITTEN, x, -0.03, z, 0.155, 0.19, 0.24)
        wet(c, 0.6).ball('#ff9fae', x, -0.13, z - 0.1, 0.07, 0.05, 0.08)
      })
      named(
        limb(toes, x, 0, z - 0.12, (c) =>
          wet(c, 0.95).skin(
            '#fff3dc',
            [
              [0, 0, 0.06, 0.035],
              [0, 0.03, -0.1, 0.028],
              [0, -0.03, -0.22, 0.004],
            ],
            { steps: 8, sides: 7 },
          ),
        ),
        `claw${k}`,
      )
    }
  },
  { furry: true, weave: 1.6 },
)

/** Her face in the dark, below the sofa. The eyes come first. */
export const lurker = model(
  2.1,
  (root) => {
    const head = named(limb(root, 0, 0.8, 0), 'head')
    limb(head, 0, 0, 0, (c) => {
      fuzz(c, 0.06).sculpt(
        (x, y, z) =>
          mix(
            mix(
              TABBY,
              STRIPE,
              rise(0.2, 0.7, sin(abs3(x) * 11 + y * 9) * rise(-0.1, 0.4, y)),
            ),
            MITTEN,
            max(
              rise(0.14, 0.02, abs3(x)) * rise(0.5, 0.1, y),
              rise(0, -0.24, y),
            ) * rise(-0.3, -0.6, z),
          ),
        blend(
          0.16,
          egg(0, 0, 0, 0.86, 0.72, 0.7),
          twin(egg(0.36, -0.24, -0.4, 0.34, 0.27, 0.34)),
          twin(pill([0.5, 0.4, 0], [0.68, 0.86, 0.02], 0.26, 0.05)),
        ),
        [0, 0.1, 0],
        1.3,
        { fine: 1.4 },
      )
      wet(c, 0.7).ball('#ff9fae', 0, -0.12, -0.74, 0.09, 0.06, 0.06)
      for (const s of [1, -1])
        for (const k of [-1, 0, 1])
          wire(
            wet(c, 0.6),
            '#ffffff',
            0.012,
            [
              [s * 0.34, -0.22, -0.68],
              [s * 0.9, -0.16 + k * 0.1, -0.8],
              [s * 1.35, -0.2 + k * 0.24, -0.72],
            ],
            10,
            5,
          )
    })
    eyes(head, {
      at: [0.36, 0.14, -0.52],
      r: 0.25,
      iris: '#c8f04a',
      white: '#e9ffb0',
      lid: STRIPE,
      big: 0.86,
      slit: 0.5,
      out: 0.2,
    })
  },
  { furry: true, weave: 1.5 },
)

// ------------------------------------------ one slipper, left where it fell

const PLUSH = '#8fc6f2'
const INNER = '#ffc2d6'

/** A rabbit for the left foot of somebody very large. */
const slipper = model(
  2.15,
  (root) => {
    const all = named(limb(root, 0, 0, 0), 'all')
    limb(all, 0, 0, 0, (c) => {
      rubber(c).soft('#fff3dc', 0, 0.07, 0.1, 1.24, 0.14, 2.5, 0.06)
      fuzz(c, 0.05).sculpt(
        (x, y, z) =>
          split(
            PLUSH,
            INNER,
            0.04 - egg(0, 0.86, 0.5, 0.47, 0.6, 0.72)(x, y, z),
          ),
        dig(
          0.1,
          blend(
            0.25,
            egg(0, 0.42, -0.55, 0.66, 0.5, 0.72),
            egg(0, 0.36, 0.55, 0.58, 0.36, 0.78),
          ),
          egg(0, 0.86, 0.5, 0.4, 0.56, 0.64),
        ),
        [0, 0.4, 0],
        1.5,
        { fine: 1.4 },
      )
      // A face on the toe.
      fuzz(c, 0.03).ball(MITTEN, 0, 0.36, -1.12, 0.3, 0.2, 0.2)
      wet(c, 0.8).ball('#ff7f9c', 0, 0.5, -1.27, 0.09, 0.07, 0.06)
      for (const s of [1, -1])
        cloth(c, 0.4).soft(
          '#ffffff',
          s * 0.07,
          0.24,
          -1.3,
          0.11,
          0.17,
          0.05,
          0.02,
        )
    })
    eyes(all, {
      at: [0.29, 0.74, -0.98],
      r: 0.17,
      iris: '#2a62d8',
      lid: PLUSH,
      out: 0.3,
      up: 0.25,
    })
    for (const s of [1, -1])
      named(
        limb(all, s * 0.27, 0.92, -0.62, (c) => {
          fuzz(c, 0.045).skin(
            PLUSH,
            [
              [0, -0.06, 0, 0.1, 0.07],
              [s * 0.05, 0.3, 0.04, 0.2, 0.08],
              [s * 0.12, 0.72, 0.1, 0.22, 0.08],
              [s * 0.22, 1.06, 0.16, 0.13, 0.06],
              [s * 0.27, 1.2, 0.18, 0],
            ],
            { steps: 16, across: [0, 0, 1] },
          )
          fuzz(c, 0.02).skin(
            INNER,
            [
              [s * 0.02, 0.1, -0.06, 0.05, 0.03],
              [s * 0.06, 0.36, -0.05, 0.12, 0.03],
              [s * 0.12, 0.72, 0.01, 0.13, 0.03],
              [s * 0.2, 0.98, 0.09, 0],
            ],
            { steps: 10, across: [0, 0, 1] },
          )
        }),
        `ear${s}`,
      )
  },
  { furry: true, weave: 1.4 },
)

/** One of the marbles that run down the tower for ever. */
export const glassy = (c: string, d: string) =>
  model(0.72, (root) => {
    limb(root, 0, 0, 0, (p) =>
      p
        .as(MAT.paint, 1, 0, 0.4)
        .ball(
          (x, y, z) => split(c, d, sin(Math.atan2(x, z) * 2 + y * 3.4) * 1.6),
          0,
          0,
          0,
          1,
        ),
    )
  })

export const HOME: Record<string, Role> = {
  catpaw: {
    make: catpaw,
    radius: 12,
    always: true,
    reach: 150,
    play(o, p, f, m) {
      swingFlipper(o, p, f, PAW)
      const hit = f.struck?.(p.id) ?? 0
      // Claws come out before she strikes. Until then the toes play.
      m.a += ((p.cue || p.active || hit > 0 ? 1 : 0) - m.a) * min(1, f.dt * 9)
      const toes = get(o, 'toes')
      toes.rotation.x = 0.12 * sin(f.t * 3) * (1 - m.a) - 0.5 * m.a
      toes.scale.setScalar(1 + 0.16 * m.a)
      for (let k = 0; k < 4; k++) get(o, `claw${k}`).scale.setScalar(0.2 + m.a)
      o.position.y += m.a * 0.35 + 0.08 * sin(f.t * 2.2)
      o.rotation.z = 0.08 * sin(f.t * 1.3)
    },
  },
  slipper: {
    make: slipper,
    radius: 4,
    always: true,
    reach: 150,
    play(o, p, f, m) {
      const hit = f.struck?.(p.id) ?? 0
      if (hit > 0.96) m.b = f.t
      const u = clamp(1 - (f.t - m.b) / 1.1)
      const y = m.b ? boing(u) : 0
      // It looks back at whoever comes, a little surprised.
      o.rotation.y = -p.yaw + PI - 0.42
      get(o, 'all').scale.set(1 + y * 0.12, 1 - y * 0.24, 1 + y * 0.12)
      for (const s of [1, -1])
        get(o, `ear${s}`).rotation.set(
          0.1 * sin(f.t * 1.7 + s) - y * 0.9,
          0,
          s * (-0.1 - 0.05 * sin(f.t * 1.1 + s) - y * 0.5),
        )
      gaze(o, f.t, { shut: hit > 0.3 ? 0.7 : 0.05, x: sway(f.t, 2) * 0.5 })
    },
  },
  train: {
    make: train,
    radius: 7.5,
    reach: 150,
    play(o, p, f, m) {
      o.rotation.y = -p.yaw + across(p.vLat)
      const turn = m.far / 4
      for (const w of o.children)
        for (const g of w.children)
          if (g.name[0] === 'w') g.rotation.x = -turn / g.position.y
      for (const s of [1, -1])
        get(o, `rod${s}`).position.set(
          s * 0.42,
          0.17 + 0.07 * sin(turn / 0.17),
          -0.7 + 0.07 * cos(turn / 0.17),
        )
      for (let k = 0; k < 3; k++) {
        const car = get(o, `car${k}`)
        car.position.y = 0.012 * abs3(sin(turn * 5 + k))
        car.rotation.z = 0.02 * sin(turn * 2.6 + k * 1.7)
      }
      get(o, 'man').rotation.set(0, sway(f.t) * 0.9, 0.12 * sin(f.t * 6))
      gaze(o, f.t, { x: sway(f.t, 2) * 0.6, shut: 0 })
    },
  },
  cushion: {
    make: cushion,
    radius: 4,
    always: true,
    reach: 130,
    play(o, p, f, m) {
      const hit = f.struck?.(p.id) ?? 0
      if (hit > 0.96) m.b = f.t
      const u = clamp(1 - (f.t - m.b) / 1.1)
      const y = m.b ? boing(u) : 0
      const top = get(o, 'top')
      top.position.y = 0.52 + 0.5 * y + 0.02 * sin(f.t * 2)
      top.rotation.set(
        0.05 * sin(f.t * 1.4) + y * 0.12,
        0,
        0.04 * sin(f.t * 1.1),
      )
      top.scale.set(1 - y * 0.08, 1 + y * 0.35, 1 - y * 0.08)
      get(o, 'nest').scale.y = max(0.3, 0.86 + 0.8 * y)
    },
  },
  ornament: {
    make: ornament,
    radius: 3,
    reach: 130,
    play(o, p, f, m) {
      const g = get(o, 'ball')
      if (p.cue) {
        g.rotation.set(0, sin(f.t * 5) * 0.6, sin(f.t * 11) * 0.12)
        m.a = 0
      } else {
        m.a += f.dt * 9
        g.rotation.set(0.5 * sin(m.a * 0.7), m.a * 0.35, 0.5 * sin(m.a))
      }
      gaze(o, f.t, { shut: 0, y: -0.4, blink: false })
    },
  },
  windup: {
    make: teeth,
    radius: 2.4,
    always: true,
    reach: 120,
    play(o, p, f) {
      // It looks where it hops, and a little at whoever comes.
      o.rotation.y =
        -p.yaw + across(p.vLat) + PI + (p.vLat > 0 ? 0.75 : -0.75) + PI
      const step = f.t * 15
      const bite = abs3(sin(step * 0.8))
      get(o, 'jaw').rotation.x = 0.08 + bite * 0.55
      const all = get(o, 'all')
      all.position.y = 0.78 + abs3(sin(step * 0.5)) * 0.16
      all.rotation.z = 0.12 * sin(step * 0.5)
      for (const s of [1, -1]) {
        const g = get(o, `foot${s}`)
        const lift = sin(step * 0.5 + (s > 0 ? 0 : PI))
        g.position.y = 0.32 + max(0, lift) * 0.22
        g.rotation.x = max(0, lift) * 0.5
      }
      get(o, 'key').rotation.z = f.t * 6
      gaze(o, f.t, {
        shut: 0,
        x: sin(f.t * 21) * 0.5,
        y: cos(f.t * 17) * 0.4,
        blink: false,
      })
    },
  },
  snore: {
    make: dog,
    radius: 11,
    always: true,
    reach: 170,
    play(o, p, f, m) {
      // He lies by the wall with his nose at the edge of the road.
      const [x, z, yaw] = BED
      o.position.set(x, p.ground, z)
      o.rotation.set(0, yaw, 0)
      const pull = p.active ? min(1, p.u * 6, (1 - p.u) * 6) : 0
      m.a += ((p.active ? 1 : p.cue ? 0.25 : -0.12) - m.a) * min(1, f.dt * 2.4)
      const v = m.a
      get(o, 'body').scale.set(1 + v * 0.05, 1 + v * 0.13, 1)
      const head = get(o, 'head')
      head.rotation.x = -0.05 * v + 0.012 * sin(f.t * 31) * pull
      head.position.y = 0.12 + 0.03 * v
      get(o, 'nose').scale.setScalar(
        1 + 0.2 * pull + 0.05 * sin(f.t * 40) * pull,
      )
      const lap = f.lap > 2
      for (const s of [1, -1]) {
        const lip = get(o, `lip${s}`)
        // The way out flutters the lips.
        const out = !p.active && !p.cue ? 1 : 0
        lip.position.x = s * (0.13 + out * 0.035 * (1 + sin(f.t * 34 + s)))
        lip.scale.y = 1 + out * 0.12 * sin(f.t * 37 + s)
        get(o, `ear${s}`).rotation.set(
          0,
          0,
          s *
            (0.1 * v + 0.16 * pull + max(0, sin(f.t * 0.9 + s * 2) - 0.93) * 6),
        )
      }
      get(o, 'tail').rotation.y = lap
        ? 0.4 * sin(f.t * 6)
        : 0.12 * sin(f.t * 0.8)
    },
  },
}

/** Where the dog sleeps: x, z and which way he points. */
export const BED = [73.2, 7.2, 2.5] as const

export { hypot }
export type { Rib }
export const lamp = glow
