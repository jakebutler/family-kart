import * as T from 'three'
import {
  chain,
  type Clay,
  type Field,
  type Hue,
  limb,
  type Paint,
  type Rib,
  ribAt,
  rise,
  type SkinPaint,
  split,
  type Triple,
} from './clay'
import { type Cue, CUES } from './cues'
import type { Beat, Figure } from './figure'
import { MAT } from './mats'
import { Swing } from './swing'

export { Swing }

/** Bodies: soft shapes that run together, eyes, jaws, arms and tufts of fur. */

const wave = Math.sin

// ---------------------------------------------------------------- soft shapes

const turned = (turn: { x?: number; y?: number; z?: number }) => {
  const m = new T.Matrix4()
    .makeRotationFromEuler(new T.Euler(turn.x ?? 0, turn.y ?? 0, turn.z ?? 0))
    .transpose().elements
  return m
}

/** An egg to be joined with others. */
export function egg(
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  turn?: { x?: number; y?: number; z?: number },
): Field {
  const m = turn && turned(turn)
  return (px, py, pz) => {
    let a = px - x
    let b = py - y
    let c = pz - z
    if (m)
      [a, b, c] = [
        m[0] * a + m[4] * b + m[8] * c,
        m[1] * a + m[5] * b + m[9] * c,
        m[2] * a + m[6] * b + m[10] * c,
      ]
    const [u, v, t] = [a / w, b / h, c / d]
    const k0 = Math.sqrt(u * u + v * v + t * t)
    if (k0 < 1e-4) return -Math.min(w, h, d)
    const [p, q, r] = [u / w, v / h, t / d]
    return (k0 * (k0 - 1)) / Math.sqrt(p * p + q * q + r * r)
  }
}

/** A sausage from one place to another. */
export function pill(a: Triple, b: Triple, r0: number, r1 = r0): Field {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const len = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1
  return (x, y, z) => {
    const [p, q, r] = [x - a[0], y - a[1], z - a[2]]
    const u = Math.max(0, Math.min(1, (p * d[0] + q * d[1] + r * d[2]) / len))
    return (
      Math.hypot(p - d[0] * u, q - d[1] * u, r - d[2] * u) -
      (r0 + (r1 - r0) * u)
    )
  }
}

/** The same on both sides. */
export const twin =
  (f: Field): Field =>
  (x, y, z) =>
    f(Math.abs(x), y, z)

/** Joins shapes, with a smooth valley `k` wide between them. */
export const blend =
  (k: number, ...parts: Field[]): Field =>
  (x, y, z) => {
    let a = parts[0](x, y, z)
    for (let i = 1; i < parts.length; i++) {
      const b = parts[i](x, y, z)
      const h = Math.max(k - Math.abs(a - b), 0) / k
      a = Math.min(a, b) - (h * h * k) / 4
    }
    return a
  }

/** Presses one shape out of another. */
export const dig =
  (k: number, body: Field, hole: Field): Field =>
  (x, y, z) => {
    const a = body(x, y, z)
    const b = -hole(x, y, z)
    const h = Math.max(k - Math.abs(a - b), 0) / k
    return Math.max(a, b) + (h * h * k) / 4
  }

/**
 * The angle from -z at which a ring of half this width and height lies on a
 * shape, seen from nought. For the rim of a mouth.
 */
export function rimOn(f: Field, w: number, h: number, back = false) {
  const known = new Map<number, number>()
  return (u: number) => {
    let v = known.get(u)
    if (v !== undefined) return v
    const [a, b] = [Math.cos(u), Math.sin(u)]
    let lo = 0.05
    let hi = 1.5
    for (let i = 0; i < 16; i++) {
      v = (lo + hi) / 2
      const [s, c] = [Math.sin(v), Math.cos(v) * (back ? 1 : -1)]
      let t = 1.4
      for (let k = 0; k < 24; k++) t -= f(-a * s * t, b * s * t, c * t) * 0.92
      if (Math.hypot((a * s * t) / w, (b * s * t) / h) < 1) lo = v
      else hi = v
    }
    v = back ? Math.PI - (lo + hi) / 2 : (lo + hi) / 2
    known.set(u, v)
    return v
  }
}

/** How far a point lies from a line through these places, in the flat. */
export function strokeAt(x: number, y: number, line: readonly number[]) {
  let best = Infinity
  for (let i = 0; i + 3 < line.length; i += 2) {
    const [ax, ay, bx, by] = [line[i], line[i + 1], line[i + 2], line[i + 3]]
    const [dx, dy] = [bx - ax, by - ay]
    const u = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)),
    )
    best = Math.min(best, Math.hypot(x - ax - dx * u, y - ay - dy * u))
  }
  return best
}

// ----------------------------------------------------------------------- eyes

export type EyeSpec = {
  /** The middle of the right eye, in the head. */
  at: Triple
  r: number
  /** Stretches it: wide, tall, deep. */
  size?: Triple
  iris: Hue
  white?: Hue
  big?: number
  slit?: number
  /** Turned outward, and tipped up at the outer corner. */
  out?: number
  tilt?: number
  lid: Hue
  /** The dark line along the lid. */
  rim?: Hue
  /** What the lids are made of. */
  skin?: (c: Clay) => Clay
  /** How far the lids hang at rest: 0 wide open, 1 shut. */
  rest?: number
  lash?: boolean
}

/** Two eyes with lids. They look about, blink, laugh and droop. */
export function orbs(f: Figure, e: EyeSpec) {
  const { r, out = 0.3, tilt = 0, rest = 0.12, size = [1, 1.12, 0.8] } = e
  const rim = e.rim ?? '#1c1418'
  const skin = e.skin ?? ((c: Clay) => c.as(MAT.fur, 0.3))
  const t0 = e.at[0] * 97 + e.at[1] * 41
  const pair = [1, -1].map((s) => {
    const socket = limb(f.head, e.at[0] * s, e.at[1], e.at[2])
    socket.rotation.set(0, -s * out, s * tilt)
    socket.scale.set(...size)
    const ball = limb(socket, 0, 0, 0, (c) =>
      c.eye(e.iris, e.white ?? '#ffffff', r, e.big ?? 0.62, e.slit),
    )
    const lid = (up: number) =>
      limb(socket, 0, 0, 0, (c) => {
        const p = skin(c).at(0, 0, 0, up > 0 ? {} : { z: Math.PI })
        const k = r * 1.075
        p.dome(
          (_x, y) => split(e.lid, rim, (0.13 - y) * 5),
          0,
          0,
          0,
          k,
          k,
          k,
          0,
          undefined,
          true,
        )
        // The lid has an edge, not a cut.
        p.hoop(rim, 0, 0, 0, k * 0.992, r * 0.03)
        if (e.lash && up > 0)
          for (const a of [0.55, 0.85, 1.15])
            c.as(MAT.skin, 0.2).skin(
              rim,
              [
                [s * Math.sin(a) * k, 0.004, -Math.cos(a) * k, r * 0.06],
                [
                  s * Math.sin(a) * k * 1.2,
                  0.012,
                  -Math.cos(a) * k * 1.16,
                  r * 0.045,
                ],
                [
                  s * Math.sin(a) * k * 1.42,
                  r * 0.3,
                  -Math.cos(a) * k * 1.24,
                  r * 0.008,
                ],
              ],
              { steps: 5, sides: 5 },
            )
      })
    return { s, socket, ball, up: lid(1), low: lid(-1) }
  })
  f.eyes = pair
  f.moves.push((b) => {
    const { t, joy, woe, turn, look, air } = b
    const { cue } = b
    const shut =
      (b.squint ?? 0) * 0.4 +
      (cue ? cue.yawn * 0.95 + cue.nose * 0.75 + cue.cover * 0.8 : 0) -
      (cue ? cue.awe * 0.2 : 0)
    const beat = (t + t0) % 3.9
    const twice = (t + t0) % 11.7 < 3.9 ? 0.22 : 9
    const wink = (u: number) => Math.max(0, 1 - Math.abs(u - 0.07) / 0.07)
    const blink = Math.max(wink(beat), wink(beat - twice))
    // Eyes jump from thing to thing, then follow the road through a turn.
    const hop = Math.floor(t * 0.8 + t0)
    const jump = ((Math.sin(hop * 12.9) * 43758.5) % 1) * (1 - woe)
    const calm = 1 - Math.min(1, b.pace * 2)
    const side = look * 0.3 + turn * 0.34 + jump * (0.1 + 0.3 * calm)
    const dizzy = b.dizzy ?? 0
    for (const o of pair) {
      o.ball.rotation.y =
        -side * (1 - dizzy) + dizzy * 0.55 * Math.cos(t * 13 + o.s)
      o.ball.rotation.x =
        air * 0.18 -
        woe * 0.12 * (1 - dizzy) +
        dizzy * 0.55 * Math.sin(t * 13 + o.s)
      const wide = Math.max(0, 1 - rest - shut - woe * 0.3 + air * 0.12)
      const open = wide * (1 - blink) * (1 - joy * 0.62)
      // 0.95 clears the iris, and just under the middle is shut.
      o.up.rotation.x = -0.3 + 1.32 * Math.min(1.05, open + joy * 0.24)
      o.low.rotation.x =
        -0.34 -
        0.68 * Math.min(1, open * 2.4) * (1 - joy * 0.95) * (1 - shut * 0.6)
      o.up.rotation.z = -o.s * (woe * 0.3 * (1 - dizzy))
    }
  })
  return pair
}

/** Brows that rise in joy and knit in sorrow. */
export function brows(
  f: Figure,
  at: Triple,
  long: number,
  thick: number,
  tone: Hue,
  opts: { tilt?: number; mat?: (c: Clay) => Clay; out?: number } = {},
) {
  const { tilt = 0, out = 0.3 } = opts
  const mat = opts.mat ?? ((c: Clay) => c.as(MAT.fur, 0.2, 0.012))
  for (const s of [1, -1]) {
    const g = limb(f.head, at[0] * s, at[1], at[2], (c) =>
      mat(c).skin(
        tone,
        [
          [-long, -thick * 0.6, long * 0.16, thick * 0.5, thick * 0.5],
          [-long * 0.4, thick * 0.4, 0, thick, thick * 0.75],
          [long * 0.4, thick * 0.4, 0, thick * 0.9, thick * 0.7],
          [long, -thick, long * 0.2, thick * 0.2, thick * 0.2],
        ].map((r) => [r[0] * s, r[1], r[2], r[3], r[4]] as Rib),
        { across: [0, 1, 0], steps: 8 },
      ),
    )
    g.rotation.y = -s * out
    f.moves.push(({ t, joy, woe, turn, air, cue }) => {
      const cross = cue ? cue.fist : 0
      const wide = cue ? cue.awe + cue.whee * 0.7 + cue.yawn * 0.5 : 0
      const up =
        joy * 0.05 + air * 0.035 - woe * 0.02 + wide * 0.045 - cross * 0.03
      g.position.y = at[1] + up + 0.006 * wave(t * 1.7 + s)
      g.rotation.z =
        s * (tilt + woe * -0.5 + turn * s * 0.08 + joy * 0.08 + cross * 0.5)
    })
  }
}

/** A lower jaw that opens. `gape` is how far, in radians, when it cheers. */
export function jaw(
  f: Figure,
  at: Triple,
  draw: (c: Clay) => void,
  gape = 0.5,
) {
  const g = limb(f.head, ...at, draw)
  g.userData.jaw = true
  f.moves.push((b) => {
    const { t, joy, woe, boost, air } = b
    const laugh = joy * (0.7 + 0.3 * Math.abs(wave(t * 9)))
    const gasp = Math.max(woe * 0.75, air * 0.35, boost * 0.3)
    const { cue } = b
    const own = cue ? Math.max(cue.yawn, cue.whee, cue.awe * 0.6) : 0
    const tight = cue ? 1 - Math.max(cue.nose, cue.sulk) : 1
    // A fist comes with words.
    const words = (cue?.fist ?? 0) * (0.4 + 0.4 * wave(t * 13) * wave(t * 4.1))
    g.rotation.x =
      -gape * Math.max(own, words, tight * Math.max(laugh, gasp, b.gape ?? 0))
  })
  return g
}

// ----------------------------------------------------------------------- arms

export type ArmSpec = {
  /** The right shoulder, in the torso. */
  shoulder: Triple
  /** Lengths of the upper and the lower arm. */
  long: [number, number]
  /** Half the thickness at the shoulder, the elbow and the wrist. */
  thick: [number, number, number]
  /** Paint along the arm: 0 is the shoulder and 1 the wrist. */
  paint: SkinPaint
  /** What the arm is made of. */
  skin: (c: Clay) => Clay
  /** The hand reaches along -z, and its back faces up. */
  hand: (c: Clay, s: number) => void
  /** Drawn along the lower arm, in its own space: +y runs to the wrist. */
  cuff?: (c: Clay, s: number) => void
  /** Which way the elbow points. */
  pole?: Triple
  /** Where hands go to cheer, and when hurt. */
  cheer?: Triple
  hurt?: Triple
  /** Where on the wheel they hold it, in radians from the top. */
  hold?: number
  /** 1 is the right arm and -1 the left. */
  sides?: number[]
  /** Cloth over the arm, up to this share of the way to the wrist. */
  sleeve?: {
    to: number
    paint: SkinPaint
    skin: (c: Clay) => Clay
    /** How much wider than the arm it is. */
    wide?: number
  }
}

const q1 = new T.Quaternion()
const q2 = new T.Quaternion()
const v1 = new T.Vector3()
const v2 = new T.Vector3()
const v3 = new T.Vector3()
const to = new T.Vector3()
const m1 = new T.Matrix4()

/** Finds the elbow for a hand that should be at `hand`. All in the torso. */
function elbowFor(
  from: T.Vector3,
  hand: T.Vector3,
  [a, b]: [number, number],
  pole: T.Vector3,
  out: T.Vector3,
) {
  v1.subVectors(hand, from)
  const far = Math.max(1e-4, v1.length())
  // Never quite straight, and never folded flat.
  const len = Math.min((a + b) * 0.995, Math.max(Math.abs(a - b) * 1.05, far))
  v1.multiplyScalar(1 / far)
  const along = (a * a - b * b + len * len) / (2 * len)
  const up = Math.sqrt(Math.max(0, a * a - along * along))
  v2.copy(pole).addScaledVector(v1, -pole.dot(v1)).normalize()
  out.copy(from).addScaledVector(v1, along).addScaledVector(v2, up)
  hand.copy(from).addScaledVector(v1, len)
  return out
}

/** Two arms whose hands hold the wheel and turn it, or wave. */
type HandCue = Exclude<Cue, 'lean' | 'sulk' | 'awe'>
const HAND_CUES = CUES.slice(0, CUES.indexOf('lean')) as HandCue[]
const BOTH = new Set<Cue>(['cover', 'thump', 'float', 'whee', 'clap'])

export function arms(f: Figure, a: ArmSpec) {
  const wheel = f.wheel
  const hold = a.hold ?? 0.95
  const reach = wheel ? (wheel.userData.r as number) : 0.22
  const list = (a.sides ?? [1, -1]).map((s) => {
    const pole = new T.Vector3(...(a.pole ?? [0.75, -0.6, 0.35]))
    pole.x *= s
    const from = new T.Vector3(a.shoulder[0] * s, a.shoulder[1], a.shoulder[2])
    const grip = (turn: number, out: T.Vector3) => {
      if (!wheel) return out.set(s * 0.2, 0.3, -0.55)
      const u = s * hold + turn
      return out.set(Math.sin(u) * reach, 0.02, -Math.cos(u) * reach)
    }
    const local = (out: T.Vector3) => {
      if (!wheel) return out
      wheel.updateWorldMatrix(true, false)
      f.torso.updateWorldMatrix(true, false)
      m1.copy(f.torso.matrixWorld).invert()
      return out.applyMatrix4(wheel.matrixWorld).applyMatrix4(m1)
    }
    // It is modelled holding the wheel straight.
    const wrist = local(grip(0, new T.Vector3()))
    const elbow = elbowFor(from, wrist, a.long, pole, new T.Vector3())
    const [u, w] = [elbow.clone().sub(from), wrist.clone().sub(from)]
    const [upper, lower] = chain(
      f.torso,
      from.toArray() as Triple,
      [[0, 0, 0], u.toArray() as Triple, w.toArray() as Triple],
      (c) => {
        const mid = u.clone().multiplyScalar(0.5)
        const late = u.clone().lerp(w, 0.5)
        const [r0, r1, r2] = a.thick
        const inward = u
          .clone()
          .normalize()
          .multiplyScalar(-r0 * 0.7)
        const ribs: Rib[] = [
          [inward.x, inward.y, inward.z, r0 * 0.55],
          [0, 0, 0, r0],
          [mid.x, mid.y, mid.z, (r0 + r1) * 0.51],
          [u.x, u.y, u.z, r1 * 1.02],
          [late.x, late.y, late.z, (r1 + r2) * 0.51],
          [w.x, w.y, w.z, r2],
        ]
        const over = a.sleeve
        if (!over || over.to < 0.95)
          a.skin(c).skin(a.paint, ribs, { steps: 11, across: [0, 0, 1] })
        if (!over) return
        const wide = over.wide ?? 1.14
        const n = 30
        over.skin(c).skin(
          over.paint,
          Array.from({ length: n + 1 }, (_, i): Rib => {
            const k = (i / n) * over.to
            const [x, y, z, r] = ribAt(ribs, 0.02 + k * 0.98)
            // Cloth bunches up at the elbow and above the cuff.
            const elbow = Math.exp(-(((k - 0.6) / 0.13) ** 2))
            const wrist = over.to > 0.9 ? rise(0.78, 0.92, k) : 0
            const bunch = 0.075 * (elbow + wrist) * wave(i * 1.9)
            return [x, y, z, r * wide * (1 + bunch)]
          }),
          { steps: 22, across: [0, 0, 1] },
        )
        if (over.to < 0.95) {
          const [x, y, z, r] = ribAt(ribs, over.to)
          const [p, q, o] = ribAt(ribs, over.to - 0.05)
          over
            .skin(c)
            .toward([x, y, z], [2 * x - p, 2 * y - q, 2 * z - o])
            .hoop(
              typeof over.paint === 'string' ? over.paint : '#ffffff',
              0,
              0,
              0,
              r * wide,
              0.012,
            )
        }
      },
      0.45,
    )
    const fore = w.clone().sub(u)
    if (a.cuff) {
      const g = limb(lower, 0, 0, 0, (c) =>
        a.cuff!(c.toward([0, 0, 0], fore.toArray() as Triple), s),
      )
      g.name = 'cuff'
    }
    const hand = limb(lower, fore.x, fore.y, fore.z, (c) =>
      a.hand(s > 0 ? c : c.at(0, 0, 0, {}, [-1, 1, 1]), s),
    )
    return {
      s,
      from,
      pole,
      grip,
      local,
      upper,
      lower,
      hand,
      rest: [u.normalize(), fore.normalize()] as const,
      elbow: new T.Vector3(),
    }
  })
  f.arms = [list[0].hand, list.at(-1)!.hand]
  const cheer = a.cheer ?? [a.shoulder[0] + 0.32, a.shoulder[1] + 0.72, -0.12]
  const hurt = a.hurt ?? [0.36, a.shoulder[1] + 0.5, -0.34]
  const turn3 = new T.Quaternion()
  const tilt = new T.Euler()
  const { skull } = f
  /** A place on the head, in halves of its width, height and depth. */
  const face = (x: number, y: number, z: number) =>
    v3
      .set(x * skull.w, skull.y + y * skull.h, skull.z + z * skull.d)
      .applyMatrix4(f.head.matrix)
  const high = a.shoulder[1]
  /** Where a hand goes for each cue, by the side it is on. */
  const spot: Record<HandCue, (s: number, t: number) => void> = {
    fist: (s, t) => {
      const k = wave(t * 21)
      v3.set(s * 0.8, high + 0.6 + 0.12 * k, -0.3 + 0.1 * k)
    },
    wave: (s, t) =>
      v3.set(s * (0.82 + 0.2 * wave(t * 8.5)), high + 0.74, -0.14),
    pump: (s, t) =>
      v3.set(s * 0.74, high + 0.3 + 0.6 * Math.abs(wave(t * 6.5)), -0.2),
    beckon: (s, t) => v3.set(s * 0.76, high + 0.68, -0.24 - 0.09 * wave(t * 7)),
    // These touch the head, wherever it is.
    salute: (s) => face(s * 0.74, 0.36, -0.94),
    hat: (s) => face(s * 0.42, 1.1, 0.05),
    nose: (s) => face(s * 0.12, -0.24, -1.42),
    yawn: (s, t) => face(s * 0.2, -0.5 + 0.05 * wave(t * 5), -1.38),
    cover: (s) => face(s * 0.5, 1.02, 0.12),
    thump: () => {},
    float: (s, t) =>
      v3.set(
        s * (0.86 + 0.08 * wave(t * 1.3 + s)),
        high + 0.3 + 0.1 * wave(t * 1.7 + s * 2),
        -0.42,
      ),
    whee: (s, t) =>
      v3.set(
        s * (0.8 + 0.1 * wave(t * 5 + s)),
        high + 0.92 + 0.06 * wave(t * 12 + s),
        -0.14,
      ),
    clap: (s, t) =>
      v3.set(
        s * (0.07 + 0.24 * Math.abs(wave(t * 10))),
        high + 0.16 + 0.04 * wave(t * 3.1),
        -0.52,
      ),
  }
  f.late.push((b) => {
    const { t, joy, woe, pace, boost, cue, hand = 1 } = b
    f.head.updateMatrix()
    const swing = -(wheel?.rotation.y ?? 0)
    for (const o of list) {
      o.local(o.grip(swing, to))
      const up = rise(0, 0.8, joy) * (1 - woe)
      const cry = rise(0.1, 0.9, woe)
      if (up > 0)
        to.lerp(
          v3.set(
            o.s * (cheer[0] + 0.07 * wave(t * 9 + o.s)),
            cheer[1] + 0.1 * wave(t * 9 + o.s * 1.4),
            cheer[2] + 0.05 * wave(t * 6),
          ),
          up,
        )
      if (cry > 0)
        to.lerp(
          v3.set(o.s * hurt[0], hurt[1] + 0.03 * wave(t * 21 + o.s), hurt[2]),
          cry,
        )
      let act = 0
      if (cue) {
        for (const c of HAND_CUES) {
          const w = cue[c] * (BOTH.has(c) || o.s === hand ? 1 : 0)
          if (w < 0.01) continue
          act = Math.max(act, w)
          if (c === 'thump')
            to.y += 0.2 * w * Math.max(0, wave(t * 11 + (o.s * Math.PI) / 2))
          else {
            spot[c](o.s, t)
            to.lerp(v3, w)
          }
        }
        act *= 1 - cue.thump
      }
      // Arms that are too short for their heads grow when they are lifted.
      const grown = 1 + 0.42 * Math.max(act, up * 0.8)
      o.upper.scale.setScalar(grown)
      elbowFor(
        o.from,
        to,
        [a.long[0] * grown, a.long[1] * grown],
        o.pole,
        o.elbow,
      )
      v1.subVectors(o.elbow, o.from).normalize()
      q1.setFromUnitVectors(o.rest[0], v1)
      o.upper.quaternion.copy(q1)
      v1.subVectors(to, o.elbow).normalize()
      q2.setFromUnitVectors(o.rest[1], v1)
      o.lower.quaternion.copy(q1.invert()).multiply(q2)
      // The hand turns with the rim, and shows its palm when it waves.
      tilt.set(
        0.3 +
          Math.max(up, act) * 1.35 +
          (cue && o.s === hand ? cue.beckon * 0.7 * wave(t * 7) : 0) +
          cry * 1.1 +
          pace * 0.02 * wave(t * 31) -
          boost * 0.1,
        o.s * (0.12 - cry * 0.5),
        -swing * 0.8 * (1 - Math.max(up, act)) * (1 - cry) +
          o.s *
            (up * (0.35 * wave(t * 9) - 0.15) +
              cry * 0.5 +
              (cue && o.s === hand
                ? cue.wave * 0.45 * wave(t * 8.5 + 0.6)
                : 0)),
        'YXZ',
      )
      turn3.setFromEuler(tilt)
      o.hand.quaternion.copy(q2.invert()).multiply(turn3)
    }
  })
  return list
}

/** A paw with toes, in mittens of fur. It wraps itself round the rim. */
export function paw(
  c: Clay,
  tone: Paint,
  r: number,
  opts: { pad?: Hue; claw?: Hue; fur?: number; toes?: number } = {},
) {
  const { pad = '#f29aa4', fur = 0.016, toes = 4 } = opts
  const p = c.as(MAT.fur, 0.3, fur)
  const knobs = Array.from({ length: toes }, (_, i) => {
    const u = toes > 1 ? (i / (toes - 1)) * 2 - 1 : 0
    return egg(
      u * r * 0.62,
      -r * 0.1 - Math.abs(u) * r * 0.08,
      -r * (0.98 - Math.abs(u) * 0.22),
      r * 0.36,
      r * 0.42,
      r * 0.42,
    )
  })
  p.sculpt(
    tone,
    blend(
      r * 0.3,
      egg(0, 0, 0, r, r * 0.8, r * 1.02),
      blend(r * 0.12, ...knobs),
      egg(-r * 0.92, -r * 0.18, -r * 0.2, r * 0.34, r * 0.34, r * 0.46),
    ),
    [0, 0, -r * 0.1],
    r * 2,
    { fine: 1.35, front: 1.1 },
  )
  // Pads below, for when it waves.
  const q = c.as(MAT.skin, 0.4)
  q.ball(pad, 0, -r * 0.66, r * 0.05, r * 0.46, r * 0.2, r * 0.36)
  for (let i = 0; i < toes; i++) {
    const u = toes > 1 ? (i / (toes - 1)) * 2 - 1 : 0
    q.ball(
      pad,
      u * r * 0.62,
      -r * 0.42,
      -r * (0.98 - Math.abs(u) * 0.22),
      r * 0.17,
      r * 0.14,
      r * 0.2,
    )
    if (opts.claw)
      c.as(MAT.skin, 0.8).rod(
        opts.claw,
        [
          u * r * 0.66,
          -r * 0.12 - Math.abs(u) * r * 0.08,
          -r * (1.3 - Math.abs(u) * 0.22),
        ],
        [
          u * r * 0.7,
          -r * 0.36 - Math.abs(u) * r * 0.08,
          -r * (1.62 - Math.abs(u) * 0.22),
        ],
        r * 0.1,
        r * 0.015,
      )
  }
}

// ---------------------------------------------------------------------- tails

/** Moves the joints of a tail: it wags, swings wide, bounces and droops. */
export function whip(
  f: Figure,
  links: readonly T.Object3D[],
  o: {
    /** Wags by itself: how far, and how fast. */
    wag?: number
    speed?: number
    /** How much faster in joy. */
    glad?: number
    loose?: number
    /** Radians that the root stands up, and to which side. */
    lift?: number
    side?: number
  } = {},
) {
  const { wag = 0.12, speed = 4, glad = 9, loose = 1, lift = 0, side = 0 } = o
  const n = links.length
  const [near, far, up] = [
    new Swing(0.05, 0.12),
    new Swing(0.028, 0.08),
    new Swing(0.05, 0.1),
  ]
  // The phase runs on, or a change of speed would make it jump.
  let phase = 0
  f.moves.push((b) => {
    const { turn, joy, woe, pace, air } = b
    if (b.fresh) phase = b.t * speed
    else phase += (b.steps / 60) * (speed + joy * glad)
    const [p, q] = [near.step(turn, b) - turn, far.step(turn, b) - turn]
    const hop = up.step(air * 0.7 + (b.bump ?? 0) * 0.7, b)
    const swing = wag * (1 + joy * 1.6) * (1 - woe)
    links.forEach((g, i) => {
      const u = n > 1 ? i / (n - 1) : 0
      g.rotation.y =
        (i ? 0 : side) -
        (p * (1 - u) + q * u) * 0.42 * loose +
        swing * (0.45 + 0.75 * u) * wave(phase - u * 1.7)
      g.rotation.x =
        (i ? 0 : -lift + woe * (lift * 0.8 + 0.25)) -
        hop * (0.1 + 0.16 * u) +
        pace * 0.025 * wave(b.t * 13 - u * 3) +
        (i ? woe * 0.05 : pace * 0.1)
    })
  })
}

// ----------------------------------------------------------------------- hair

/**
 * A tuft of pointed locks that lie over each other. They start at `at` and
 * sweep to `dir`, fanned out by `fan` radians about `turn`.
 */
export function tuft(
  c: Clay,
  tone: Hue | readonly Hue[],
  at: Triple,
  dir: Triple,
  opts: {
    n?: number
    long: number
    wide: number
    fan?: number
    /** The axis that the fan opens about. */
    turn?: Triple
    curl?: Triple
    fur?: number
  },
) {
  const { n = 5, long, wide, fan = 0.9, fur = 0.014 } = opts
  const axis = new T.Vector3(...(opts.turn ?? [0, 0, 1])).normalize()
  const main = new T.Vector3(...dir).normalize()
  const curl = new T.Vector3(...(opts.curl ?? [0, -0.25, 0]))
  const p = c.as(MAT.fur, 0.3, fur)
  const paint = (u: number): Hue =>
    typeof tone === 'string' || tone instanceof T.Color
      ? tone
      : (tone as readonly Hue[])[
          Math.min((tone as readonly Hue[]).length - 1, Math.floor(u * 2.2))
        ]
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0
    const way = main.clone().applyAxisAngle(axis, u * fan * 0.5)
    const len = long * (1 - 0.32 * u * u) * (1 + 0.12 * Math.sin(i * 7.3))
    const pts = [0, 0.35, 0.7, 1].map((k) => [
      at[0] + way.x * len * k + curl.x * len * k * k,
      at[1] + way.y * len * k + curl.y * len * k * k,
      at[2] + way.z * len * k + curl.z * len * k * k,
    ])
    const w = wide * (1 - 0.18 * u * u)
    p.skin(
      paint as SkinPaint,
      pts.map((q, k): Rib => {
        const s = [0.7, 1, 0.62, 0][k]
        return [q[0], q[1], q[2], w * s, w * s * 0.5]
      }),
      {
        steps: 6,
        sides: 7,
        across: axis.clone().cross(way).toArray() as Triple,
      },
    )
  }
}

/** Long springy whiskers on each side. */
export function feelers(
  f: Figure,
  at: Triple,
  long: number,
  tone: Hue = '#ffffff',
  n = 3,
) {
  for (const s of [1, -1]) {
    const g = limb(f.head, at[0] * s, at[1], at[2], (c) => {
      const p = c.as(MAT.skin, 0.5)
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0
        const len = long * (1 - Math.abs(u) * 0.14)
        p.skin(
          tone,
          [
            [0, u * 0.026, 0, 0.0075],
            [s * len * 0.5, u * 0.075 + 0.02, 0.01, 0.0065],
            [s * len, u * 0.17 - 0.03, 0.09, 0.0015],
          ],
          { steps: 8, sides: 4 },
        )
      }
    })
    const swing = new Swing(0.09, 0.16)
    f.moves.push((b) => {
      const drift = swing.step(b.pace * 0.35 + (b.turn - b.lag) * s * 0.4, b)
      g.rotation.y = -s * drift
      g.rotation.z =
        s * (b.joy * 0.2 - b.woe * 0.45) + 0.03 * wave(b.t * 23 + s) * b.pace
    })
  }
}
