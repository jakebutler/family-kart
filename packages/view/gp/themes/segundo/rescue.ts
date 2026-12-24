// The airport's fire brigade. Nothing burns: they greet whoever takes off with
// an arch of water over the runway, as is the custom.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { type Bag, KIND } from '../../mesh'
import { person } from '../../people'
import { ball, hoop, pipe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { across, between, C, loft } from './draw'
import { FIELD } from './ground'

const LIME = '#c6e02f'
const DARK = '#1f252e'

/** The ends of the hoses, and which way they point: fx.ts lets water out. */
export const jets: {
  x: number
  y: number
  z: number
  dx: number
  dz: number
}[] = []

/** A shape in profile, `x` counting towards the front, drawn across the truck. */
function side(
  b: Bag,
  color: string,
  outline: readonly (readonly [number, number])[],
  half: number,
) {
  const from = b.pos.length
  plate(b, color, outline as [number, number][], -half, half)
  b.rework(from, (v) => v.set(-v.z, v.y, v.x))
}

/** A crash tender with six tall wheels. Its front looks along +z. */
export function tender(b: Bag, far: boolean) {
  b.kind = KIND.gloss
  // The tank, then the cab with its wide window.
  side(
    b,
    LIME,
    [
      [-5.2, 1.1],
      [2.1, 1.1],
      [2.1, 3.5],
      [-4.9, 3.5],
      [-5.2, 3.1],
    ],
    1.5,
  )
  side(
    b,
    LIME,
    [
      [2.2, 0.9],
      [5, 0.9],
      [5.3, 1.3],
      [5.2, 2],
      [4.2, 3.7],
      [2.2, 3.7],
    ],
    1.5,
  )
  side(
    b,
    '#1d3444',
    [
      [4, 2.05],
      [5.24, 2.05],
      [4.36, 3.5],
      [4, 3.5],
    ],
    1.42,
  )
  // Doors, and windows in them.
  for (const s of [-1, 1]) {
    b.box('#1d3444', s * 1.5, 2.75, 3.1, 0.08, 1.1, 1.3)
    b.box('#a9c21f', s * 1.5, 1.65, 3.1, 0.07, 0.9, 1.4)
    // Lockers with shutters, the drums of hose behind one of them open.
    for (let i = 0; i < 3; i++) {
      const z = 1 - i * 2.2
      if (i === 1) {
        b.box(DARK, s * 1.48, 2.3, z, 0.08, 1.6, 1.8)
        hoop(b, C.red, s * 1.54, 2.3, z, 0.66, 0.26, 0.2, far ? 9 : 26)
        hoop(b, '#f7f4ec', s * 1.56, 2.3, z, 0.3, 0.16, 0.22, far ? 8 : 18)
      } else {
        b.box('#dfe5ec', s * 1.5, 2.3, z, 0.08, 1.6, 1.8)
        if (!far)
          for (let k = 0; k < 7; k++)
            b.box('#b8c2cd', s * 1.53, 1.68 + k * 0.21, z, 0.06, 0.03, 1.74)
      }
    }
    // The stripe that says: let me pass.
    for (let i = 0; i < 11; i++)
      b.box(
        i % 2 ? '#ffffff' : C.red,
        s * 1.53,
        1.32,
        2 - i * 0.66,
        0.05,
        0.26,
        0.66,
      )
    b.kind = KIND.rubber
    b.box(DARK, s * 1.36, 1.02, -0.4, 0.4, 0.3, 9)
    b.kind = KIND.gloss
    b.tube('#aab4c1', s * 1.7, 2.3, 4.5, 0.05, s * 1.95, 2.9, 4.6, 0.05, 6)
    b.box(DARK, s * 1.98, 2.9, 4.6, 0.12, 0.6, 0.34)
    for (const z of [3.3, -1.9, -3.7]) {
      b.kind = KIND.rubber
      hoop(b, '#262b34', s * 1.32, 0.86, z, 0.86, 0.5, 0.62, far ? 10 : 30)
      b.kind = KIND.steel
      hoop(b, '#dfe5ec', s * 1.42, 0.86, z, 0.46, 0.46, 0.5, far ? 8 : 20)
      ball(b, C.red, s * 1.68, 0.86, z, 0.17, 0.17, 12, 8)
      b.kind = KIND.gloss
    }
  }
  // A face: lamps wide awake, a bumper for a mouth.
  b.kind = KIND.steel
  b.box('#dfe5ec', 0, 0.95, 5.3, 2.9, 0.42, 0.34)
  for (let i = 0; i < 6; i++)
    b.box(DARK, -0.75 + i * 0.3, 1.52, 5.27, 0.16, 0.36, 0.1)
  b.kind = KIND.gloss
  b.glow = 1
  for (const s of [-1, 1]) {
    ball(b, '#fff2c0', s * 1.14, 1.55, 5.2, 0.24, 0.24, 14, 10)
    for (const z of [3.9, 2.5])
      b.box(s > 0 ? '#ff3a24' : '#3a8aff', s * 0.9, 3.86, z, 0.9, 0.26, 0.4)
  }
  b.glow = 0
  // The gun on the roof, up and to the front.
  b.kind = KIND.steel
  b.tube('#aab4c1', 0, 3.6, 1.2, 0.42, 0, 4.1, 1.2, 0.34, far ? 8 : 18)
  b.tube(C.red, 0, 4.1, 1, 0.24, 0, 5.3, 2.6, 0.17, far ? 8 : 16)
  b.tube(DARK, 0, 5.26, 2.55, 0.22, 0, 5.5, 2.87, 0.24, far ? 8 : 16)
  // A ladder along the tank.
  for (const s of [-1, 1])
    b.tube(
      '#dfe5ec',
      s * 0.4 - 0.8,
      3.72,
      -4.6,
      0.05,
      s * 0.4 - 0.8,
      3.72,
      0.4,
      0.05,
      6,
    )
  if (!far)
    for (let i = 0; i < 12; i++)
      b.tube(
        '#dfe5ec',
        -1.2,
        3.72,
        -4.4 + i * 0.42,
        0.04,
        -0.4,
        3.72,
        -4.4 + i * 0.42,
        0.04,
        5,
      )
  // A hose that somebody will have to roll up again.
  b.kind = KIND.rubber
  pipe(
    b,
    '#f0e2b8',
    Array.from({ length: far ? 9 : 34 }, (_, i) => {
      const u = i / (far ? 8 : 33)
      return [
        2.2 + Math.sin(u * 14) * 0.9 + u * 0.6,
        0.12,
        -3 + u * 5.4,
      ] as const
    }),
    0.11,
    far ? 4 : 8,
  )
  b.kind = KIND.plain
  person(b, 143, {
    x: 2.9,
    z: 3.6,
    who: 'dad',
    shirt: '#e5a52e',
    pants: '#e5a52e',
    hair: '#e5382f',
  })
  person(b, 151, {
    x: -2.6,
    z: 1.4,
    who: 'lad',
    shirt: '#e5a52e',
    pants: '#e5a52e',
    hair: '#e5382f',
  })
}

const START = S.nose + 2
/** Where the painted numbers begin, and how long one is. */
const NUMBERS = [START + 60, START + 84, START + 107]
const LONG = 1.8
/** Is there a number on the middle of the road? */
export const painted = (s0: number, s1: number) =>
  NUMBERS.some((s) => s1 > s - 1 && s0 < s + LONG * 7 + 1)

const rows = {
  3: ['####', '   #', '   #', ' ###', '   #', '   #', '####'],
  2: ['####', '   #', '   #', '####', '#   ', '#   ', '####'],
  1: [' ## ', '# # ', '  # ', '  # ', '  # ', '  # ', '####'],
} as const

export function* rescue(stage: Stage) {
  const spot = START + 37.5
  jets.length = 0
  for (const s of [-1, 1]) {
    const at = across(stage, spot, s * 24, FIELD - between(stage, spot).y)
    // They look at each other across the runway, a little towards who comes.
    const turn = s * 1.15
    stage.stand(at, tender, 1, turn)
    // The nozzle, from the truck's own frame to the world's.
    const yaw = at.yaw + turn
    const [c, n] = [Math.cos(yaw), Math.sin(yaw)]
    const mid = across(stage, spot, 0)
    const [x, z] = [at.x - n * 2.87, at.z + c * 2.87]
    const long = Math.hypot(mid.x - x, mid.z - z)
    jets.push({
      x,
      y: at.y + 5.5,
      z,
      dx: (mid.x - x) / long,
      dz: (mid.z - z) / long,
    })
    yield 'tender'
  }
  // The last of the countdown is painted on the ground, as large as a kart.
  for (const [i, n] of ([3, 2, 1] as const).entries()) {
    const s0 = NUMBERS[i]
    const tone = ['#ffffff', '#ffc42e', '#ff5a3a'][i]
    rows[n].forEach((row, j) => {
      for (let k = 0; k < 4; k++) {
        if (row[k] !== '#') continue
        const a = -3.4 + k * 1.7
        const s = s0 + (6 - j) * LONG
        loft(
          stage,
          s,
          s + LONG + 0.02,
          2,
          [
            [a, 0.045],
            [a + 1.72, 0.045],
          ],
          () => ({ color: tone, glow: 0.25 }),
        )
      }
    })
  }
  // Where the big ones touch down they leave their tyres.
  for (let i = 0; i < 16; i++) {
    const lat = (i % 2 ? 1 : -1) * (2.6 + ((i * 1.37) % 7.6))
    const s0 = START + 17 + ((i * 5.3) % 21)
    const long = 14 + ((i * 7.7) % 18)
    const w = 0.16 + (i % 3) * 0.06
    for (const o of [0, 0.62])
      loft(
        stage,
        s0,
        s0 + long,
        3,
        (s) => {
          const u = (s - s0) / long
          const half =
            w *
            Math.sin(Math.PI * Math.min(1, Math.max(0.04, u * 0.94 + 0.03))) **
              0.5
          const mid = lat + o + u * (i % 5 ? 0.1 : 0.5)
          return [
            [mid - half, 0.025],
            [mid + half, 0.025],
          ]
        },
        () => ({ color: '#363b44', kind: KIND.rubber }),
      )
  }
  yield 'rubber'
}
