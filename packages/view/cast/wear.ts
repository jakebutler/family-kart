import * as T from 'three'
import { partDetail } from '../geometry'
import {
  arms,
  type ArmSpec,
  blend,
  dig,
  egg,
  pill,
  Swing,
  twin,
} from './anatomy'
import {
  chain,
  type Clay,
  type Field,
  type Hue,
  limb,
  mix,
  mold,
  type Paint,
  type Rib,
  rise,
  type SkinPaint,
  split,
  type Tint,
  type Triple,
} from './clay'
import { type Figure, onSkull } from './figure'
import { MAT } from './mats'
import { chrome, eggSticker, paint, rubber, steel, sticker } from './parts'

const TAU = Math.PI * 2
const wave = Math.sin

/** What an outfit changes on an animal. */
export type Wear = {
  arms: {
    /** Without a sleeve the animal's own arm shows. */
    sleeve?: Hue
    cuff?: Hue
    /** A glove of this colour. */
    glove?: Hue
    /** Ends above the elbow. */
    short?: boolean
    fabric?: (c: Clay) => Clay
  }
  /**
   * The colours of the body: `y` goes from the seat to the neck, `x` from side
   * to side and `z` from the front (-1) to the back (1). Without them the
   * animal wears its own coat.
   */
  shirt?: Paint
  /** Covers the crown of the head: no room for a tuft of hair. */
  closed?: boolean
  fabric?: (c: Clay) => Clay
  dress?: (f: Figure) => void
}

// ---------------------------------------------------------------------- cloth

export const cotton = (c: Clay) => c.as(MAT.cloth, 0.15, 0, 0)
export const denim = (c: Clay) => c.as(MAT.cloth, 0.15, 0, 0.5)
export const canvas = (c: Clay) => c.as(MAT.cloth, 0.15, 0, 1)
export const wool = (c: Clay) => c.as(MAT.knit, 0.1)
export const fleece = (c: Clay) => c.as(MAT.fur, 0.2, 0.034, 0.2)
export const leather = (c: Clay) => c.as(MAT.leather, 0.5)

/** Walks from outside to where a surface lies. */
export function land(field: Field, from: Triple, to: Triple, lift = 0): Triple {
  const d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
  const far = Math.hypot(...d)
  let t = 0
  for (let i = 0; i < 40 && t < far; i++) {
    const [x, y, z] = d.map((v, k) => from[k] + (v / far) * t)
    const gap = field(x, y, z) - lift
    if (gap < 0.0008) break
    t += gap * 0.9
  }
  return d.map((v, k) => from[k] + (v / far) * t) as Triple
}

/** Something thin laid over the body along these places: a seam or a strap. */
export function lay(
  c: Clay,
  f: Figure,
  tone: SkinPaint,
  way: readonly Triple[],
  wide: number,
  thick = wide,
  steps = 14,
) {
  const form = f.form
  if (!form) return
  const many = Math.max(way.length, 7)
  const ribs = Array.from({ length: many }, (_, i): Rib => {
    const u = (i / (many - 1)) * (way.length - 1)
    const k = Math.min(way.length - 2, Math.floor(u))
    const [p, q] = [way[k], way[k + 1]]
    const at = p.map((v, j) => v + (q[j] - v) * (u - k))
    const out = Math.hypot(at[0], at[2]) || 1
    const far: Triple = [
      at[0] + (at[0] / out) * 0.4,
      at[1],
      at[2] + (at[2] / out) * 0.4,
    ]
    const to: Triple = [0, at[1] * 0.8 + 0.04, 0]
    return [...land(form, far, to, thick * 0.4), wide, thick]
  })
  // Its width lies along the body: mostly up and down on a belt, and across on
  // a strap.
  const [a, b] = [ribs[0], ribs[many - 1]]
  const flat = Math.abs(a[1] - b[1]) < 0.06
  c.skin(tone, ribs, {
    steps,
    sides: wide > thick * 1.5 ? 10 : 6,
    square: wide > thick * 1.5 ? 3 : 2,
    across: flat ? [0, 1, 0] : [1, 0, 0],
  })
}

/** Folds that run round the waist and pull toward the shoulders. */
const folds = (x: number, y: number, z: number) => {
  const a = Math.atan2(x, z)
  const waist = Math.exp(-(((y - 0.08) / 0.09) ** 2))
  const arm =
    Math.exp(-(((y - 0.3) / 0.08) ** 2)) * rise(0.5, 1, Math.abs(wave(a)))
  return (
    waist * 0.006 * wave(y * 74 + wave(a * 3) * 1.6 + wave(a * 5 + 1) * 0.8) +
    arm * 0.004 * wave(y * 50 + Math.abs(x) * 34 + z * 12)
  )
}

/** The body in its shirt, or in its own coat. */
export function trunk(
  f: Figure,
  wear: Wear,
  own: { paint: Paint; fur: number; mat?: (c: Clay) => Clay },
  tall = 0.5,
  slope = 0.72,
) {
  const { w, d } = f.chest
  const form = blend(
    0.11,
    egg(0, 0.03, 0.01, w * 1.04, 0.21, d * 1.06),
    egg(0, tall * 0.46, -0.012, w * 0.97, tall * 0.44, d * 0.98),
    twin(egg(w * 0.66, tall * slope, -0.06, w * 0.36, tall * 0.22, d * 0.44)),
    pill([0, tall * 0.7, -0.03], [0, tall * 0.98, -0.05], w * 0.62, w * 0.5),
  )
  f.form = form
  const { shirt } = wear
  mold(f.torso, (c) => {
    if (!shirt) {
      const p = (own.mat ?? ((q: Clay) => q.as(MAT.fur, 0.3, own.fur)))(c)
      p.sculpt(own.paint, form, [0, tall * 0.42, 0], tall * 1.1, {
        pole: [0, 1, 0],
        front: 1,
      })
      return
    }
    const cloth = (wear.fabric ?? cotton)(c)
    const scale =
      typeof shirt === 'function'
        ? (x: number, y: number, z: number): Tint =>
            shirt(x / w, y / tall, z / d)
        : shirt
    const worn: Field =
      partDetail() < 2 ? (x, y, z) => form(x, y, z) - folds(x, y, z) : form
    cloth.sculpt(scale, worn, [0, tall * 0.42, 0], tall * 1.1, {
      fine: 1.3,
      pole: [0, 1, 0],
      front: 1,
    })
  })
  return form
}

/** A row of stitches over the body. */
export const stitches = (
  c: Clay,
  f: Figure,
  way: readonly Triple[],
  cloth: Hue,
  thread: Hue,
) => {
  if (partDetail() < 2)
    lay(c.as(MAT.stitch, 0.2), f, { a: cloth, b: thread, m: -1 }, way, 0.006)
}

/** A belt with a buckle, round the waist. */
export function belt(f: Figure, tone: Hue, metal: Hue = '#ffd36a', y = 0.06) {
  const { w, d } = f.chest
  mold(f.torso, (c) => {
    const at = (a: number): Triple => [
      Math.sin(a) * w * 1.2,
      y,
      -Math.cos(a) * d * 1.2,
    ]
    const ring = Array.from({ length: 25 }, (_, i) => at((i / 24) * TAU))
    lay(leather(c), f, tone, ring, 0.036, 0.014, 40)
    const front = land(f.form!, [0, y, -d * 1.6], [0, y, 0], 0.012)
    const p = chrome(c).at(...front)
    p.soft(metal, 0, 0, 0, 0.13, 0.095, 0.02, 0.014)
    leather(c)
      .at(...front)
      .soft(tone, 0, 0, -0.006, 0.085, 0.055, 0.02, 0.008)
    p.soft(metal, 0.012, 0, -0.018, 0.075, 0.012, 0.012, 0.004)
  })
}

/** A zip down the front, with its puller. */
export function zip(f: Figure, tone: Hue, metal: Hue = '#dfe5ee') {
  const { d, neck } = f.chest
  mold(f.torso, (c) => {
    const way: Triple[] = [
      [0, neck[0] * 0.94, -d * 1.3],
      [0, neck[0] * 0.5, -d * 1.3],
      [0, 0.09, -d * 1.3],
    ]
    lay(cotton(c), f, tone, way, 0.02, 0.008)
    lay(steel(c, 0.8), f, metal, way, 0.006, 0.01)
    const top = land(f.form!, [0, neck[0] * 0.8, -d * 1.6], [0, 0.3, 0], 0.012)
    steel(c, 0.9)
      .at(...top)
      .soft(metal, 0, -0.03, 0, 0.02, 0.07, 0.01, 0.005)
  })
}

// ---------------------------------------------------------------------- hands

/** A padded glove whose fingers curl round the rim. It reaches along -z. */
export function glove(c: Clay, tone: Hue, trim: Hue, r: number) {
  const p = leather(c)
  const finger = (i: number) => {
    const u = (i / 3) * 2 - 1
    const [x, k] = [u * r * 0.68, 1 - Math.abs(u) * 0.12]
    return blend(
      r * 0.12,
      pill(
        [x * 0.92, r * 0.1, -r * 0.35],
        [x, r * 0.06, -r * 1.12 * k],
        r * 0.235,
      ),
      pill(
        [x, r * 0.06, -r * 1.12 * k],
        [x, -r * 0.5, -r * 1.2 * k],
        r * 0.235,
        r * 0.21,
      ),
    )
  }
  p.sculpt(
    (x, _y, z) =>
      split(
        tone,
        trim,
        (Math.abs(z + r * 0.1) - r * 0.09) * -20 -
          (Math.abs(x) > r * 0.8 ? 1 : 0),
      ),
    blend(
      r * 0.06,
      blend(
        r * 0.3,
        egg(0, 0, r * 0.1, r * 0.98, r * 0.62, r * 0.9),
        egg(0, -0.02, r * 0.75, r * 0.72, r * 0.62, r * 0.5),
      ),
      finger(0),
      finger(1),
      finger(2),
      finger(3),
      pill(
        [-r * 0.75, -r * 0.1, r * 0.1],
        [-r * 0.86, -r * 0.5, -r * 0.62],
        r * 0.3,
        r * 0.26,
      ),
    ),
    [0, -r * 0.05, -r * 0.35],
    r * 2,
    { fine: 1.7, front: 1 },
  )
  if (partDetail() > 1) return
  // A strap over the wrist, and stitches on the back of the hand.
  p.at(0, 0, r * 0.95, { x: Math.PI / 2 }, [1, 1, 0.86]).hoop(
    trim,
    0,
    0,
    0,
    r * 0.72,
    r * 0.13,
    undefined,
    TAU,
    2,
  )
  for (const u of [-0.45, 0, 0.45])
    c.as(MAT.stitch, 0.2).rod(
      { a: tone, b: trim, m: -1 },
      [u * r * 0.9, r * 0.5, r * 0.3],
      [u * r, r * 0.42, -r * 0.4],
      0.005,
      0.005,
      4,
    )
}

/** Arms in sleeves, or bare ones, that hold the wheel in gloves or paws. */
export function dressArms(
  f: Figure,
  wear: Wear,
  own: {
    paint: SkinPaint
    mat: (c: Clay) => Clay
    /** The bare hand of this size. */
    hand: (c: Clay, r: number, s: number) => void
    r?: number
  },
  spec: Partial<ArmSpec> = {},
) {
  const { sleeve, cuff, glove: mitt, short, fabric = cotton } = wear.arms
  const { w } = f.chest
  const thick = spec.thick ?? [0.12, 0.095, 0.072]
  const r = own.r ?? 0.105
  return arms(f, {
    shoulder: [w * 0.86, 0.33, -0.07],
    long: [0.27, 0.29],
    paint: own.paint,
    skin: own.mat,
    hand: (c, s) =>
      mitt ? glove(c, mitt, cuff ?? mitt, r) : own.hand(c, r, s),
    ...spec,
    thick,
    sleeve: sleeve
      ? {
          to: short ? 0.42 : 1,
          paint: sleeve,
          skin: fabric,
          wide: short ? 1.28 : 1.12,
        }
      : undefined,
    cuff:
      sleeve && !short
        ? (c) => {
            const [, , end] = thick
            const long = (spec.long?.[1] ?? 0.29) * 0.9
            const p = fabric(c)
            p.lathe(cuff ?? sleeve, 0, long - 0.055, 0, [
              [end * 1.16, 0],
              [end * 1.36, 0.008],
              [end * 1.38, 0.06],
              [end * 1.3, 0.072],
              [end * 1.0, 0.07],
            ])
          }
        : undefined,
  })
}

// ----------------------------------------------------------------------- hats

/** Something worn on the head, drawn for a skull of the usual size. */
function hat(f: Figure, draw: (c: Clay) => void, loose = 0) {
  const g = limb(f.head, 0, 0, 0, (c) => draw(onSkull(c, f.skull)))
  if (loose) {
    const lid = new Swing(0.12, 0.2)
    f.moves.push((b) => {
      const { t, air, pace, woe } = b
      const up = lid.step(air * 0.6 + (b.bump ?? 0) * 0.5, b)
      g.position.y = loose * (0.09 * up + 0.007 * pace * wave(t * 17))
      g.rotation.x = loose * (0.06 * pace + 0.14 * up - 0.2 * woe)
      g.rotation.z = loose * (b.turn - b.lag) * 0.1
    })
  }
  return g
}

/** A strip over the top of a hat, from front to back. */
function band(
  c: Clay,
  tone: Hue,
  h: number,
  d: number,
  w: number,
  from: number,
  to: number,
  thick = 0.016,
) {
  c.skin(
    tone,
    Array.from({ length: 11 }, (_, i) => {
      const a = from + ((to - from) * i) / 10
      return [0, Math.cos(a) * h, Math.sin(a) * d, w, thick]
    }),
    { steps: 14, sides: 8, square: 3 },
  )
}

/**
 * Goggles with one wide lens that bends round the brow. The pen's origin is the
 * middle of the glass, and `bend` the radius that it bends about.
 */
function visor(
  c: Clay,
  w: number,
  h: number,
  frame: Hue,
  glass: Hue,
  bend = 0.46,
  notch = 0.45,
) {
  const at = (a: number, k: number, out: number): Triple => {
    const pow = (v: number, n: number) => Math.sign(v) * Math.abs(v) ** n
    const [u, v] = [
      pow(Math.cos(a), 0.62) * w * k,
      pow(Math.sin(a), 0.7) * h * k,
    ]
    // Room for the nose below.
    const nose = v < 0 ? notch * h * Math.exp(-((u / (w * 0.22)) ** 2)) * k : 0
    const [r, t] = [bend + out, u / bend]
    return [Math.sin(t) * r, v + nose, bend - Math.cos(t) * r]
  }
  const ring = (k: number, out: number, thick: number, deep: number) =>
    Array.from({ length: 49 }, (_, i): Rib => [
      ...at((i / 48) * TAU, k, out),
      thick,
      deep,
    ])
  cotton(c).skin('#2b2f3d', ring(1.0, -0.035, 0.024, 0.026), {
    steps: 40,
    sides: 7,
    across: [0, 0, 1],
  })
  c.as(MAT.rubber, 0.75).skin(frame, ring(1.02, 0.004, 0.026, 0.022), {
    steps: 44,
    sides: 8,
    across: [0, 0, 1],
  })
  c.as(MAT.glass, 1, 0, 0.12).loft(
    (_x, y) => mix(glass, '#ffffff', rise(-h, h, y) * 0.25),
    [0.01, 0.3, 0.6, 0.82, 0.98].map((k) =>
      Array.from({ length: 41 }, (_, i) =>
        at((i / 40) * TAU, k, 0.012 + 0.02 * (1 - k * k)),
      ),
    ),
  )
}

/** An elastic strap round the head, with a buckle at the back. */
function strap(
  c: Clay,
  tone: Hue,
  line: Hue,
  r: number,
  y: number,
  wide = 0.05,
) {
  const p = c.at(0, y, 0)
  canvas(p).hoop(tone, 0, 0, 0, r, 0.014, undefined, TAU, wide / 0.014)
  if (partDetail() > 2) return
  canvas(p).hoop(line, 0, 0, 0, r + 0.004, 0.0125, undefined, TAU, wide / 0.032)
  chrome(p).soft('#dfe5ee', 0.07, 0, r + 0.012, 0.05, wide * 2.3, 0.02, 0.008)
  chrome(p).soft('#dfe5ee', -0.07, 0, r + 0.012, 0.05, wide * 2.3, 0.02, 0.008)
}

/**
 * An open racing helmet: lacquer with flakes, two stripes, a race number at the
 * back, vents, a padded lining and goggles pushed up on it.
 */
export function helmet(
  f: Figure,
  tone: Hue,
  stripe: Hue,
  opts: { glass?: Hue; line?: Hue; number?: number } = {},
) {
  const { glass, line = stripe, number } = opts
  f.crown = 0.43
  hat(f, (c) => {
    const p = c.at(0, 0.02, 0.01, { x: 0.3 })
    paint(p, 0.55).dome(
      (_x, y) => split(tone, line, (0.215 - y) * 14),
      0,
      0,
      0,
      0.535,
      0.49,
      0.505,
      0.13,
    )
    // Stripes over the top, laid on so that their edges are clean.
    const over = paint(p, 0.3)
    band(over, stripe, 0.489, 0.504, 0.075, -1.32, 1.33, 0.006)
    for (const s of [1, -1])
      band(
        over.at(s * 0.105, 0, 0),
        line,
        0.479,
        0.494,
        0.011,
        -1.32,
        1.33,
        0.006,
      )
    // The lining, and a rubber lip where the two meet.
    c.as(MAT.cloth, 0.1)
      .at(0, 0.02, 0.01, { x: 0.3 })
      .dome('#2a2d3a', 0, 0, 0, 0.51, 0.47, 0.48, 0.1)
    // The lip is an ellipse, not a ring, so it is drawn on a stretched pen.
    const lip = c.at(0, 0.02, 0.01, { x: 0.3 }, [0.532, 1, 0.502])
    lip.as(MAT.rubber, 0.55).hoop('#14161f', 0, 0.062, 0, 1, 0.026)
    p.both((q) => {
      // Slots for air, front and back.
      for (const [a, b] of [
        [0.36, -0.62],
        [0.36, 0.5],
      ]) {
        const n = new T.Vector3(
          Math.sin(a) * Math.abs(Math.cos(b)),
          Math.cos(a) * Math.abs(Math.cos(b)),
          Math.sin(b),
        ).normalize()
        const g = q
          .toward(
            [n.x * 0.533, n.y * 0.488, n.z * 0.503],
            [n.x * 0.9, n.y * 0.9, n.z * 0.9],
          )
          .as(MAT.rubber, 0.2)
        g.ball('#0c0e16', 0, 0, 0, 0.03, 0.008, 0.062)
        g.as(MAT.rubber, 0.6)
          .at(0, 0.004, 0, {}, [0.5, 1, 1])
          .hoop('#1c2030', 0, 0, 0, 0.068, 0.011)
      }
      // Where the chin strap is riveted on.
      steel(q, 0.9).ball('#e8edf5', 0.515, 0.1, 0.02, 0.012, 0.024, 0.024)
    })
    if (number !== undefined)
      eggSticker(
        p,
        `no${number}`,
        [0, 0, 0],
        [0.549, 0.504, 0.519],
        0,
        0.74,
        0.27,
      )
    if (glass) {
      strap(
        c.at(0, 0.02, 0.01, { x: 0.26 }, [0.512, 1, 0.482]),
        '#1d2130',
        stripe,
        1,
        0.19,
      )
      visor(c.at(0, 0.27, -0.485, { x: 0.5 }), 0.3, 0.115, '#1a1d29', glass)
    }
  })
}

/** Two round lenses in brass, with leather cups. */
function goggles(c: Clay, y: number, z: number, glass: Hue, tip: number) {
  const g = c.at(0, y, z, { x: tip })
  g.both((p) => {
    const q = p.at(0.135, 0, 0, { y: -0.24 })
    leather(q).lathe(
      '#5b3420',
      0,
      0,
      0,
      [
        [0.145, -0.05],
        [0.138, 0.0],
        [0.118, 0.022],
      ],
      { x: -Math.PI / 2 },
    )
    steel(q, 0.85).lathe(
      '#d9a03c',
      0,
      0,
      0,
      [
        [0.13, 0.0],
        [0.134, 0.03],
        [0.124, 0.05],
        [0.104, 0.05],
        [0.1, 0.034],
      ],
      { x: -Math.PI / 2 },
    )
    q.as(MAT.glass, 1, 0, 0.1).ball(glass, 0, 0, -0.03, 0.106, 0.106, 0.026)
    for (const a of [0.8, 2.36, 3.9, 5.5])
      steel(q, 0.9).ball(
        '#ffe0a0',
        Math.sin(a) * 0.117,
        Math.cos(a) * 0.117,
        -0.052,
        0.008,
      )
  })
  steel(g, 0.85).skin(
    '#d9a03c',
    [
      [-0.045, 0.01, -0.03, 0.014],
      [0, 0.024, -0.042, 0.014],
      [0.045, 0.01, -0.03, 0.014],
    ],
    { steps: 5, across: [0, 1, 0] },
  )
}

/** A leather flying cap with flaps, sheepskin and brass goggles. */
export function flyer(f: Figure, hide = '#7b4a2b', lining = '#f3dfb8') {
  f.crown = 0.42
  hat(f, (c) => {
    const p = c.at(0, 0.01, 0.015, { x: 0.34 })
    leather(p).dome(hide, 0, 0, 0, 0.53, 0.485, 0.5, -0.05)
    // Four panels, sewn together with a raised seam.
    band(leather(p), '#6a3d22', 0.487, 0.503, 0.018, -1.45, 1.5, 0.008)
    leather(p).skin(
      '#6a3d22',
      Array.from({ length: 11 }, (_, i): Rib => {
        const a = -1.45 + 0.29 * i
        return [Math.sin(a) * 0.533, Math.cos(a) * 0.488, 0, 0.008, 0.018]
      }),
      { steps: 14, sides: 8, across: [0, 1, 0] },
    )
    fleece(c.at(0, -0.015, 0.03, { x: 0.34 }, [0.52, 1, 0.5])).hoop(
      lining,
      0,
      0,
      0,
      1,
      0.05,
    )
    c.both((q) => {
      leather(q).skin(
        hide,
        [
          [0.5, 0.06, -0.04, 0.17, 0.04],
          [0.525, -0.12, -0.08, 0.16, 0.042],
          [0.49, -0.3, -0.12, 0.1, 0.04],
          [0.46, -0.38, -0.13, 0.03, 0.025],
        ],
        { across: [0, 0, 1], steps: 8, sides: 12 },
      )
      fleece(q).skin(
        lining,
        [
          [0.47, 0.03, -0.05, 0.19, 0.03],
          [0.49, -0.13, -0.09, 0.185, 0.032],
          [0.455, -0.32, -0.13, 0.125, 0.03],
          [0.425, -0.41, -0.14, 0.04, 0.02],
        ],
        { across: [0, 0, 1], steps: 6, sides: 10 },
      )
      // A strap with a snap.
      leather(q).skin(
        '#5b3420',
        [
          [0.55, -0.2, -0.1, 0.022, 0.008],
          [0.5, -0.36, -0.14, 0.022, 0.008],
          [0.44, -0.47, -0.17, 0.02, 0.008],
        ],
        { across: [0, 0, 1], steps: 5, sides: 6 },
      )
      steel(q, 0.9).ball('#e2ad4c', 0.572, -0.2, -0.1, 0.012, 0.022, 0.022)
    })
    strap(
      c.at(0, 0.03, 0.02, { x: 0.3 }, [0.535, 1, 0.505]),
      '#4b2f1c',
      '#8a5a33',
      1,
      0.17,
      0.034,
    )
    goggles(c, 0.275, -0.455, '#9fe6ff', 0.55)
  })
}

/** A straw sun hat. The ears come up through the brim. */
export function straw(f: Figure, ribbon: Hue, trim?: (c: Clay) => void) {
  f.crown = 0.62
  return hat(
    f,
    (c) => {
      const h = c.at(0, 0.25, 0.02, { x: 0.12 })
      const p = h.as(MAT.straw, 0.3)
      // The brim waves a little, as old ones do.
      const rim = 40
      const place = (i: number, k: number, up: number): Triple => {
        const a = (i / rim) * TAU
        const r = 0.36 + 0.42 * k
        const sag = 0.02 * wave(a * 3 + 1) * k * k + 0.012 * wave(a * 5) * k
        return [
          Math.sin(a) * r,
          up - 0.05 * k * k + sag + 0.04,
          Math.cos(a) * r,
        ]
      }
      const round = (k: number, up: number) =>
        Array.from({ length: rim + 1 }, (_, i) => place(i, k, up))
      p.loft(
        '#f0cc74',
        [
          round(0, 0.014),
          round(0.35, 0.012),
          round(0.7, 0.012),
          round(1, 0.012),
        ],
        true,
      )
      p.loft('#c99a4a', [
        round(0, -0.012),
        round(0.35, -0.012),
        round(0.7, -0.012),
        round(1, -0.012),
      ])
      p.skin(
        '#dcae55',
        Array.from({ length: rim + 1 }, (_, i): Rib => [
          ...place(i, 1.01, 0),
          0.02,
        ]),
        { steps: 44, sides: 7, across: [0, 1, 0] },
      )
      p.lathe(
        '#f3d27e',
        0,
        0,
        0,
        [
          [0.385, 0.03],
          [0.38, 0.12],
          [0.362, 0.24],
          [0.33, 0.31],
          [0.26, 0.35],
          [0.14, 0.372],
          [0, 0.378],
        ],
        undefined,
        24,
      )
      cotton(h).lathe(
        ribbon,
        0,
        0,
        0,
        [
          [0.386, 0.045],
          [0.396, 0.055],
          [0.39, 0.135],
          [0.374, 0.145],
        ],
        undefined,
        24,
      )
      trim?.(h)
      // The ribbon's bow at the back.
      bow(cotton(h).at(0, 0.095, 0.4), ribbon, 0.1)
    },
    0.8,
  )
}

/** A bow with two loops and two ends, seen from +z. */
export function bow(c: Clay, tone: Hue, r: number) {
  c.both((p) => {
    p.skin(
      tone,
      [
        [0.01, 0, 0.01, r * 0.12, r * 0.1],
        [r * 0.5, r * 0.32, r * 0.16, r * 0.34, r * 0.2],
        [r * 0.95, r * 0.36, r * 0.1, r * 0.4, r * 0.2],
        [r * 1.16, r * 0.3, 0.0, r * 0.2, r * 0.12],
        [r * 1.2, r * 0.26, -0.01, 0, 0],
      ],
      { across: [0, 1, 0], steps: 9, sides: 10 },
    )
    p.skin(
      tone,
      [
        [0.01, -r * 0.1, 0.01, r * 0.12, r * 0.05],
        [r * 0.3, -r * 0.65, r * 0.12, r * 0.22, r * 0.05],
        [r * 0.55, -r * 1.3, r * 0.05, r * 0.28, r * 0.04],
      ],
      { across: [1, 0, 0], steps: 7, sides: 8 },
    )
  })
  c.ball(tone, 0, 0, r * 0.08, r * 0.22, r * 0.25, r * 0.18)
}

/** Orange blossom: five waxy petals, a gold heart and stamens. */
export function blossom(
  c: Clay,
  x: number,
  y: number,
  z: number,
  r = 0.09,
  tone: Hue = '#ffffff',
) {
  const q = c
    .at(x, y, z)
    .at(0, 0, 0, { y: Math.atan2(x, z) })
    .at(0, 0, 0, { x: -0.35 })
  const p = q.as(MAT.skin, 0.5, 0, 0.2)
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU
    p.at(0, 0, 0, { z: -a }).skin(
      (u) => mix('#ffe9a8', tone, u * 2.2),
      [
        [0, r * 0.05, 0.012, r * 0.12, r * 0.05],
        [0, r * 0.45, 0.0, r * 0.36, r * 0.08],
        [0, r * 0.85, r * 0.16, r * 0.34, r * 0.06],
        [0, r * 1.1, r * 0.34, 0, 0],
      ],
      { steps: 6, sides: 8, cup: 0.3 },
    )
  }
  q.as(MAT.fur, 0.3, 0.008).ball(
    '#ffb91e',
    0,
    0,
    r * 0.14,
    r * 0.24,
    r * 0.24,
    r * 0.2,
  )
}

export function leaf(
  c: Clay,
  x: number,
  y: number,
  z: number,
  turn: number,
  r = 0.14,
) {
  c.at(x, y, z, { y: turn, x: -0.5 })
    .as(MAT.skin, 0.55, 0, 0.3)
    .skin(
      (u, a) =>
        mix('#2a7d34', '#63bf4b', u * 0.6 + 0.3 * Math.abs(Math.cos(a))),
      [
        [0, 0, 0, 0.01, 0.01],
        [0, 0.012, r * 0.45, r * 0.32, 0.012],
        [0, 0, r * 0.95, r * 0.28, 0.01],
        [0, -0.02, r * 1.5, 0, 0],
      ],
      { steps: 6, sides: 8, cup: 0.35 },
    )
}

/** A flat-brimmed ranger's hat of felt, with four dents and a gold cord. */
export function campaign(f: Figure) {
  f.crown = 0.66
  hat(
    f,
    (c) => {
      const h = c.at(0, 0.24, 0.02, { x: 0.1 })
      const felt = h.as(MAT.cloth, 0.05, 0, 0)
      felt.lathe(
        ['#8a6239', '#8a6239', '#a87a48', '#a87a48', '#a87a48'],
        0,
        0,
        0,
        [
          [0, -0.016],
          [0.72, -0.016],
          [0.745, 0.006],
          [0.735, 0.026],
          [0.6, 0.012],
          [0.39, 0.02],
        ],
        undefined,
        28,
      )
      // The brim's edge is bound and stitched twice.
      felt.hoop('#8f6638', 0, 0.006, 0, 0.74, 0.017)
      const pinch = [0.785, 2.356, 3.927, 5.498].map((a) =>
        egg(Math.sin(a) * 0.37, 0.36, Math.cos(a) * 0.37, 0.15, 0.2, 0.15),
      )
      felt.sculpt(
        '#b1834f',
        dig(
          0.1,
          dig(
            0.1,
            dig(
              0.1,
              dig(
                0.1,
                blend(
                  0.12,
                  egg(0, 0.05, 0, 0.4, 0.3, 0.4),
                  egg(0, 0.26, 0, 0.3, 0.19, 0.3),
                ),
                pinch[0],
              ),
              pinch[1],
            ),
            pinch[2],
          ),
          pinch[3],
        ),
        [0, 0.12, 0],
        0.6,
        { pole: [0, 1, 0], front: 1, fine: 1.2 },
      )
      leather(h).lathe(
        '#4b2f1c',
        0,
        0,
        0,
        [
          [0.405, 0.025],
          [0.412, 0.035],
          [0.405, 0.085],
          [0.392, 0.095],
        ],
        undefined,
        26,
      )
      steel(h, 0.8).hoop('#ffcf4a', 0, 0.09, 0, 0.402, 0.011)
      for (const s of [1, -1]) {
        steel(h, 0.85).disc(
          '#ffcf4a',
          0,
          0.075,
          s * 0.412,
          0.055,
          0.024,
          'z',
          0.008,
        )
        steel(h, 0.6).disc(
          '#4f7a3a',
          0,
          0.075,
          s * 0.42,
          0.036,
          0.022,
          'z',
          0.006,
        )
        steel(h, 0.9).ball('#ffe9a0', 0, 0.075, s * 0.43, 0.016, 0.016, 0.01)
      }
    },
    0.5,
  )
}

/** A twisted festival headband of two cloths, knotted at the back. */
export function hachimaki(f: Figure, a: Hue = '#ffffff', b: Hue = '#e23b3b') {
  hat(f, (c) => {
    const p = cotton(c).at(0, 0.2, 0.0, { x: 0.18 }, [1.03, 1, 1])
    const twists = 9
    for (const [tone, from] of [
      [a, 0],
      [b, Math.PI],
    ] as const)
      p.skin(
        tone,
        Array.from({ length: 73 }, (_, i): Rib => {
          const u = (i / 72) * TAU
          const q = u * twists + from
          const r = 0.462 + Math.cos(q) * 0.024
          return [
            Math.sin(u) * r,
            Math.sin(q) * 0.026,
            Math.cos(u) * r,
            0.036,
            0.036,
          ]
        }),
        { steps: 90, sides: 7, across: [0, 1, 0] },
      )
    const k = cotton(c).at(0, 0.13, 0.5)
    k.ball(b, 0, 0, 0, 0.085, 0.07, 0.06, { z: 0.4 })
    k.ball(a, 0.03, 0.02, 0.01, 0.06, 0.05, 0.05, { z: -0.6 })
    k.both((q) => {
      q.skin(
        [a, b],
        [
          [0.03, 0.01, 0.0, 0.03, 0.018],
          [0.14, 0.08, 0.07, 0.062, 0.018],
          [0.27, 0.05, 0.12, 0.075, 0.012],
        ],
        { steps: 8, across: [0, 1, 0], sides: 8 },
      )
    })
  })
}

/** A terry band round the head. */
export function sweatband(f: Figure, main: Hue, line: Hue, y = 0.17) {
  hat(f, (c) => {
    const r = Math.sqrt(1 - (y / 0.46) ** 2) * 0.49 + 0.012
    const p = c
      .at(0, y, 0, { x: 0.16 }, [1.02, 1, 0.97])
      .as(MAT.fur, 0.1, 0.012, 0)
    p.hoop(main, 0, 0, 0, r, 0.036, undefined, TAU, 1.8)
    p.hoop(line, 0, 0, 0, r + 0.012, 0.027, undefined, TAU, 0.8)
  })
}

/** A knitted hat with a turned-up rib, a pattern and a bobble. */
export function woolly(f: Figure, main: Hue, trim: Hue, bobble: Hue) {
  f.crown = 0.5
  hat(f, (c) => {
    const p = wool(c).at(0, 0.06, 0.01, { x: 0.24 })
    // Zigzags between two lines.
    p.dome(
      (x, y, z) => {
        const a = Math.atan2(x, z)
        const saw = Math.abs((((((a / TAU) * 12) % 1) + 1) % 1) - 0.5) * 0.16
        const m = Math.max(
          0.03 - Math.abs(y - 0.42 - saw + 0.04),
          0.014 - Math.abs(y - 0.33),
          0.014 - Math.abs(y - 0.58),
        )
        return split(main, trim, m * 40)
      },
      0,
      0,
      0,
      0.512,
      0.5,
      0.488,
      0.08,
      undefined,
    )
    // Ribs all round the cuff.
    const n = [44, 34, 0, 0, 0][partDetail()]
    const q = wool(c).at(0, 0.115, 0.02, { x: 0.24 }, [0.508, 1, 0.484])
    q.hoop(trim, 0, 0, 0, 1, 0.062, undefined, TAU, 1.35)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      wool(c)
        .at(0, 0.115, 0.02, { x: 0.24 })
        .rod(
          trim,
          [Math.sin(a) * 0.566, -0.07, Math.cos(a) * 0.542],
          [Math.sin(a) * 0.566, 0.07, Math.cos(a) * 0.542],
          0.02,
          0.02,
          5,
        )
    }
    c.as(MAT.fur, 0.2, 0.07).ball(bobble, 0, 0.62, 0.15, 0.115)
  })
}

/** A diving mask on the forehead, with its snorkel. */
export function snorkel(f: Figure, tone: Hue) {
  hat(f, (c) => {
    visor(
      c.at(0, 0.27, -0.485, { x: 0.5 }),
      0.25,
      0.13,
      tone,
      '#8fe4ff',
      0.42,
      0.7,
    )
    strap(
      c.at(0, 0, 0.01, { x: 0.22 }, [0.485, 1, 0.465]),
      '#20253a',
      tone,
      1,
      0.18,
      0.036,
    )
    const tube = c.as(MAT.rubber, 0.8)
    tube.skin(
      (u) => split(tone, '#ff7a59', (u - 0.8) * 12),
      [
        [0.46, -0.24, -0.34, 0.036],
        [0.53, -0.14, -0.14, 0.036],
        [0.548, 0.16, 0.0, 0.036],
        [0.535, 0.5, 0.06, 0.038],
        [0.52, 0.72, 0.1, 0.038],
      ],
      { steps: 14, sides: 10 },
    )
    tube.lathe(
      '#20253a',
      0.52,
      0.72,
      0.1,
      [
        [0.044, -0.02],
        [0.046, 0.01],
        [0.03, 0.012],
        [0.028, -0.01],
      ],
      { x: 0.2 },
    )
    tube.hoop('#20253a', 0.545, 0.2, 0.005, 0.04, 0.012, { x: 0.2 })
    tube.skin(
      '#20253a',
      [
        [0.47, -0.24, -0.33, 0.034],
        [0.4, -0.27, -0.42, 0.03],
        [0.32, -0.27, -0.45, 0.024],
      ],
      { steps: 6 },
    )
  })
}

/** A captain's cap with a patent peak, a braid and golden wings. */
export function captain(f: Figure) {
  f.crown = 0.56
  hat(
    f,
    (c) => {
      const h = c.at(0, 0.25, 0.01, { x: 0.12 })
      cotton(h).lathe(
        ['#1d2b57', '#1d2b57', '#f7f5ee', '#f7f5ee', '#fffdf6', '#fffdf6'],
        0,
        0,
        0,
        [
          [0.43, -0.03],
          [0.425, 0.09],
          [0.45, 0.13],
          [0.555, 0.2],
          [0.565, 0.225],
          [0.5, 0.275],
          [0, 0.31],
        ],
        undefined,
        28,
      )
      cotton(h).hoop('#1d2b57', 0, 0.214, 0, 0.563, 0.012)
      // Braid: three cords side by side.
      for (const y of [0.0, 0.022, 0.044])
        steel(h, 0.7).hoop('#ffcc45', 0, y, 0, 0.434, 0.012)
      h.as(MAT.paint, 1, 0, 0).skin(
        '#12172e',
        [
          [0, 0.005, -0.28, 0.37, 0.014],
          [0, -0.02, -0.46, 0.37, 0.014],
          [0, -0.07, -0.58, 0.26, 0.012],
          [0, -0.1, -0.635, 0.1, 0.01],
          [0, -0.105, -0.645, 0, 0],
        ],
        { steps: 10, cup: -0.12, sides: 16 },
      )
      const g = steel(h, 0.85)
      g.ball('#ffcc45', 0, 0.145, -0.485, 0.05, 0.06, 0.022)
      h.as(MAT.paint, 1).ball('#d8262c', 0, 0.147, -0.503, 0.028, 0.034, 0.012)
      h.both((p) => {
        // Feathers of gold, long over short.
        for (const [k, long] of [
          [0, 0.24],
          [1, 0.19],
          [2, 0.13],
        ])
          steel(p, 0.85).skin(
            '#ffcc45',
            [
              [0.035, 0.165 - k * 0.022, -0.487, 0.014, 0.01],
              [0.04 + long * 0.5, 0.18 - k * 0.028, -0.47, 0.016, 0.009],
              [0.04 + long, 0.2 - k * 0.032, -0.425, 0, 0],
            ],
            { steps: 5, across: [0, 1, 0], sides: 6 },
          )
        steel(p, 0.9).ball('#ffcc45', 0.42, 0.02, -0.1, 0.012, 0.022, 0.022)
      })
    },
    0.5,
  )
}

/** A space helmet, its gold visor pushed up. */
export function space(f: Figure) {
  f.crown = 0.5
  hat(f, (c) => {
    const p = c.at(0, 0, 0.04, { x: 1 })
    paint(p, 0).dome(
      (x) => split('#f4f7fb', '#ff5a3c', (0.1 - Math.abs(x)) * 14),
      0,
      0,
      0,
      0.6,
      0.55,
      0.57,
      -0.36,
    )
    canvas(p).dome('#c7cfdc', 0, 0, 0, 0.57, 0.52, 0.54, -0.36)
    const lip = c.at(0, 0, 0.04, { x: 1 }, [0.56, 1, 0.53])
    lip.as(MAT.rubber, 0.6).hoop('#31415f', 0, -0.198, 0, 1, 0.034)
    steel(lip, 0.8).hoop('#dfe5ee', 0, -0.165, 0, 1.024, 0.018)
    c.as(MAT.glass, 1, 0, 0.2).dome(
      (_x, _y, z) => mix('#ffb52e', '#ff7a1c', z),
      0,
      0,
      0.03,
      0.622,
      0.578,
      0.6,
      0.8,
      { x: -0.3 },
    )
    c.at(0, 0, 0.03, { x: -0.3 }, [0.373, 1, 0.36])
      .as(MAT.rubber, 0.6)
      .hoop('#c7cfdc', 0, 0.462, 0, 1, 0.02)
    c.both((q) => {
      paint(q, 0).disc('#31415f', 0.6, -0.02, 0.05, 0.125, 0.06, 'x', 0.02)
      steel(q, 0.8).disc('#dfe5ee', 0.632, -0.02, 0.05, 0.075, 0.02, 'x', 0.008)
      steel(q, 0.5).disc('#59637d', 0.642, -0.02, 0.05, 0.03, 0.02, 'x', 0.006)
      // A little lamp above each ear.
      steel(q, 0.7).rod(
        '#c9d0dc',
        [0.55, 0.24, 0.0],
        [0.57, 0.25, -0.12],
        0.036,
        0.042,
      )
      q.as(MAT.glow, 0.2).ball(
        '#e9fbff',
        0.571,
        0.25,
        -0.12,
        0.034,
        0.034,
        0.014,
      )
    })
    eggSticker(p, 'flag', [0, 0, 0], [0.605, 0.555, 0.575], 0.75, 0.2, 0.16)
  })
}

// ------------------------------------------------------------ round the neck

/** Rings the neck. */
export function collar(
  f: Figure,
  tone: Hue,
  thick = 0.055,
  r = 1,
  drop = 0,
  mat: (c: Clay) => Clay = cotton,
) {
  const [y, z] = f.chest.neck
  mold(f.torso, (c) => {
    const p = mat(c).at(0, y - 0.02 - drop, z + 0.01, { x: 0.12 })
    p.hoop(tone, 0, 0, 0, f.chest.collar * r, thick, undefined, TAU, 1.2)
  })
}

/**
 * Cloth that streams from the body on joints: the first ones follow a turn soon
 * and the last ones late. `draw` gets the length and draws it along +z.
 */
export function ribbon(
  f: Figure,
  at: Triple,
  long: number,
  draw: (c: Clay, long: number) => void,
  o: { hang?: number; fly?: number; side?: number; loose?: number } = {},
) {
  const { hang = 1.25, fly = 0.05, side = 0, loose = 1 } = o
  const n = partDetail() > 2 ? 5 : 5
  const line = Array.from({ length: n }, (_, i): Triple => [
    0,
    0,
    (long * i) / (n - 1),
  ])
  const links = chain(f.torso, at, line, (c) => draw(c, long), 0.5)
  const [sway, lift] = [new Swing(0.06, 0.1), new Swing(0.05, 0.12)]
  f.moves.push((b) => {
    const { t, pace, turn, joy, air } = b
    const wind = Math.min(1, pace * 1.3 + joy * 0.3)
    const late = sway.step(turn, b) - turn
    const up = lift.step(air * 0.7 + (b.bump ?? 0) * 0.5, b)
    links.forEach((g, i) => {
      const u = i / (n - 1)
      const flap = (0.03 + 0.12 * wind) * loose * (0.4 + u)
      g.rotation.x = i
        ? flap * 1.5 * wave(t * 13 - i * 1.3) + (1 - wind) * 0.05
        : hang + (fly - hang) * wind - up * 0.45 + flap * wave(t * 13)
      g.rotation.y =
        (i ? 0 : side) -
        late * 0.42 +
        flap * 0.8 * wave(t * 8 - i * 1.1 + side * 9)
    })
  })
  return links
}

/** A knitted scarf with stripes and a fringe. Its ends stream behind. */
export function scarf(
  f: Figure,
  a: Hue,
  b: Hue,
  mat: (c: Clay) => Clay = wool,
) {
  const [y, z] = f.chest.neck
  const r = f.chest.collar
  collar(f, a, 0.072, 1.02, 0, mat)
  collar(f, a, 0.06, 1.1, 0.07, mat)
  mold(f.torso, (c) =>
    mat(c).ball(a, 0, y - 0.03, z + r * 1.06, 0.085, 0.08, 0.06),
  )
  for (const s of [1, -1]) {
    const k = s > 0 ? 0.72 : 0.56
    ribbon(
      f,
      [s * 0.06, y - 0.02, z + r * 1.05],
      k,
      (c, long) => {
        const p = mat(c)
        p.skin(
          (u) =>
            split(
              a,
              b,
              (0.05 - Math.min(Math.abs(u - 0.66), Math.abs(u - 0.82))) * 24,
            ),
          [
            [0, 0, -0.04, 0.05, 0.03],
            [0, 0, long * 0.15, 0.1, 0.022],
            [0, 0, long * 0.5, 0.118, 0.018],
            [0, 0, long, 0.128, 0.016],
          ],
          { steps: 14, sides: 10, square: 3 },
        )
        if (partDetail() > 2) return
        for (let i = 0; i < 7; i++) {
          const x = (i / 6 - 0.5) * 0.23
          p.skin(
            b,
            [
              [x, 0, long - 0.01, 0.016],
              [x * 1.05, 0.004, long + 0.05, 0.017],
              [x * 1.1, 0, long + 0.1, 0.006],
            ],
            { steps: 4, sides: 5 },
          )
        }
      },
      { fly: s > 0 ? 0.02 : 0.2, side: s * 0.17 },
    )
  }
}

/** A cloth tied at the throat, its corner on the back. */
export function bandana(f: Figure, tone: Hue, dot: Hue) {
  const [y, z] = f.chest.neck
  const r = f.chest.collar
  collar(f, tone, 0.062, 1.05)
  collar(f, tone, 0.05, 1.12, 0.05)
  mold(f.torso, (c) => {
    const p = cotton(c)
    p.ball(tone, 0, y - 0.06, z - r - 0.05, 0.055, 0.05, 0.045, { z: 0.3 })
    p.both((q) =>
      q.skin(
        tone,
        [
          [0.02, y - 0.07, z - r - 0.05, 0.025, 0.016],
          [0.09, y - 0.13, z - r - 0.09, 0.05, 0.012],
          [0.15, y - 0.22, z - r - 0.08, 0.02, 0.008],
          [0.16, y - 0.24, z - r - 0.075, 0, 0],
        ],
        { steps: 7, sides: 8 },
      ),
    )
  })
  const flap = limb(f.torso, 0, y + 0.02, z + r * 0.8, (c) => {
    // Dots in rows, and a line along the hem.
    const spots = (x: number, h: number) => {
      const [u, v] = [x / 0.105, h / 0.075]
      const row = Math.round(v)
      const du = u - Math.round(u - 0.5 * (row & 1)) - 0.5 * (row & 1)
      return 0.24 - Math.hypot(du, v - row)
    }
    cotton(c).skin(
      (_u, _a, x, h) => split(tone, dot, spots(x, h) * 5),
      [
        [0, 0.03, -0.04, r * 1.02, 0.045],
        [0, -0.04, 0.09, r * 1.06, 0.04],
        [0, -0.18, 0.15, r * 0.66, 0.024],
        [0, -0.31, 0.17, r * 0.24, 0.016],
        [0, -0.38, 0.175, 0.01, 0.01],
      ],
      { steps: 16, sides: 26, cup: -0.12 },
    )
  })
  const lag = new Swing(0.07, 0.12)
  f.moves.push((b) => {
    const { t, pace, turn, air } = b
    const wind = Math.min(1, pace * 1.2)
    flap.rotation.x = -0.75 * wind - air * 0.4 + 0.12 * wind * wave(t * 13)
    flap.rotation.z = (turn - lag.step(turn, b)) * 0.6
  })
}

/** Flowers round the neck. */
export function lei(f: Figure, tones: Hue[], r = 1.12) {
  const [y, z] = f.chest.neck
  mold(f.torso, (c) => {
    const n = [22, 18, 13, 11, 8][partDetail()]
    const ring = c.at(0, y - 0.04, z, { x: 0.22 })
    ring.as(MAT.skin, 0.3).hoop('#3f9d4d', 0, 0, 0, f.chest.collar * r, 0.03)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      const q = f.chest.collar * r + 0.028
      const p = ring.at(Math.sin(a) * q, 0.004, Math.cos(a) * q, { y: a })
      const tone = tones[i % tones.length]
      if (partDetail() > 1) {
        p.ball(tone, 0, 0, 0, 0.07, 0.06, 0.06, undefined, 0.8)
        continue
      }
      const petal = p.as(MAT.skin, 0.25, 0, 0.3)
      for (let k = 0; k < 5; k++) {
        const t = (k / 5) * TAU + i
        petal.ball(
          (_x, _y, d) => mix(tone, '#ffffff', 0.25 + d * 0.3),
          Math.sin(t) * 0.042,
          Math.cos(t) * 0.042,
          0.012 + 0.012 * (k % 2),
          0.034,
          0.034,
          0.014,
          { x: -Math.cos(t) * 0.5, y: Math.sin(t) * 0.5 },
          0.6,
        )
      }
      p.as(MAT.fur, 0.2, 0.006).ball('#ffd23c', 0, 0, 0.034, 0.017)
    }
  })
}

// ---------------------------------------------------------------- on the face

/** Big heart shaped sunglasses: a thick round frame and domed glass. */
export function shades(
  f: Figure,
  x: number,
  y: number,
  z: number,
  frame: string,
  glass: string,
  r: number,
) {
  const heart = (a: number, k: number): [number, number] => [
    (k * Math.sin(a) ** 3) / 1.03,
    (k *
      (13 * Math.cos(a) -
        5 * Math.cos(2 * a) -
        2 * Math.cos(3 * a) -
        Math.cos(4 * a) +
        2.5)) /
      16.5,
  ]
  const out = 0.36
  hat(f, (c) => {
    const rim = c.as(MAT.paint, 1)
    for (const s of [1, -1]) {
      const at = (p: Clay) => p.at(x * s, y, z, { y: -s * out, x: 0.05 })
      const n = 40
      at(rim).skin(
        frame,
        Array.from({ length: n + 1 }, (_, i): Rib => {
          const [u, v] = heart((i / n) * TAU, r)
          return [u, v, 0, r * 0.13, r * 0.17]
        }),
        { across: [0, 0, 1], steps: 60, sides: 9 },
      )
      // Glass in rings from the middle out, bowed like a bonbon.
      at(c.as(MAT.glass, 1)).loft(
        (_x, v) => mix(glass, frame, rise(0.2 * r, -1.1 * r, v) * 0.55),
        [0.02, 0.35, 0.65, 0.86, 1].map((k) =>
          Array.from({ length: 33 }, (_, i): Triple => {
            const [u, v] = heart((i / 32) * TAU, r * k)
            return [u, v, -0.2 * r * Math.sqrt(1 - k * k * 0.92)]
          }),
        ),
        true,
      )
      // The arms run back over the ears.
      const side = [
        x * s + Math.cos(out) * r * 0.9 * s,
        y + 0.03,
        z + Math.sin(out) * r * 0.9,
      ] as const
      rim.skin(
        frame,
        [
          [side[0], side[1], side[2], 0.017, 0.03],
          [s * 0.47, y + 0.05, z * 0.5, 0.015, 0.026],
          [s * 0.5, y + 0.05, 0.02, 0.014, 0.022],
          [s * 0.47, y - 0.02, 0.16, 0.012, 0.016],
        ],
        { steps: 9, sides: 8, across: [1, 0, 0] },
      )
      chrome(c).ball('#ffe9a8', side[0], side[1], side[2] - 0.02, 0.014)
    }
    rim.skin(
      frame,
      [
        [-x + r * 0.72, y + r * 0.3, z - 0.05, 0.016],
        [0, y + r * 0.42, z - 0.075, 0.018],
        [x - r * 0.72, y + r * 0.3, z - 0.05, 0.016],
      ],
      { steps: 8, across: [0, 1, 0] },
    )
  })
}

// ---------------------------------------------------------------- on the body

/** A number or a crest on the back of a shirt. */
export function backSticker(
  f: Figure,
  name: string,
  y: number,
  size: number,
  tone?: string,
  up = 0.016,
) {
  const form = f.form
  if (!form) return
  mold(f.torso, (c) =>
    sticker(
      c,
      name,
      (u, v) =>
        land(
          form,
          [u * size * 0.5, y + v * size * 0.5, 0.9],
          [u * size * 0.5, y + v * size * 0.5, -0.2],
          up,
        ),
      { gloss: 0.1, tone },
    ),
  )
}

/** Puts something on the back, level with the shoulder blades. */
export function onBack(f: Figure, draw: (c: Clay) => void, y = 0.2) {
  const g = limb(f.torso, 0, y, f.chest.d * 0.98, draw)
  g.rotation.x = -0.14
  return g
}

/** A quilted vest: open in front, squared at the back. */
export function vest(f: Figure, tone: Hue, trim: Hue, long = 0.5) {
  const { w, d } = f.chest
  mold(f.torso, (c) => {
    const at: Rib[] = [
      [0, 0.44 - long, 0.02, w * 1.13, d * 1.13],
      [0, 0.2, 0.02, w * 1.12, d * 1.12],
      [0, 0.36, -0.01, w * 0.98, d * 0.98],
      [0, 0.45, -0.03, w * 0.74, d * 0.72],
    ]
    // Rolls of down between rows of stitches.
    const rolls = 5
    const ribs = Array.from({ length: rolls * 6 + 1 }, (_, i): Rib => {
      const u = i / (rolls * 6)
      const k = Math.min(2, Math.floor(u * 3))
      const s = rise(0, 1, u * 3 - k)
      const r = at[k].map((v, j) => v! + ((at[k + 1][j] as number) - v!) * s)
      const puff = 0.022 * Math.abs(wave((i / 6) * Math.PI)) ** 0.6
      return [r[0], r[1], r[2], r[3] + puff, r[4] + puff]
    })
    canvas(c).skin(tone, ribs, {
      steps: rolls * 6,
      sides: 22,
      open: true,
      square: 2.2,
    })
    const hem = cotton(c).at(0, 0.45 - long, 0.02, {}, [1, 1, d / w])
    hem.hoop(trim, 0, 0, 0, w * 1.12, 0.026)
    cotton(c)
      .at(0, 0.44, -0.03, {}, [1, 1, d / w])
      .hoop(trim, 0, 0, 0, w * 0.75, 0.03)
    c.both((p) => {
      // A pocket with a flap and a press stud.
      const q = canvas(p).at(w * 0.52, 0.17, -d * 1.08, { y: -0.45 })
      q.soft(trim, 0, 0, 0, 0.13, 0.1, 0.04, 0.02)
      q.soft(trim, 0, 0.05, -0.01, 0.145, 0.045, 0.045, 0.015)
      steel(q, 0.9).ball('#e8edf5', 0, 0.04, -0.036, 0.011, 0.011, 0.007)
    })
  })
}

/** Crossed straps with brass clips, as on overalls. */
export function braces(f: Figure, tone: Hue, clip: Hue) {
  const { w, d } = f.chest
  mold(f.torso, (c) =>
    c.both((p) => {
      lay(
        denim(p),
        f,
        tone,
        [
          [-w * 0.42, 0.17, d],
          [0, 0.3, d],
          [w * 0.38, 0.42, d * 0.7],
          [w * 0.56, 0.46, 0.02],
          [w * 0.5, 0.4, -d * 0.7],
          [w * 0.42, 0.27, -d],
        ],
        0.042,
        0.014,
        22,
      )
      for (const z of [-1, 1]) {
        const at = land(
          f.form!,
          [w * 0.42 * -z, 0.24 - (z > 0 ? 0.07 : 0), z * d * 1.7],
          [w * 0.42 * -z, 0.24, 0],
          0.02,
        )
        const q = steel(p, 0.85).at(...at)
        q.hoop(clip, 0, 0, 0, 0.04, 0.009, { x: Math.PI / 2 })
        q.ball(clip, 0, -0.045, 0, 0.018, 0.018, 0.012)
      }
    }),
  )
}

/** Short wide coat sleeves and a square hem, with a crest on the back. */
export function happi(f: Figure, tone: Hue, hem: Hue, crest: Hue) {
  const { w, d } = f.chest
  mold(f.torso, (c) => {
    const p = cotton(c)
    p.skin(
      (u, a) =>
        split(
          tone,
          hem,
          Math.max(0.17 - u, 0.012 - Math.abs(u - 0.23)) * 22 + 0 * a,
        ),
      [
        [0, -0.14, 0.03, w * 1.32, d * 1.34],
        [0, -0.04, 0.03, w * 1.25, d * 1.27],
        [0, 0.16, 0.02, w * 1.13, d * 1.15],
        [0, 0.34, -0.01, w * 1.0, d * 1.02],
        [0, 0.45, -0.03, w * 0.74, d * 0.76],
      ],
      { steps: 18, sides: 26, open: true, square: 2.4 },
    )
    p.at(0, -0.14, 0.03, {}, [1, 1, (d * 1.34) / (w * 1.32)]).hoop(
      hem,
      0,
      0,
      0,
      w * 1.3,
      0.016,
    )
    c.both((q) => {
      // The dark lapel runs round the neck and down the front.
      cotton(q).skin(
        '#20243c',
        [
          [0.0, 0.47, d * 0.72, 0.05, 0.022],
          [w * 0.5, 0.48, d * 0.2, 0.05, 0.022],
          [w * 0.5, 0.42, -d * 0.62, 0.05, 0.022],
          [w * 0.3, 0.2, -d * 1.18, 0.05, 0.022],
          [w * 0.25, -0.1, -d * 1.38, 0.05, 0.022],
        ],
        { steps: 16, sides: 8, square: 3 },
      )
    })
    // The crest: a paw in a ring.
    const b = c.at(0, 0.18, d * 1.17, { x: -0.22 }, 1.1)
    cotton(b).disc('#ffffff', 0, 0, 0.004, 0.17, 0.02, 'z', 0.008)
    cotton(b).hoop(crest, 0, 0, 0.014, 0.148, 0.009, { x: Math.PI / 2 })
    const q = cotton(b)
    q.ball(crest, 0, -0.035, 0.014, 0.068, 0.054, 0.012)
    for (const [x, y] of [
      [-0.08, 0.03],
      [-0.03, 0.074],
      [0.03, 0.074],
      [0.08, 0.03],
    ])
      q.ball(crest, x, y, 0.014, 0.024, 0.03, 0.01)
  })
}

/** Life support for a trip to space. */
export function lifePack(f: Figure) {
  onBack(f, (c) => {
    const p = paint(c, 0)
    p.soft('#e9eef5', 0, 0.02, 0.1, 0.46, 0.44, 0.2, 0.06)
    p.soft('#cfd7e3', 0, 0.02, 0.19, 0.34, 0.32, 0.05, 0.03)
    c.as(MAT.rubber, 0.4).soft('#31415f', 0, 0.11, 0.215, 0.3, 0.1, 0.02, 0.012)
    for (const [x, tone] of [
      [-0.09, '#ff4b3a'],
      [0, '#5dff8f'],
      [0.09, '#ffd23c'],
    ] as const)
      c.as(MAT.glow, 0.15).ball(tone, x, 0.11, 0.23, 0.026, 0.026, 0.014)
    c.both((q) => {
      // Two tanks, and hoses that run round to the chest.
      steel(q, 0.75).skin(
        ['#ff5a3c', '#ff5a3c'],
        [
          [0.27, -0.2, 0.12, 0.02],
          [0.27, -0.17, 0.12, 0.068],
          [0.27, 0.16, 0.12, 0.068],
          [0.27, 0.2, 0.12, 0.02],
        ],
        { steps: 14 },
      )
      steel(q, 0.9).disc('#dfe5ee', 0.27, 0.215, 0.12, 0.03, 0.05, 'y', 0.008)
      const hose: Triple[] = [
        [0.27, 0.23, 0.12],
        [0.3, 0.3, 0.02],
        [0.32, 0.26, -0.2],
        [0.24, 0.12, -0.42],
      ]
      c.as(MAT.rubber, 0.3)
      q.as(MAT.rubber, 0.4).skin(
        '#59637d',
        Array.from({ length: 25 }, (_, i): Rib => {
          const u = (i / 24) * 3
          const k = Math.min(2, Math.floor(u))
          const s = u - k
          const at = hose[k].map((v, j) => v + (hose[k + 1][j] - v) * s)
          return [at[0], at[1], at[2], i % 2 ? 0.026 : 0.02]
        }),
        { steps: 24, sides: 7, straight: true },
      )
      steel(q, 0.6).disc('#8d95a6', 0.12, -0.1, 0.22, 0.055, 0.04, 'z', 0.01)
      q.as(MAT.rubber, 0).disc('#10131c', 0.12, -0.1, 0.235, 0.035, 0.02, 'z')
    })
  })
}

/** A picker's basket of oranges, worn on the back. */
export function basket(f: Figure) {
  onBack(
    f,
    (c) => {
      const p = c.as(MAT.straw, 0.35).at(0, -0.12, 0.17)
      p.lathe(
        '#c08a4a',
        0,
        0,
        0,
        [
          [0, -0.08],
          [0.13, -0.08],
          [0.17, 0.02],
          [0.19, 0.12],
          [0.205, 0.2],
          [0.21, 0.24],
          [0.19, 0.24],
          [0.18, 0.18],
        ],
        undefined,
        20,
      )
      if (partDetail() < 3) {
        for (const [y, r] of [
          [-0.03, 0.15],
          [0.08, 0.184],
          [0.24, 0.206],
        ])
          p.hoop('#8f5f2c', 0, y, 0, r, 0.016)
        const n = [16, 12, 8][partDetail()]
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU
          p.rod(
            '#a8733a',
            [Math.sin(a) * 0.135, -0.08, Math.cos(a) * 0.135],
            [Math.sin(a) * 0.212, 0.235, Math.cos(a) * 0.212],
            0.011,
            0.011,
            5,
          )
        }
      }
      const peel = c.as(MAT.skin, 0.45, 0, 1)
      for (const [x, y, z] of [
        [0, 0.18, 0.17],
        [0.11, 0.14, 0.23],
        [-0.12, 0.14, 0.2],
        [0.04, 0.14, 0.3],
        [0.06, 0.14, 0.07],
        [-0.07, 0.15, 0.29],
      ]) {
        peel.ball('#ff9526', x, y, z, 0.092)
        c.as(MAT.skin, 0.2).ball(
          '#4b7a2c',
          x + 0.01,
          y + 0.09,
          z,
          0.012,
          0.006,
          0.012,
        )
      }
      leaf(c, 0, 0.26, 0.17, 0.6, 0.1)
      leaf(c, 0.1, 0.22, 0.25, 1.6, 0.09)
    },
    0.24,
  )
}
