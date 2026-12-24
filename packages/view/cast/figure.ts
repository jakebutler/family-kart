import type * as T from 'three'
import { partDetail } from '../geometry'
import {
  chain,
  type Clay,
  type Field,
  type Hue,
  limb,
  type Paint,
  rise,
  type Triple,
} from './clay'
import type { Cues } from './cues'
import { MAT } from './mats'
import { Swing } from './swing'

/** What a driver feels in one frame. All but `turn` and `lag` run 0 to 1. */
export type Beat = {
  /** Seconds. */
  t: number
  pace: number
  /** -1 left to 1 right. */
  turn: number
  /** The same a moment later: what hangs loose follows this. */
  lag: number
  boost: number
  joy: number
  woe: number
  air: number
  /** Where the head looks, away from the road: right is more. */
  look: number
  /** Ticks since the last frame, for springs, and whether to start afresh. */
  steps: number
  fresh: boolean
  /** Pushes and bumps: forward in a boost, and up at a landing. */
  push?: number
  bump?: number
  /** Eyes that swim after a spin. */
  dizzy?: number
  /** Narrows the eyes, against wind or for a race. */
  squint?: number
  /** Opens the mouth. */
  gape?: number
  /** Ducks, just before a landing. */
  brace?: number
  /** Shaken: on a rough road, in a spin, upside down. */
  rattle?: number
  /** What the hands are up to, and which of them does it: 1 is the right. */
  cue?: Cues
  hand?: number
}
export type Move = (b: Beat) => void

/** The ball that hats are made to fit: its middle in the head, and its size. */
export type Skull = { y: number; z: number; w: number; h: number; d: number }
/** Hats are drawn for a skull of this size and scaled to the wearer's. */
export const SKULL = { w: 0.5, h: 0.46, d: 0.47 }

export type Figure = {
  /** Pivots at the seat. */
  root: T.Group
  torso: T.Group
  /** Pivots at the neck. */
  head: T.Group
  arms: [T.Group, T.Group]
  skull: Skull
  /** Half the width and depth of the body, and the neck to put scarves on. */
  chest: { w: number; d: number; neck: [number, number]; collar: number }
  /** How high headwear reaches above the middle of the skull. */
  crown: number
  moves: Move[]
  /** Moves that need the rest of the body to be in its place: hands. */
  late: Move[]
  /** The steering wheel. It turns about its own y axis. */
  wheel?: T.Object3D
  /** The shape of the body, for whatever lies on it. */
  form?: Field
  eyes?: {
    s: number
    socket: T.Group
    ball: T.Group
    up: T.Group
    low: T.Group
  }[]
}

export type Build = {
  /** The seat of the pants. */
  hips?: [number, number, number]
  /** From there to the neck. */
  neck?: [number, number]
  skull?: Partial<Skull>
  chest?: [number, number]
  collar?: number
}

export const dark = '#1c2140'
export const milk = '#fff8ec'

const wave = Math.sin

/** A torso and a head that move like a driver's. */
export function figure(parent: T.Object3D, b: Build = {}): Figure {
  const hips = b.hips ?? [0, 0.74, 0.1]
  const [neckY, neckZ] = b.neck ?? [0.42, -0.06]
  const root = limb(parent, ...hips)
  const torso = limb(root, 0, 0, 0)
  const head = limb(torso, 0, neckY, neckZ)
  const skull = { y: 0.4, z: 0, ...SKULL, ...b.skull }
  const wheel = parent.userData.wheel as T.Object3D | undefined
  const [sway, hop] = [new Swing(0.09, 0.15), new Swing(0.1, 0.16)]
  const moves: Move[] = [
    (b) => {
      const { t, pace, turn, boost, joy, woe, air, look } = b
      const { push = 0, bump = 0, brace = 0, rattle = 0 } = b
      // Thrown back when it shoots off, forward by the brakes, and down when
      // it lands. All of it comes a moment late and swings once.
      const back = sway.step(push, b)
      const down = hop.step(bump, b) * 0.055 + brace * 0.045
      const bounce = Math.abs(wave(t * 9)) * joy
      const hum = 0.006 * wave(t * 3.4) + 0.012 * pace * wave(t * 11)
      root.position.y =
        hips[1] + hum + bounce * 0.07 + air * 0.05 - woe * 0.05 - down
      root.rotation.z = -turn * 0.15 * (1 - woe) + joy * 0.06 * wave(t * 4.5)
      root.rotation.x =
        woe * -0.14 + boost * 0.05 + air * 0.05 + back * 0.13 - brace * 0.16
      // To look back, the shoulders turn too. A cue does the rest.
      const over = Math.max(0, Math.abs(look) - 0.9) * Math.sign(look)
      root.rotation.y = -over * 0.42
      const { cue, hand = 1 } = b
      // The head looks into a turn, or at a rival. Parked, it looks around.
      const calm = 1 - Math.min(1, pace * 6)
      const glance =
        rise(0.55, 0.8, wave(t * 0.9)) - rise(0.6, 0.85, wave(t * 0.7 + 2))
      const bend = turn * 0.62 * Math.max(0, 1 - Math.abs(look))
      const seen = look - over * 0.42
      head.rotation.y =
        -bend - seen + calm * glance * 0.45 + woe * 0.12 * wave(t * 5)
      head.rotation.z =
        -turn * 0.1 +
        0.02 * wave(t * 2.3) +
        joy * 0.12 * wave(t * 4.5 + 1) +
        rattle * 0.1 * wave(t * 23) * wave(t * 5.3)
      head.rotation.x =
        joy * 0.2 +
        boost * 0.06 -
        woe * 0.42 +
        0.02 * wave(t * 3.1) -
        air * 0.06 +
        back * 0.16 -
        down * 1.6 +
        rattle * 0.07 * wave(t * 19 + 1)
      if (!cue) return
      root.position.y -= cue.cover * 0.08
      root.rotation.x -= cue.cover * 0.2 + cue.thump * 0.1 * wave(t * 11)
      root.rotation.z -= hand * (cue.lean * 0.24 - cue.fist * 0.06)
      root.position.x = hand * cue.lean * 0.1
      if (cue.float) {
        // It rises out of its seat, as far as the belt lets it.
        root.position.y += cue.float * (0.1 + 0.03 * wave(t * 1.1))
        root.rotation.z += cue.float * 0.07 * wave(t * 0.8)
      }
      head.rotation.x +=
        cue.yawn * 0.42 +
        cue.lean * 0.16 +
        cue.awe * 0.36 +
        cue.whee * 0.12 -
        cue.cover * 0.3 -
        cue.sulk * 0.4 -
        cue.fist * 0.08 * wave(t * 21)
      head.rotation.y += cue.sulk * 0.3 * wave(t * 3.2)
      head.rotation.z +=
        hand * (cue.yawn * 0.12 - cue.lean * 0.2) + cue.beckon * 0.1
    },
  ]
  const [w, d] = b.chest ?? [0.37, 0.31]
  const chest: Figure['chest'] = {
    w,
    d,
    neck: [neckY, neckZ],
    collar: b.collar ?? 0.26,
  }
  return {
    root,
    torso,
    head,
    // `arms` in anatomy.ts puts them in.
    arms: [torso, torso],
    skull,
    chest,
    crown: 0.4,
    moves,
    late: [],
    wheel,
  }
}

/** A pen in which a head of the usual size is the wearer's. */
export function onSkull(pen: Clay, { y, z, w, h, d }: Skull) {
  return pen.at(0, y, z, {}, [w / SKULL.w, h / SKULL.h, d / SKULL.d])
}

/** A thin line along an arc in front: smiles, shut eyes and brows. */
export function arc(
  c: Clay,
  tone: Hue,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  thick = 0.012,
  curve = 0,
) {
  const n = 6
  c.skin(
    tone,
    Array.from({ length: n + 1 }, (_, i) => {
      const u = (i / n) * 2 - 1
      const r = thick * (Math.abs(u) === 1 ? 0.5 : 1)
      return [x + u * w, y + h * u * u, z + curve * u * u, r, r] as const
    }).map(([a, b, d, e, f]) => [a, b, d, e, f]),
    { sides: 4, steps: 6, across: [0, 1, 0] },
  )
}

/** An ear: leaf shaped, with a softer inside. It leans back in the wind. */
export type EarShape = {
  /** Where it grows on the right of the head. */
  at: [number, number, number]
  tall: number
  wide: number
  /** Leans out, back and round. */
  lean?: [number, number, number]
  back: Paint
  inner: string
  tip?: string
  /** 0 is a point, 1 is round. */
  round?: number
  thick?: number
  /** How much wind and turns move it. */
  loose?: number
  /** Curls its upper half over, in radians: forward, and out. */
  flop?: [number, number]
  /** Length of its fur. */
  fur?: number
  /** Pale hair that grows out of it. */
  hair?: string
  /** What it is made of, if not fur. */
  mat?: (c: Clay) => Clay
}

export function ear(f: Figure, s: number, e: EarShape) {
  const [x, y, z] = e.at
  const [out, back, round] = e.lean ?? [0.3, 0, 0]
  const thick = e.thick ?? 0.05
  const fat = e.round ?? 0
  const [fold, away] = e.flop ?? [0, 0]
  const { tall, wide } = e
  const joints = tall > 0.7 ? 4 : tall > 0.4 ? 3 : 2
  const bones = Array.from({ length: joints }, (_, i): Triple => [
    0,
    (tall * i * 0.9) / joints,
    0,
  ])
  const links = chain(f.head, [x * s, y, z], bones, (pen) => {
    const p = s > 0 ? pen : pen.at(0, 0, 0, {}, [-1, 1, 1])
    // Past the fold it curls over, a little at a time.
    const curl = Math.hypot(fold, away)
    const spine = [[0, 0]]
    for (let i = 1; i <= 20; i++) {
      const a = curl * rise(0.32, 0.72, i / 20)
      const [r, y] = spine[i - 1]
      spine.push([r + (Math.sin(a) * tall) / 20, y + (Math.cos(a) * tall) / 20])
    }
    const bend = (
      u: number,
      w: number,
      d: number,
      dz = 0,
    ): [number, number, number, number, number] => {
      const [r, y] = spine[Math.round(Math.max(0, u) * 20)]
      const lift = Math.min(0, u) * tall
      return [
        curl ? (r * away) / curl : 0,
        y + lift,
        dz - (curl ? (r * fold) / curl : 0),
        w,
        d,
      ]
    }
    const paint = (u: number): Hue => {
      if (e.tip && u > 0.62) return e.tip
      return (typeof e.back === 'function' ? e.back(0, u, 0) : e.back) as Hue
    }
    const hide = e.mat ?? ((c: Clay) => c.as(MAT.fur, 0.3, e.fur ?? 0.014))
    hide(p).skin(
      paint,
      [
        bend(-0.08, wide * 0.7, thick),
        bend(0.2, wide, thick),
        bend(0.52, wide * (0.72 + 0.3 * fat), thick * 0.9),
        bend(0.8, wide * (0.36 + 0.56 * fat), thick * 0.7),
        bend(0.95, wide * (0.1 + 0.55 * fat), thick * 0.45),
        bend(1, 0, 0),
      ],
      { cup: -0.35, steps: e.flop ? 12 : 8 },
    )
    p.as(MAT.skin, 0.12, 0, 0.6).skin(
      e.inner,
      [
        bend(0.02, wide * 0.4, 0.012, -thick * 0.75),
        bend(0.22, wide * 0.66, 0.02, -thick * 0.8),
        bend(0.52, wide * (0.46 + 0.24 * fat), 0.02, -thick * 0.72),
        bend(0.78, wide * (0.18 + 0.4 * fat), 0.014, -thick * 0.5),
        bend(0.88 + 0.04 * fat, 0, 0, -thick * 0.4),
      ],
      { cup: -0.35, steps: e.flop ? 10 : 6, sides: 8 },
    )
    // Hair that grows out from the inner side and fans over the hollow.
    if (e.hair && partDetail() < 3)
      for (let i = 0; i < 5; i++) {
        const u = i / 4
        const y = tall * (0.06 + u * 0.16)
        const x = -wide * (0.62 - u * 0.1)
        p.as(MAT.fur, 0.3, 0.012).skin(
          e.hair,
          [
            [x, y, -thick * 0.7, wide * 0.1, 0.012],
            [
              x + wide * 0.34,
              y + tall * (0.12 + u * 0.05),
              -thick * 1.5,
              wide * 0.13,
              0.016,
            ],
            [
              x + wide * (0.72 - u * 0.2),
              y + tall * (0.27 + u * 0.12),
              -thick * 1.35,
              0,
              0,
            ],
          ],
          { steps: 5, sides: 6 },
        )
      }
  })
  const [g] = links
  const loose = e.loose ?? 1
  const [sway, bob] = [new Swing(0.09, 0.11), new Swing(0.08, 0.1)]
  f.moves.push((b) => {
    const { t, pace, turn, lag, joy, woe, air, boost } = b
    const [p, q] = [sway.step(turn, b), bob.step((b.bump ?? 0) + air * 0.6, b)]
    links.forEach((o, i) => {
      if (!i) return
      // The tip comes last.
      o.rotation.z = (turn - p) * 0.32 * loose * i + (lag - p) * 0.1
      o.rotation.x =
        loose * (pace * 0.1 + boost * 0.12 - q * 0.22) +
        woe * 0.25 +
        0.05 * loose * pace * wave(t * 15 - i + s)
    })
    const buzz = wave(t * 13 + s) * pace * 0.05
    // One ear twitches now and then.
    const twitch = Math.max(0, wave(t * 1.3 + s * 2) - 0.96) * 7 * wave(t * 40)
    g.rotation.set(
      back +
        loose * (pace * 0.26 + boost * 0.2 + buzz) +
        woe * 0.75 -
        joy * 0.1,
      -s * round,
      -s * (out + woe * 0.5) +
        (turn - lag) * 0.5 * loose +
        s * (joy * 0.12 * wave(t * 9) + air * 0.12 * loose + twitch * 0.12),
    )
  })
  return g
}
