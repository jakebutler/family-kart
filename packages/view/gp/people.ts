import * as T from 'three'
import { LIMB, type Model } from './clones'
import { type Bag, clamp, dimmed, hash, ink, KIND } from './mesh'
import { ball, pipe } from './shapes'

/**
 * People at the fence: smooth, cheerful figures who clap, wave, jump and pump
 * their fists, each in a time of their own. They are models for `b.stamp`, so
 * thousands cost little: see clones.ts. Hue 1 is skin, hue 2 hair or hat, hue 3
 * the shirt and hue 4 the trousers.
 *
 * A grown-up is 1.78 m tall, stands on y = 0 and faces +z. Arms hang from
 * shoulders at 0.2, 1.36 and the head turns about 0, 1.45: the shader that
 * makes them cheer counts on it.
 */

const WHITE = ink('#ffffff')
const DARK = ink('#2a2228')
const LIP = ink('#a83a38')
const SOLE = ink('#f4efe6')
const GOLD = '#ffcf4a'

/** A slice of a body: how high it lies, and how wide and deep it is. */
type Slice = readonly [
  y: number,
  rx: number,
  rz: number,
  z?: number,
  shade?: number,
  slot?: number,
]

/** A skin over slices from the bottom to the top, closed at both ends. */
function loft(
  b: Bag,
  sides: number,
  slices: readonly Slice[],
  x = 0,
  /** Where it leans to: metres sideways at the top. */
  lean = 0,
  /** Creases in cloth, as a share of its width, or pleats if below 0. */
  folds = 0,
) {
  const own = b.slot
  const y0 = slices[0][0]
  const y1 = slices[slices.length - 1][0]
  const rows = slices.map(([y, rx, rz, z = 0, shade = 1, slot = own]) => {
    b.slot = slot
    const cx = x + (lean * (y - y0)) / (y1 - y0)
    return Array.from({ length: sides }, (_, k) => {
      const a = ((k + 0.5) / sides) * Math.PI * 2
      const [s, c] = [Math.sin(a), Math.cos(a)]
      // Less round than an egg: chests and hips are flat in front.
      let q = 1 / (Math.abs(s) ** 2.5 + Math.abs(c) ** 2.5) ** 0.4
      let dim = shade
      if (folds > 0)
        q *=
          1 +
          folds *
            (Math.sin(a * 3 + y * 33 + x * 40) +
              Math.sin(a * 4 - y * 57 + x * 9)) *
            0.5
      else if (folds < 0) {
        const pleat = (k % 2) * 2 - 1
        q *= 1 - folds * pleat * clamp((0.95 - y) / 0.3, 0, 1)
        dim *= 1 + pleat * 0.05
      }
      return b.vert(cx + s * rx * q, y, z + c * rz * q, WHITE, dim)
    })
  })
  for (let j = 0; j + 1 < rows.length; j++) {
    const [p, q] = [slices[j], slices[j + 1]]
    // Where the colour changes, two slices lie at the same height.
    if (p[0] === q[0] && p[1] === q[1]) continue
    for (let k = 0; k < sides; k++) {
      const m = (k + 1) % sides
      b.quad(rows[j][k], rows[j][m], rows[j + 1][k], rows[j + 1][m])
    }
  }
  for (const [row, up] of [
    [rows[0], false],
    [rows[rows.length - 1], true],
  ] as const) {
    const [y, r, , z = 0, shade = 1, slot = own] = up
      ? slices[slices.length - 1]
      : slices[0]
    if (r < 0.012) continue
    b.slot = slot
    const mid = b.vert(x + (up ? lean : 0), y, z, WHITE, shade)
    for (let k = 0; k < sides; k++) {
      const m = (k + 1) % sides
      if (up) b.tri(mid, row[k], row[m])
      else b.tri(mid, row[m], row[k])
    }
  }
  b.slot = own
}

const HEAD: readonly Slice[] = [
  [1.468, 0.05, 0.05, 0.015],
  [1.49, 0.088, 0.092, 0.012],
  [1.535, 0.122, 0.125, 0.006],
  [1.59, 0.138, 0.138],
  [1.65, 0.143, 0.146],
  [1.71, 0.132, 0.138],
  [1.76, 0.092, 0.098],
  [1.787, 0.03, 0.03],
]
/** Half the width of the head at this height, and half its depth. */
function skull(y: number) {
  for (let i = 0; i + 1 < HEAD.length; i++) {
    const [p, q] = [HEAD[i], HEAD[i + 1]]
    if (y > q[0]) continue
    const u = clamp((y - p[0]) / (q[0] - p[0]), 0, 1)
    return [p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u]
  }
  return [0.03, 0.03]
}

type Cut = 'short' | 'bob' | 'long' | 'tail' | 'bun' | 'curls'
/** How low hair hangs in front, at the sides and at the back. */
const CUTS: Record<Cut, readonly [number, number, number]> = {
  short: [1.71, 1.62, 1.53],
  bob: [1.7, 1.49, 1.47],
  long: [1.71, 1.4, 1.28],
  tail: [1.72, 1.63, 1.55],
  bun: [1.72, 1.64, 1.55],
  curls: [1.7, 1.53, 1.48],
}

const ramp = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

function hair(b: Bag, level: number, cut: Cut) {
  const sides = [22, 12, 7][level]
  const steps = [7, 4, 3][level]
  const [front, side, back] = CUTS[cut]
  const thick = cut === 'curls' ? 1.3 : 1.12
  const rows: number[][] = []
  for (let j = 0; j <= steps; j++) {
    rows.push([])
    for (let k = 0; k < (j < steps ? sides : 1); k++) {
      const a = (k / sides) * Math.PI * 2
      const c = Math.cos(a)
      const low =
        side +
        (front - side) * ramp(cut === 'long' ? 0.2 : 0.45, 0.8, c) +
        (back - side) * ramp(0.1, 0.7, -c) +
        (level ? 0 : (hash(k * 7) - 0.5) * 0.022)
      const u = j / steps
      const y = low + (1.808 - low) * Math.sin((u * Math.PI) / 2)
      // Below the ears it hangs straight down.
      const [rx, rz] = skull(Math.max(y - 0.012, 1.6))
      const lump =
        cut === 'curls'
          ? 0.94 + 0.12 * hash(k * 3 + j * 11)
          : 1 + 0.02 * (k % 2)
      const t = thick * lump
      const flare = y < 1.6 ? 1 + (1.6 - y) * 0.25 : 1
      rows[j].push(
        b.vert(
          Math.sin(a) * rx * t * flare,
          j < steps ? y : 1.81,
          Math.cos(a) * rz * t * flare - 0.006,
          WHITE,
          (0.72 + 0.34 * u) * (k % 2 ? 0.9 : 1.05),
        ),
      )
    }
  }
  for (let j = 0; j < steps; j++)
    for (let k = 0; k < sides; k++) {
      const m = (k + 1) % sides
      if (j + 1 === steps) b.both(rows[j][k], rows[j][m], rows[steps][0])
      else {
        b.both(rows[j][k], rows[j][m], rows[j + 1][m])
        b.both(rows[j][k], rows[j + 1][m], rows[j + 1][k])
      }
    }
  if (level > 1) return
  if (cut === 'bun') ball(b, WHITE, 0, 1.79, -0.09, 0.062, 0.055, 9, 6)
  if (cut === 'tail')
    pipe(
      b,
      WHITE,
      [
        [0, 1.72, -0.13],
        [0, 1.7, -0.21],
        [0.01, 1.58, -0.235],
        [0.02, 1.42, -0.2],
      ],
      (u) => 0.044 * (0.75 + 0.6 * Math.sin(u * 2.4)) * (1 - 0.55 * u),
      8,
    )
}

/** Eyes, brows, cheeks and a smile. */
function face(b: Bag, level: number, glasses: boolean) {
  const own = b.slot
  /** A flat shape on the front of the head. */
  const patch = (
    x: number,
    y: number,
    w: number,
    h: number,
    c = DARK,
    n = 10,
    up = 0.004,
    bend = 0,
  ) => {
    const at = (px: number, py: number) => {
      const [rx, rz] = skull(py)
      const q = clamp(1 - (Math.abs(px) / rx) ** 2.5, 0, 1) ** 0.4
      return b.vert(px, py, q * rz + up + 0.003, c)
    }
    const mid = at(x, y)
    const ring = Array.from({ length: n }, (_, k) => {
      const a = (k / n) * Math.PI * 2
      const [dx, dy] = [Math.cos(a), Math.sin(a)]
      return at(x + dx * w, y + dy * h + bend * dx * dx)
    })
    ring.forEach((v, k) => b.tri(mid, v, ring[(k + 1) % n]))
  }
  b.slot = 0
  const n = level ? 6 : 12
  for (const s of [-1, 1]) {
    patch(s * 0.054, 1.63, 0.031, 0.037, SOLE, n, 0.003)
    patch(s * 0.051, 1.627, 0.021, 0.029, DARK, n, 0.005)
    if (level) {
      b.slot = 2
      patch(s * 0.056, 1.688, 0.033, 0.009, DARK, 5, 0.005, -0.008)
      b.slot = 0
      continue
    }
    patch(s * 0.051 - 0.007, 1.638, 0.0075, 0.0095, WHITE, 6, 0.007)
    b.slot = 2
    // Brows, a little raised.
    patch(s * 0.057, 1.691, 0.033, 0.0085, DARK, 8, 0.005, -0.009)
    b.slot = 0
    patch(s * 0.09, 1.572, 0.022, 0.015, ink('#ee8a76'), 10, 0.0025)
  }
  // Wide open, with teeth.
  const w = 0.046
  const line = (u: number, v: number, c = LIP, up = 0.004) => {
    const px = w * u
    const top = 1.562 + 0.01 * u * u
    const py = top - v * 0.036 * (1 - u * u)
    const [rx, rz] = skull(py)
    const q = clamp(1 - (Math.abs(px) / rx) ** 2.5, 0, 1) ** 0.4
    return b.vert(px, py, q * rz + up + 0.003, c)
  }
  const many = level ? 2 : 6
  for (let i = 0; i < many; i++) {
    const [u, v] = [(i / many) * 2 - 1, ((i + 1) / many) * 2 - 1]
    b.quad(line(u, 1), line(v, 1), line(u, 0), line(v, 0))
    if (!level)
      b.quad(
        line(u, 0.38, SOLE, 0.006),
        line(v, 0.38, SOLE, 0.006),
        line(u, 0.04, SOLE, 0.006),
        line(v, 0.04, SOLE, 0.006),
      )
  }
  b.slot = 1
  if (!level) {
    ball(b, ink('#fff0e8'), 0, 1.598, 0.146, 0.018, 0.016, 8, 6)
    for (const s of [-1, 1])
      ball(b, WHITE, s * 0.145, 1.61, 0.004, 0.028, 0.039, 8, 6)
  }
  if (glasses && !level) {
    b.slot = 0
    for (const s of [-1, 1]) {
      const ring = Array.from({ length: 11 }, (_, k) => {
        const a = (k / 10) * Math.PI * 2
        return [
          s * 0.054 + Math.cos(a) * 0.036,
          1.628 + Math.sin(a) * 0.034,
          0.152 - 0.1 * Math.abs(s * 0.054 + Math.cos(a) * 0.036),
        ] as const
      })
      pipe(b, '#3a4a6a', ring, 0.0045, 5)
    }
  }
  b.slot = own
}

type Point = readonly [number, number, number]
type Pose = 'wave' | 'cheer' | 'hips' | 'stand' | 'hold' | 'none'

type Outfit = {
  cut?: Cut
  hat?: 'cap' | 'straw' | 'beanie' | 'shako' | 'chef' | 'sailor' | 'hard'
  legs?: 'long' | 'shorts' | 'skirt'
  sleeves?: 'short' | 'long'
  /** `uniform` has braid, buttons, epaulettes, a belt and stripes. */
  shirt?: 'plain' | 'stripes' | 'yoke' | 'badge' | 'vest' | 'uniform'
  /** Colour of braid, buttons and hatbands. */
  trim?: string
  apron?: string
  gloves?: string
  /** How high it bounces, 0 to 1. */
  hop?: number
  /** Colour of the hair below a hat. */
  under?: string
  /** Arms that stay as they are, in models that nobody makes cheer. */
  pose?: Pose
  /** Where the left (+x) and the right hand are, for whatever they hold. */
  hands?: readonly [Point | null, Point | null]
  /** 1 is slim. */
  belly?: number
  beard?: boolean
  glasses?: boolean
  /** A pennant in the right hand, in the colour of the shirt. */
  flag?: boolean
  scarf?: boolean
  sits?: boolean
}

/** The peak of a cap, `far` from the middle of the head. */
function visor(b: Bag, far: number, n: number) {
  const rows = [0, 1].map((r) =>
    Array.from({ length: n + 1 }, (_, k) => {
      const a = (k / n - 0.5) * 2.1
      return b.vert(
        Math.sin(a) * (r ? 0.15 : 0.145),
        1.69 - (r ? 0.02 + 0.03 * Math.sin(a) ** 2 : 0),
        Math.cos(a) * (r ? far - 0.13 : 0.02) + 0.13,
        WHITE,
        r ? 0.95 : 0.7,
      )
    }),
  )
  for (let k = 0; k < n; k++) {
    b.sheet(rows[1][k], rows[1][k + 1], rows[0][k + 1])
    b.sheet(rows[1][k], rows[0][k + 1], rows[0][k])
  }
}

function hat(
  b: Bag,
  level: number,
  kind: NonNullable<Outfit['hat']>,
  trim = ink(kind === 'shako' ? GOLD : '#a8443a'),
) {
  const n = [18, 10, 6][level]
  b.slot = 2
  if (kind === 'straw') {
    loft(b, n, [
      [1.69, 0.27, 0.28, 0, 0.8],
      [1.705, 0.285, 0.295, 0, 1.02],
      [1.725, 0.165, 0.17, 0, 1],
      [1.78, 0.155, 0.16, 0, 1.05],
      [1.83, 0.135, 0.14, 0, 1.1],
      [1.848, 0.07, 0.075, 0, 1.12],
    ])
    if (level > 1) return
    b.slot = 0
    coloured(b, trim, () =>
      loft(b, n, [
        [1.722, 0.17, 0.175],
        [1.752, 0.166, 0.171],
      ]),
    )
    return
  }
  if (kind === 'shako') {
    loft(b, n, [
      [1.69, 0.158, 0.164, 0, 0.86],
      [1.72, 0.156, 0.162, 0, 1],
      [1.86, 0.15, 0.155, -0.006, 1.04],
      [1.985, 0.166, 0.17, -0.01, 1.08],
      [1.995, 0.12, 0.12, -0.01, 1.04],
    ])
    b.slot = 0
    coloured(b, ink('#22252f'), () => visor(b, 0.24, 8))
    coloured(b, trim, () => {
      loft(b, n, [
        [1.7, 0.163, 0.169],
        [1.728, 0.161, 0.167],
      ])
      loft(b, n, [
        [1.955, 0.168, 0.172, -0.01],
        [1.99, 0.173, 0.177, -0.01],
      ])
    })
    if (level) return
    coloured(b, trim, () => {
      ball(b, WHITE, 0, 1.83, 0.155, 0.036, 0.044, 10, 6)
      // The strap runs under the chin.
      pipe(
        b,
        WHITE,
        Array.from({ length: 11 }, (_, k) => {
          const a = (k / 10 - 0.5) * Math.PI
          return [Math.sin(a) * 0.15, 1.7 - 0.215 * Math.cos(a), 0.05] as const
        }),
        0.006,
        5,
      )
    })
    // A plume that nods.
    b.sway = 0.03
    pipe(
      b,
      WHITE,
      [
        [0, 1.94, 0.15],
        [0, 2.09, 0.165],
        [0, 2.22, 0.14],
        [0, 2.28, 0.09],
      ],
      (u) => 0.012 + 0.034 * Math.sin(Math.min(1, u * 1.35) * 2.5),
      9,
    )
    b.sway = 0
    return
  }
  if (kind === 'chef') {
    loft(b, n, [
      [1.69, 0.157, 0.163, 0, 0.9],
      [1.8, 0.153, 0.158, 0, 1],
    ])
    const m = [28, 12, 6][level]
    loft(
      b,
      m,
      [
        [1.79, 0.15, 0.154, 0, 0.84],
        [1.86, 0.205, 0.208, 0, 0.98],
        [1.95, 0.222, 0.224, -0.01, 1.04],
        [2.02, 0.16, 0.165, -0.02, 1.06],
        [2.035, 0.05, 0.05, -0.02, 1.02],
      ],
      0,
      0,
      level ? 0 : 0.05,
    )
    return
  }
  if (kind === 'sailor') {
    loft(b, n, [
      [1.7, 0.153, 0.158, 0, 0.86],
      [1.715, 0.172, 0.177, 0, 0.98],
      [1.775, 0.182, 0.187, 0, 1.04],
      [1.78, 0.155, 0.16, 0, 0.8],
      [1.83, 0.11, 0.115, 0, 1.02],
      [1.845, 0.03, 0.03, 0, 1.05],
    ])
    return
  }
  if (kind === 'hard') {
    loft(b, n, [
      [1.68, 0.176, 0.186, 0, 0.82],
      [1.695, 0.178, 0.19, 0, 1],
      [1.705, 0.162, 0.17, 0, 1],
      [1.78, 0.146, 0.155, 0, 1.03],
      [1.84, 0.1, 0.108, 0, 1.06],
      [1.862, 0.03, 0.034, 0, 1.08],
    ])
    if (level > 1) return
    visor(b, 0.26, 8)
    pipe(
      b,
      WHITE,
      [
        [0, 1.73, 0.166],
        [0, 1.82, 0.125],
        [0, 1.872, 0],
        [0, 1.82, -0.125],
        [0, 1.73, -0.166],
      ],
      0.013,
      6,
    )
    return
  }
  const wool = kind === 'beanie'
  loft(b, n, [
    [wool ? 1.655 : 1.685, 0.155, 0.158, 0, 0.8],
    [wool ? 1.7 : 1.71, 0.157, 0.16, 0, 1],
    [1.76, 0.135, 0.14, 0, 1.02],
    [1.805, 0.085, 0.09, 0, 1.06],
    [1.825, 0.02, 0.02, 0, 1.08],
  ])
  if (level > 1) return
  if (wool) {
    ball(b, SOLE, 0, 1.845, 0, 0.042, undefined, 8, 6)
    return
  }
  visor(b, 0.27, 8)
  ball(b, WHITE, 0, 1.826, 0, 0.012, undefined, 5, 3)
}

function legs(b: Bag, level: number, o: Outfit) {
  const n = [12, 7, 4][level]
  const style = o.legs ?? 'long'
  const fat = 1 + ((o.belly ?? 1) - 1) * 0.5
  for (const s of [-1, 1]) {
    const x = s * 0.086
    if (o.sits) {
      // Thighs lie forward and shins hang down from the seat.
      const skin = style !== 'long'
      b.slot = 4
      pipe(
        b,
        WHITE,
        [
          [x, 0.84, 0],
          [x * 1.15, 0.85, 0.22],
          [x * 1.2, 0.83, 0.42],
        ],
        0.088 * fat,
        n,
      )
      b.slot = skin ? 1 : 4
      pipe(
        b,
        WHITE,
        [
          [x * 1.2, 0.85, 0.42],
          [x * 1.2, 0.66, 0.45],
          [x * 1.2, 0.46, 0.44],
        ],
        (u) => (skin ? 0.052 : 0.07) * (1 - u * 0.2),
        n,
      )
    } else if (style === 'long') {
      b.slot = 4
      loft(
        b,
        n,
        [
          [0.05, 0.062, 0.072, 0, 0.82],
          ...(level
            ? []
            : ([
                [0.075, 0.066, 0.076, 0, 0.94],
                [0.12, 0.061, 0.068, 0.002, 0.9],
                [0.2, 0.064, 0.071, 0.002, 0.95],
              ] as Slice[])),
          [0.3, 0.064 * fat, 0.07 * fat, 0.004, 0.95],
          ...(level
            ? []
            : ([[0.38, 0.065 * fat, 0.07 * fat, 0.008, 0.98]] as Slice[])),
          [0.46, 0.068 * fat, 0.072 * fat, 0.01, 1.02],
          ...(level
            ? []
            : ([[0.57, 0.075 * fat, 0.08 * fat, 0.005, 1]] as Slice[])),
          [0.68, 0.08 * fat, 0.088 * fat, 0, 1],
          [0.86, 0.09 * fat, 0.1 * fat, -0.004, 0.9],
        ],
        x,
        0,
        level ? 0 : 0.035,
      )
      if (o.shirt === 'uniform' && level < 2) {
        b.slot = 0
        const c = ink(o.trim ?? GOLD)
        const rows = [0.07, 0.3, 0.46, 0.68, 0.86].map((y, i) => {
          const w = [0.066, 0.068, 0.072, 0.084, 0.094][i] * (i ? fat : 1)
          return [-0.014, 0.014].map((z) => b.vert(x + s * w, y, z, c))
        })
        for (let i = 0; i + 1 < rows.length; i++) {
          b.sheet(rows[i][0], rows[i][1], rows[i + 1][1])
          b.sheet(rows[i][0], rows[i + 1][1], rows[i + 1][0])
        }
      }
    } else {
      b.slot = 1
      loft(
        b,
        n,
        [
          [0.07, 0.036, 0.04, 0, 0.92],
          [0.16, 0.04, 0.046, -0.004],
          [0.3, 0.055, 0.06, -0.01],
          [0.45, 0.05, 0.054, 0.006],
          [0.62, 0.068, 0.07],
        ],
        x,
      )
      if (style === 'shorts') {
        b.slot = 4
        loft(
          b,
          n,
          [
            [0.47, 0.095 * fat, 0.102 * fat, 0, 0.86],
            [0.68, 0.096 * fat, 0.104 * fat],
            [0.86, 0.09 * fat, 0.1 * fat, 0, 0.92],
          ],
          x,
        )
      }
    }
    // Shoes with white soles.
    b.slot = 0
    const at = o.sits ? [x * 1.2, 0.37, 0.44] : [x * 1.06, 0, 0]
    const c = ink(o.legs === 'skirt' ? '#c8443c' : '#46506a')
    if (level > 1) {
      b.box(c, at[0], at[1] + 0.045, at[2] + 0.05, 0.1, 0.09, 0.25)
      continue
    }
    const shoe: [Slice[], typeof c][] = [
      [
        [
          [at[1], 0.05, 0.135, at[2] + 0.045],
          [at[1] + 0.03, 0.054, 0.14, at[2] + 0.045],
        ],
        SOLE,
      ],
      [
        [
          [at[1] + 0.028, 0.051, 0.134, at[2] + 0.044],
          [at[1] + 0.065, 0.049, 0.115, at[2] + 0.03],
          [at[1] + 0.1, 0.044, 0.06, at[2] - 0.012],
          [at[1] + 0.12, 0.043, 0.05, at[2] - 0.012],
        ],
        c,
      ],
    ]
    for (const [rows, tone] of shoe)
      coloured(b, tone, () => loft(b, n, rows, at[0]))
  }
}

/** Has `loft` paint with a fixed colour. */
function coloured(
  b: Bag,
  c: { r: number; g: number; b: number },
  draw: () => void,
) {
  const from = b.corners
  draw()
  const col = b.col.raw
  for (let i = from; i < b.corners; i++) {
    col[i * 3] *= c.r
    col[i * 3 + 1] *= c.g
    col[i * 3 + 2] *= c.b
  }
}

function body(b: Bag, level: number, o: Outfit) {
  const n = [18, 10, 6][level]
  const { belly = 1, shirt = 'plain' } = o
  const wide = 1 + (belly - 1) * 0.55
  const shape: Slice[] = [
    [0.9, 0.166 * wide, 0.116 * wide, 0],
    [0.96, 0.17 * wide, 0.12 * wide + (belly - 1) * 0.05, 0.004],
    [1.04, 0.158 * wide, 0.112 * belly, (belly - 1) * 0.06],
    [1.12, 0.162 * wide, 0.114 * belly, (belly - 1) * 0.05],
    [1.2, 0.176 * wide, 0.12 * wide, 0.006],
    [1.28, 0.194, 0.122, 0.004],
    [1.35, 0.194, 0.112, 0],
    [1.4, 0.142, 0.088, -0.002],
    [1.432, 0.078, 0.07, 0],
  ]
  // Hips.
  b.slot = 4
  if (o.legs === 'skirt')
    loft(
      b,
      level ? n : 32,
      [
        [o.sits ? 0.8 : 0.52, 0.25, 0.22, o.sits ? 0.14 : 0, 0.72],
        [o.sits ? 0.84 : 0.56, 0.245, 0.215, o.sits ? 0.12 : 0, 0.94],
        [0.76, 0.205, 0.165, 0, 1],
        [0.94, 0.163 * wide, 0.114 * wide, 0, 0.98],
      ],
      0,
      0,
      level ? 0 : -0.035,
    )
  else
    loft(b, n, [
      [0.77, 0.12, 0.05, -0.01, 0.9],
      [0.83, 0.168 * wide, 0.108 * wide, -0.004, 0.96],
      [0.94, 0.162 * wide, 0.112 * wide, 0, 1],
    ])
  if (o.legs !== 'skirt' && !level) {
    // A belt.
    b.slot = 0
    coloured(b, ink('#5a3b2a'), () =>
      loft(b, n, [
        [0.9, 0.171 * wide, 0.121 * wide],
        [0.93, 0.171 * wide, 0.121 * wide],
      ]),
    )
  }
  b.slot = 3
  const shade = (i: number) => 0.86 + 0.2 * (i / shape.length)
  if (shirt === 'stripes' && level < 2) {
    // Slices in two colours, each with corners of its own.
    const cut: Slice[] = []
    const rows = 11
    const at = (y: number): Slice => {
      let i = 0
      while (i + 2 < shape.length && y > shape[i + 1][0]) i++
      const [p, q] = [shape[i], shape[i + 1]]
      const u = (y - p[0]) / (q[0] - p[0])
      const mix = (k: 1 | 2) => p[k] + (q[k] - p[k]) * u
      return [y, mix(1), mix(2), (p[3] ?? 0) + ((q[3] ?? 0) - (p[3] ?? 0)) * u]
    }
    for (let i = 0; i < rows; i++) {
      const slot = i % 2 ? 0 : 3
      const [y0, y1] = [i, i + 1].map((k) => 0.905 + (0.5 * k) / rows)
      for (const y of [y0, y1]) {
        const [, rx, rz, z] = at(y)
        cut.push([y, rx, rz, z, 0.96, slot])
      }
    }
    cut.push([1.405, 0.138, 0.086, 0, 1, 3], [1.432, 0.078, 0.07, 0, 1, 3])
    loft(b, n, cut)
  } else
    loft(
      b,
      n,
      (level > 1 ? shape.filter((_, i) => i % 2 === 0) : shape).map(
        ([y, rx, rz, z], i) => [
          y,
          rx,
          rz,
          z,
          shade(i),
          shirt === 'yoke' && y > 1.22 ? 0 : 3,
        ],
      ),
      0,
      0,
      level || shirt === 'uniform' ? 0 : 0.022,
    )
  /** How far the shirt stands out in front, `x` from its middle. */
  const front = (x: number, y: number) => {
    let i = 0
    while (i + 2 < shape.length && y > shape[i + 1][0]) i++
    const [p, q] = [shape[i], shape[i + 1]]
    const u = clamp((y - p[0]) / (q[0] - p[0]), 0, 1)
    const mix = (k: 1 | 2 | 3) => (p[k] ?? 0) + ((q[k] ?? 0) - (p[k] ?? 0)) * u
    return (
      mix(3) + mix(2) * clamp(1 - (Math.abs(x) / mix(1)) ** 2.5, 0, 1) ** 0.4
    )
  }
  if (shirt === 'badge' && level < 2) {
    // A big white disc with a star on the chest.
    b.slot = 0
    const disc = (r: number, c = WHITE, up = 0.008, points = 0) => {
      const m = 14
      const at = (x: number, y: number) => b.vert(x, y, front(x, y) + up, c)
      const mid = at(0, 1.2)
      const ring = Array.from({ length: m }, (_, k) => {
        const a = (k / m) * Math.PI * 2
        const d = points && k % 2 ? r * 0.55 : r
        return at(Math.sin(a) * d, 1.2 + Math.cos(a) * d)
      })
      ring.forEach((v, k) => b.tri(mid, ring[(k + 1) % m], v))
    }
    disc(0.075)
    disc(0.056, ink('#ffb21e'), 0.013, 1)
  }
  if (shirt === 'vest' && level < 2) {
    // Open in front, over a white shirt with buttons.
    b.slot = 0
    const pale = ink('#fbf6ea')
    const row = (y: number) => {
      const w = 0.03 + 0.035 * clamp((y - 1.1) / 0.3, 0, 1)
      return [-w, 0, w].map((x) => b.vert(x, y, front(x, y) + 0.009, pale))
    }
    const rows = [0.92, 1, 1.08, 1.16, 1.24, 1.32, 1.4].map(row)
    for (let k = 0; k + 1 < rows.length; k++)
      for (const j of [0, 1])
        b.quad(rows[k][j], rows[k][j + 1], rows[k + 1][j], rows[k + 1][j + 1])
    if (!level)
      for (const y of [1, 1.12, 1.24])
        ball(b, DARK, 0, y, front(0, y) + 0.01, 0.008, undefined, 6, 4)
  }
  if (shirt === 'uniform' && level < 2) dress(b, level, n, wide, o, front)
  if (o.apron && level < 2) {
    b.slot = 0
    const c = ink(o.apron)
    const cols = level ? 3 : 7
    const rows = (
      level ? [0.52, 0.92, 1.3] : [0.52, 0.64, 0.78, 0.92, 1.05, 1.18, 1.3]
    ).map((y) => {
      const half = y > 1 ? 0.1 + (1.3 - y) * 0.05 : 0.15 + (0.94 - y) * 0.05
      return Array.from({ length: cols }, (_, k) => {
        const u = (k / (cols - 1)) * 2 - 1
        const z =
          y > 0.9
            ? front(u * half, y)
            : 0.128 +
              (o.legs === 'skirt' ? (0.92 - y) * 0.27 : 0) -
              0.05 * u * u
        return b.vert(u * half, y, z + 0.014, c, y < 0.6 ? 0.9 : 1)
      })
    })
    for (let j = 0; j + 1 < rows.length; j++)
      for (let k = 0; k + 1 < cols; k++) {
        b.sheet(rows[j][k], rows[j][k + 1], rows[j + 1][k + 1])
        b.sheet(rows[j][k], rows[j + 1][k + 1], rows[j + 1][k])
      }
    if (!level) {
      const cord = dimmed(o.apron, 0.86)
      for (const s of [-1, 1])
        pipe(
          b,
          cord,
          [
            [s * 0.095, 1.29, front(0.095, 1.29) + 0.014],
            [s * 0.088, 1.4, 0.08],
            [s * 0.07, 1.45, 0],
          ],
          0.008,
          5,
        )
      loft(b, n, [
        [0.93, 0.172 * wide, 0.122 * wide],
        [0.95, 0.172 * wide, 0.122 * wide],
      ])
      // A pocket.
      b.box(cord, 0, 0.8, 0.148, 0.16, 0.012, 0.012)
    }
  }
  // The neck, and a collar.
  b.slot = 1
  loft(b, level > 1 ? 5 : 9, [
    [1.4, 0.06, 0.06, 0, 0.8],
    [1.5, 0.052, 0.056, 0.004, 0.86],
  ])
  if (!level) {
    b.slot = 3
    pipe(
      b,
      WHITE,
      Array.from({ length: 13 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2
        return [
          Math.sin(a) * 0.073,
          1.432 - 0.012 * Math.cos(a),
          Math.cos(a) * 0.07,
        ]
      }),
      0.013,
      6,
    )
  }
  if (o.scarf && level < 2) {
    b.slot = 2
    pipe(
      b,
      WHITE,
      Array.from({ length: 13 }, (_, k) => {
        const a = (k / 12) * Math.PI * 2
        return [Math.sin(a) * 0.088, 1.448, Math.cos(a) * 0.088]
      }),
      0.034,
      8,
    )
    loft(
      b,
      8,
      [
        [1.14, 0.032, 0.012, 0.135, 0.85],
        [1.42, 0.03, 0.02, 0.105],
      ],
      0.05,
    )
  }
}

/** Braid, buttons, epaulettes, a high collar and a white belt. */
function dress(
  b: Bag,
  level: number,
  n: number,
  wide: number,
  o: Outfit,
  front: (x: number, y: number) => number,
) {
  const gold = ink(o.trim ?? GOLD)
  b.slot = 0
  loft(b, n, [
    [0.93, 0.174 * wide, 0.124 * wide],
    [0.985, 0.172 * wide, 0.122 * wide],
  ])
  b.box(gold, 0, 0.957, front(0, 0.957) + 0.012, 0.07, 0.06, 0.02)
  const bars = level ? [1.1, 1.24] : [1.06, 1.13, 1.2, 1.27, 1.34]
  for (const y of bars) {
    const half = 0.055 + (y - 1.06) * 0.19
    const cuts = level ? 2 : 6
    pipe(
      b,
      gold,
      Array.from({ length: cuts + 1 }, (_, k) => {
        const x = ((k / cuts) * 2 - 1) * half
        const dip = 0.012 * (1 - (x / half) ** 2)
        return [x, y - dip, front(x, y) + 0.006] as const
      }),
      0.0085,
      5,
    )
    if (!level)
      for (const x of [-half, 0, half])
        ball(
          b,
          gold,
          x,
          y - (x ? 0 : 0.012),
          front(x, y) + 0.01,
          0.015,
          undefined,
          8,
          5,
        )
  }
  coloured(b, gold, () => {
    loft(b, n, [
      [1.422, 0.074, 0.074],
      [1.478, 0.07, 0.072],
    ])
    for (const s of [-1, 1]) {
      ball(b, WHITE, s * 0.185, 1.412, 0, 0.066, 0.02, level ? 7 : 12, 5)
      if (level) continue
      for (let k = 0; k < 9; k++) {
        const a = (k / 8 - 0.5) * 2.6
        const [x, z] = [s * (0.185 + 0.062 * Math.cos(a)), 0.062 * Math.sin(a)]
        b.tube(WHITE, x, 1.36, z, 0.007, x, 1.412, z, 0.008, 4, false)
      }
    }
  })
}

const d1 = new T.Vector3()
const n1 = new T.Vector3()
const w1 = new T.Vector3()

/**
 * A hand from its wrist on: `d` is where the fingers point and `n` where the
 * palm looks. `side` is 1 for the hand at +x. It is open, or a fist round a
 * stick that lies across the palm.
 */
function hand(
  b: Bag,
  level: number,
  side: number,
  wrist: Point,
  d: Point,
  n: Point,
  fist = false,
) {
  d1.set(...d).normalize()
  n1.set(...n)
  n1.addScaledVector(d1, -n1.dot(d1)).normalize()
  // Points to the thumb.
  w1.crossVectors(n1, d1).multiplyScalar(side)
  const at = (along: number, across: number, up: number): Point => [
    wrist[0] + d1.x * along + w1.x * across + n1.x * up,
    wrist[1] + d1.y * along + w1.y * across + n1.y * up,
    wrist[2] + d1.z * along + w1.z * across + n1.z * up,
  ]
  if (level > 1) {
    const [x, y, z] = at(0.06, 0, 0)
    ball(b, WHITE, x, y, z, 0.055, undefined, 4, 2)
    return
  }
  const sides = level ? 6 : 10
  const slab = (rows: readonly (readonly [number, number, number])[]) => {
    const rings = rows.map(([t, rw, rn]) =>
      Array.from({ length: sides }, (_, k) => {
        const a = (k / sides) * Math.PI * 2
        return b.vert(...at(t, Math.cos(a) * rw, Math.sin(a) * rn), WHITE)
      }),
    )
    for (let j = 0; j + 1 < rings.length; j++)
      for (let k = 0; k < sides; k++) {
        const m = (k + 1) % sides
        const [p, q] = [rings[j], rings[j + 1]]
        if (side > 0) b.quad(p[m], p[k], q[m], q[k])
        else b.quad(p[k], p[m], q[k], q[m])
      }
    const last = rings[rings.length - 1]
    const mid = b.vert(...at(rows[rows.length - 1][0] + 0.008, 0, 0), WHITE)
    for (let k = 0; k < sides; k++) {
      const m = (k + 1) % sides
      if (side > 0) b.tri(mid, last[m], last[k])
      else b.tri(mid, last[k], last[m])
    }
  }
  if (level) {
    slab(
      fist
        ? [
            [-0.01, 0.026, 0.024],
            [0.045, 0.046, 0.036],
            [0.085, 0.036, 0.03],
          ]
        : [
            [-0.01, 0.026, 0.024],
            [0.05, 0.046, 0.024],
            [0.14, 0.038, 0.016],
          ],
    )
    return
  }
  slab([
    [-0.012, 0.027, 0.025],
    [0.02, 0.036, 0.025],
    [0.062, 0.045, 0.023],
    [0.086, 0.041, 0.018],
  ])
  const { crisp } = b
  b.crisp = true
  for (let i = 0; i < 4; i++) {
    const x = 0.0315 - i * 0.021
    const long = [0.066, 0.076, 0.07, 0.054][i]
    const spread = x * 0.35
    pipe(
      b,
      WHITE,
      fist
        ? [
            at(0.076, x, 0),
            at(0.112, x, 0.012),
            at(0.104, x, 0.045),
            at(0.066, x, 0.05),
          ]
        : [
            at(0.076, x, 0),
            at(0.076 + long * 0.55, x + spread * 0.6, 0.004),
            at(0.076 + long, x + spread, 0.013),
          ],
      (u) => 0.0118 - 0.003 * u,
      6,
    )
  }
  pipe(
    b,
    WHITE,
    fist
      ? [at(0.02, 0.03, 0.01), at(0.05, 0.05, 0.03), at(0.084, 0.034, 0.056)]
      : [
          at(0.018, 0.03, 0.006),
          at(0.048, 0.058, 0.014),
          at(0.086, 0.07, 0.02),
        ],
    (u) => 0.0145 - 0.0035 * u,
    6,
  )
  b.crisp = crisp
}

/** Where the hands go, in metres from the feet of a grown-up. */
function reaching(o: Outfit, s: number): Point {
  const own = o.hands?.[s > 0 ? 0 : 1]
  if (own) return own
  const up: Point = [s * 0.42, 1.74, 0.1]
  switch (o.pose) {
    case 'cheer':
      return up
    case 'wave':
      return s > 0 ? up : [s * 0.27, 0.9, 0.05]
    case 'hips':
      return [s * 0.2, 1, 0.07]
    case 'hold':
      return [s * 0.13, 1.13, 0.34]
    default:
      return [s * 0.255, 0.89, 0.05]
  }
}

const s1 = new T.Vector3()
const h1 = new T.Vector3()
const e1 = new T.Vector3()

/** Arms with elbows, for hands that hold something. */
function posed(b: Bag, level: number, o: Outfit) {
  const n = [10, 6, 4][level]
  const long = o.sleeves === 'long' || o.shirt === 'uniform'
  const [upper, fore] = [0.25, 0.235]
  for (const s of [-1, 1]) {
    s1.set(s * 0.196, 1.36, 0)
    h1.set(...reaching(o, s))
    e1.copy(h1).sub(s1)
    const d = clamp(e1.length(), 0.06, upper + fore - 0.004)
    e1.normalize()
    h1.copy(s1).addScaledVector(e1, d)
    // The elbow lies on a ring round that line, at its lowest and outermost.
    const along = (upper ** 2 - fore ** 2 + d * d) / (2 * d)
    const off = Math.sqrt(Math.max(0, upper ** 2 - along ** 2))
    const lifted = h1.y > 1.45
    w1.set(s * (o.pose === 'hips' ? 1 : 0.7), lifted ? -0.25 : -0.7, -0.45)
    w1.addScaledVector(e1, -w1.dot(e1)).normalize()
    const elbow = s1.clone().addScaledVector(e1, along).addScaledVector(w1, off)
    const wrist = h1.clone().lerp(elbow, 0.12)
    const line = (from: T.Vector3, to: T.Vector3, u: number): Point => [
      from.x + (to.x - from.x) * u,
      from.y + (to.y - from.y) * u,
      from.z + (to.z - from.z) * u,
    ]
    const S = line(s1, elbow, 0)
    const E = line(elbow, wrist, 0)
    const W = line(wrist, elbow, 0)
    b.slot = o.shirt === 'yoke' ? 0 : 3
    ball(b, WHITE, ...S, 0.063, undefined, n, level > 1 ? 3 : 7)
    if (long) {
      pipe(b, WHITE, [S, E, W], (u) => 0.062 - 0.019 * u, n)
      if (level < 2) {
        // A cuff.
        const cuff = [line(elbow, wrist, 0.86), line(elbow, wrist, 1.0)]
        const trimmed = o.shirt === 'uniform'
        if (trimmed) b.slot = 0
        pipe(b, trimmed ? ink(o.trim ?? GOLD) : WHITE, cuff, 0.0475, n)
      }
    } else {
      b.slot = 1
      pipe(b, WHITE, [S, E, W], (u) => 0.047 - 0.013 * u, n)
      b.slot = o.shirt === 'yoke' ? 0 : 3
      pipe(b, WHITE, [S, line(s1, elbow, 0.78)], (u) => 0.063 - 0.002 * u, n)
    }
    b.slot = o.gloves ? 0 : 1
    const dir = h1.clone().sub(elbow).normalize()
    const holds = o.hands?.[s > 0 ? 0 : 1] || o.pose === 'hold'
    const palm: Point = lifted
      ? [0, 0, 1]
      : holds
        ? [-s * 0.8, 0.2, 0.2]
        : o.pose === 'hips'
          ? [-s, -0.3, 0]
          : [-s, 0, -0.3]
    const grip = () =>
      hand(b, level, s, W, [dir.x, dir.y, dir.z], palm, !!holds)
    if (o.gloves) coloured(b, ink(o.gloves), grip)
    else grip()
  }
}

function arms(b: Bag, level: number, o: Outfit) {
  if (o.pose === 'none') return
  if (o.pose || o.hands) {
    posed(b, level, o)
    return
  }
  const n = [10, 6, 4][level]
  const long = o.sleeves === 'long'
  for (const s of [-1, 1]) {
    b.limb = s > 0 ? LIMB.right : LIMB.left
    const x = s * 0.2
    b.slot = o.shirt === 'yoke' ? 0 : 3
    const cuff = long ? 0.95 : 1.17
    loft(
      b,
      n,
      [
        [cuff, long ? 0.042 : 0.058, long ? 0.044 : 0.06, 0, 0.86],
        ...(long ? ([[1.14, 0.052, 0.055, 0, 0.96]] as Slice[]) : []),
        [1.29, 0.06, 0.064, 0, 1],
        [1.37, 0.056, 0.062, 0, 1.04],
        [1.408, 0.03, 0.036, 0, 1.06],
      ],
      x + s * (long ? 0.034 : 0.018),
      -s * (long ? 0.046 : 0.03),
    )
    b.slot = 1
    if (!long)
      loft(
        b,
        n,
        [
          [0.93, 0.03, 0.033, 0.018, 1.02],
          [1.08, 0.04, 0.044, 0.004],
          [1.19, 0.043, 0.047, 0, 0.9],
        ],
        x + s * 0.034,
        -s * 0.018,
      )
    // The palms look back, so that they face the road when the arm is up.
    b.slot = o.gloves ? 0 : 1
    const grip = () =>
      hand(
        b,
        level,
        s,
        [x + s * 0.036, 0.945, 0.018],
        [0, -1, 0.06],
        [-s * 0.45, 0, -0.9],
        !!o.flag && s > 0,
      )
    if (o.gloves) coloured(b, ink(o.gloves), grip)
    else grip()
    if (o.flag && s > 0 && level < 3) {
      // Held upside down now, so that it stands up when the arm does.
      b.slot = 0
      b.tube(
        '#e9dcc0',
        x + 0.036,
        0.95,
        -0.028,
        0.009,
        x + 0.036,
        0.3,
        -0.02,
        0.007,
        5,
      )
      b.slot = 3
      const [p, q, r] = [
        b.vert(x + 0.036, 0.32, -0.02, WHITE, 1.05),
        b.vert(x + 0.036, 0.6, -0.02, WHITE, 0.95),
        b.vert(x + 0.03, 0.45, 0.43, WHITE, 1.1),
      ]
      b.both(p, q, r)
    }
  }
  b.limb = LIMB.none
}

/** Heads are larger than life: faces read better at sixty kilometres an hour. */
function large(b: Bag, from: number) {
  const pos = b.pos.raw
  for (let i = from * 3; i < b.corners * 3; i += 3) {
    pos[i] *= 1.17
    pos[i + 1] = 1.45 + (pos[i + 1] - 1.45) * 1.17
    pos[i + 2] *= 1.17
  }
}

/** From afar: a bright shirt, a head and two arms. */
function speck(b: Bag, o: Outfit) {
  const low = o.sits ? 0.4 : 0
  b.slot = 4
  loft(b, 4, [
    [
      low,
      o.legs === 'skirt' && !o.sits ? 0.2 : 0.13,
      0.09,
      o.sits ? 0.3 : 0,
      0.8,
    ],
    [0.92, 0.17, 0.12],
  ])
  b.slot = 3
  loft(b, 5, [
    [0.9, 0.18 * (o.belly ?? 1), 0.13 * (o.belly ?? 1), 0, 0.86],
    [1.32, 0.2, 0.12],
    [1.44, 0.07, 0.06, 0, 1.05],
  ])
  b.limb = LIMB.head
  const head = b.corners
  b.slot = 1
  loft(b, 5, [
    [1.46, 0.07, 0.07, 0.01, 0.9],
    [1.6, 0.145, 0.145],
    [1.7, 0.13, 0.14, 0.01],
  ])
  b.slot = 2
  const brim = o.hat === 'straw' ? 0.28 : 0.155
  loft(b, 5, [
    [1.64, brim, brim, -0.025, 0.9],
    [1.79, 0.1, 0.1, -0.01, 1.05],
  ])
  large(b, head)
  for (const s of [-1, 1]) {
    if (!o.pose && !o.hands) b.limb = s > 0 ? LIMB.right : LIMB.left
    b.slot = 1
    const v = [
      b.vert(s * 0.18, 1.4, 0, WHITE),
      b.vert(s * 0.26, 1.34, 0, WHITE),
      b.vert(s * 0.27, 0.84, 0.02, WHITE),
      b.vert(s * 0.2, 0.84, 0.02, WHITE),
    ]
    b.both(v[0], v[1], v[2])
    b.both(v[0], v[2], v[3])
  }
  b.limb = LIMB.none
}

const HUES = ['#e8b893', '#5a3a26', '#e5533d', '#3d5a86']

const somebody = (key: string, o: Outfit): Model => ({
  key: o.sits ? `${key}, seated` : key,
  size: 2.1,
  hues: HUES,
  reach: [11, 26, 64, Infinity],
  draw(b, level) {
    b.kind = KIND.plain
    b.cheer = o.hop ?? (o.pose || o.hands ? 0 : 0.6)
    b.crease = 75
    if (level > 2) speck(b, o)
    else {
      legs(b, level, o)
      body(b, level, o)
      arms(b, level, o)
      b.limb = LIMB.head
      const from = b.corners
      b.slot = 1
      const n = [18, 10, 6][level]
      loft(b, n, level > 1 ? HEAD.filter((_, i) => i % 2) : HEAD)
      if (level < 2) face(b, level, !!o.glasses)
      if (o.beard && level < 2) {
        b.slot = 2
        loft(b, n, [
          [1.452, 0.045, 0.045, 0.03, 0.8],
          [1.48, 0.094, 0.098, 0.018, 0.9],
          [1.53, 0.13, 0.13, 0.009],
          [1.555, 0.138, 0.13, 0.002, 1.02],
        ])
      }
      if (o.hat) {
        // Hair that shows below the hat is dark or fair by itself.
        if (level < 2) {
          b.slot = 0
          coloured(
            b,
            ink(o.under ?? (o.hat === 'straw' ? '#8a5a34' : '#46301f')),
            () => hair(b, level, o.cut ?? 'short'),
          )
        }
        hat(b, level, o.hat, o.trim ? ink(o.trim) : undefined)
      } else {
        b.slot = 2
        hair(b, level, o.cut ?? 'short')
      }
      large(b, from)
      b.limb = LIMB.none
    }
    b.crease = undefined
    b.cheer = 0
    b.slot = 0
  },
})

const OUTFITS: Record<string, Outfit> = {
  runner: { cut: 'short', shirt: 'stripes', legs: 'long' },
  dress: { cut: 'long', legs: 'skirt', shirt: 'plain' },
  bob: { cut: 'bob', shirt: 'yoke', legs: 'shorts' },
  dad: { hat: 'cap', shirt: 'badge', legs: 'long', belly: 1.3 },
  gran: {
    cut: 'bun',
    legs: 'skirt',
    shirt: 'vest',
    sleeves: 'long',
    glasses: true,
  },
  farmer: {
    hat: 'straw',
    shirt: 'vest',
    legs: 'long',
    beard: true,
    belly: 1.15,
  },
  tail: {
    cut: 'tail',
    shirt: 'plain',
    legs: 'long',
    sleeves: 'long',
    flag: true,
  },
  curls: { cut: 'curls', shirt: 'stripes', legs: 'shorts', flag: true },
  lad: { hat: 'cap', shirt: 'plain', legs: 'shorts' },
  hipster: {
    cut: 'short',
    shirt: 'plain',
    beard: true,
    glasses: true,
    sleeves: 'long',
  },
  sunny: { hat: 'straw', cut: 'long', shirt: 'plain', legs: 'skirt' },
}
/** For the snow. */
const WARM: Record<string, Outfit> = {
  beanie: { hat: 'beanie', sleeves: 'long', scarf: true, belly: 1.12 },
  scarf: { cut: 'long', sleeves: 'long', scarf: true, flag: true, belly: 1.08 },
}

const models = (sits: boolean) =>
  Object.fromEntries(
    Object.entries({ ...OUTFITS, ...WARM }).map(([key, o]) => [
      key,
      somebody(key, sits ? { ...o, sits } : o),
    ]),
  )
export type Who = keyof typeof OUTFITS | keyof typeof WARM
/** Everybody there is, on their feet and on a seat. */
export const PEOPLE: Record<Who, Model> = models(false)
export const SEATED: Record<Who, Model> = models(true)

const SKINS = ['#f4d0b2', '#e8b893', '#d39a6c', '#b3764a', '#8a5636', '#643c28']
const HAIRS = [
  '#2a1d18',
  '#4a2f20',
  '#7a4c2a',
  '#b5773a',
  '#e0b75a',
  '#a8452a',
  '#c9c4bc',
]
const HATS = ['#e5382f', '#2f7fd0', '#ffc531', '#f4efe6', '#2f9a5a', '#3a3f55']
const STRAW = ['#ecd191', '#e0bd72', '#f4e2b4']
const SHIRTS = [
  '#e5432f',
  '#2f86d0',
  '#ffc22e',
  '#3aa85c',
  '#f58a2a',
  '#fff4e0',
  '#ec6fa0',
  '#7a5fd0',
  '#25b5b0',
]
const PANTS = ['#35507e', '#4a4f63', '#7a5c44', '#c9b58c', '#2d3448', '#6d7f94']
const SKIRTS = [
  '#f07a9a',
  '#5a8fd8',
  '#f5b63a',
  '#6fb06a',
  '#c85a5a',
  '#fff0dc',
]

export type PersonOpts = {
  x?: number
  y?: number
  z?: number
  turn?: number
  /** 1 is a grown-up. Unset, one in four is a child. */
  size?: number
  who?: Who
  /** On a seat whose top is at `y`. */
  sits?: boolean
  /** Dressed for the cold. */
  warm?: boolean
  skin?: string
  /** Hair, or the hat of those who wear one. */
  hair?: string
  /** One colour, or some to choose from. */
  shirt?: string | readonly string[]
  pants?: string
}

/** Somebody who cheers. Who it is and what they wear follows from `seed`. */
export function person(b: Bag, seed: number, o: PersonOpts = {}) {
  const pick = <V>(list: readonly V[], k: number) =>
    list[Math.floor(hash(seed * k) * list.length) % list.length]
  const names = o.warm ? Object.keys(WARM) : Object.keys(OUTFITS)
  const who = o.who ?? pick(names, 3.7)
  const outfit = { ...OUTFITS, ...WARM }[who]
  const child = o.size === undefined && hash(seed * 3.1) > 0.74
  const k = o.size ?? (child ? 0.7 : 0.94 + hash(seed * 5.9) * 0.12)
  // Children are rounder.
  const wide = k * (child ? 1.14 : 0.95 + hash(seed * 8.3) * 0.12)
  const { shirt } = o
  b.stamp((o.sits ? SEATED : PEOPLE)[who], {
    x: o.x,
    // Seated models hang their thighs at 0.76.
    y: (o.y ?? 0) - (o.sits ? 0.76 * k : 0),
    z: o.z,
    turn: o.turn,
    size: [wide, k, wide],
    phase: hash(seed * 7.7),
    hues: [
      o.skin ?? pick(SKINS, 5.3),
      o.hair ??
        (outfit.hat === 'straw'
          ? pick(STRAW, 2.3)
          : outfit.hat
            ? pick(HATS, 2.3)
            : who === 'gran'
              ? '#d8d4cc'
              : pick(HAIRS, 2.3)),
      typeof shirt === 'string' ? shirt : pick(shirt ?? SHIRTS, 1),
      o.pants ?? pick(outfit.legs === 'skirt' ? SKIRTS : PANTS, 6.1),
    ],
  })
}

export type Figure = Outfit & {
  x?: number
  y?: number
  z?: number
  turn?: number
  /** 1 is a grown-up of 1.78 m. */
  size?: number
  skin?: string
  /** Hair, or the hat of those who wear one. */
  hair?: string
  /** Colour of the shirt. */
  top?: string
  pants?: string
  /** Who it is, where nothing else says so. */
  seed?: number
}

/** Everybody drawn by `figure`, so that the same one is not made twice. */
const known = new Map<string, Model>()

/**
 * Somebody with a part to play: a cook, a band, a man on a ladder. For scenery
 * and for models that move. Give a `pose`, or say where the `hands` are and
 * draw what they hold there, in metres of a grown-up who stands on y = 0 and
 * faces +z. Hands reach 0.48 m from the shoulders at 0.2, 1.36.
 */
export function figure(b: Bag, o: Figure = {}) {
  const { x, y = 0, z, turn, size = 1, seed = 1, ...rest } = o
  const { skin, hair, top, pants, ...wears } = rest
  const outfit: Outfit = { pose: 'stand', ...wears }
  const key = JSON.stringify(outfit)
  let model = known.get(key)
  if (!model) known.set(key, (model = somebody(key, outfit)))
  const pick = (list: readonly string[], k: number) =>
    list[Math.floor(hash(seed * k) * list.length) % list.length]
  b.stamp(model, {
    x,
    y: y - (o.sits ? 0.76 * size : 0),
    z,
    turn,
    size,
    phase: hash(seed * 7.7),
    hues: [
      skin ?? pick(SKINS, 5.3),
      hair ?? pick(outfit.hat ? HATS : HAIRS, 2.3),
      top ?? pick(SHIRTS, 1),
      pants ?? pick(outfit.legs === 'skirt' ? SKIRTS : PANTS, 6.1),
    ],
  })
}
