import type * as T from 'three'
import { partDetail } from '../geometry'
import { type Clay, type Hue, limb, type Paint, rise } from './clay'
import { MAT } from './mats'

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
  shoulder?: [number, number, number]
  /** How far the hands reach, and how thick the arms are. */
  reach?: number
  arm?: number
  chest?: [number, number]
  collar?: number
  sleeve: string
  cuff?: string
  hand: string
  /** Leaves out the usual arms. */
  bare?: boolean
}

export const dark = '#1c2140'
export const milk = '#fff8ec'

const wave = Math.sin

/** A torso, a head and two arms that move like a driver's. */
export function figure(parent: T.Object3D, b: Build): Figure {
  const hips = b.hips ?? [0, 0.74, 0.1]
  const [neckY, neckZ] = b.neck ?? [0.42, -0.06]
  const root = limb(parent, ...hips)
  const torso = limb(root, 0, 0, 0)
  const head = limb(torso, 0, neckY, neckZ)
  const skull = { y: 0.4, z: 0, ...SKULL, ...b.skull }
  const [sx, sy, sz] = b.shoulder ?? [0.33, 0.26, -0.1]
  const reach = b.reach ?? 0.44
  const thick = b.arm ?? 0.115
  const usual = [1, -1].map((s) =>
    limb(torso, sx * s, sy, sz, (pen) => {
      if (b.bare) return
      const x = -s * 0.1
      pen.skin(
        b.sleeve,
        [
          [0, 0.02, 0.06, thick * 0.8],
          [s * 0.05, 0, -reach * 0.3, thick * 1.05],
          [x * 0.6, -0.03, -reach * 0.8, thick * 0.92],
        ],
        { steps: 4 },
      )
      if (b.cuff)
        pen.hoop(
          b.cuff,
          x * 0.62,
          -0.032,
          -reach * 0.8,
          thick * 0.8,
          thick * 0.34,
          { x: Math.PI / 2 - 0.1, z: s * 0.2 },
        )
      pen.ball(
        b.hand,
        x,
        -0.02,
        -reach - 0.03,
        thick * 1.12,
        thick * 1.05,
        0.14,
      )
      pen.ball(b.hand, x - s * 0.08, 0.06, -reach - 0.02, 0.045, 0.06, 0.05)
    }),
  ) as [T.Group, T.Group]

  const wheel = parent.userData.wheel as T.Object3D | undefined
  const moves: Move[] = [
    ({ t, pace, turn, boost, joy, woe, air, look }) => {
      const bounce = Math.abs(wave(t * 9)) * joy
      const hum = 0.006 * wave(t * 3.4) + 0.012 * pace * wave(t * 11)
      root.position.y = hips[1] + hum + bounce * 0.07 + air * 0.05 - woe * 0.05
      root.rotation.z = -turn * 0.15 * (1 - woe) + joy * 0.06 * wave(t * 4.5)
      root.rotation.x = woe * -0.14 + boost * 0.07 + air * 0.05
      // The head looks into a turn, or at a rival. Parked, it looks around.
      const calm = 1 - Math.min(1, pace * 6)
      const glance =
        rise(0.55, 0.8, wave(t * 0.9)) - rise(0.6, 0.85, wave(t * 0.7 + 2))
      const bend = turn * 0.62 * Math.max(0, 1 - Math.abs(look))
      head.rotation.y =
        -bend - look + calm * glance * 0.45 + woe * 0.12 * wave(t * 5)
      head.rotation.z =
        -turn * 0.1 + 0.02 * wave(t * 2.3) + joy * 0.12 * wave(t * 4.5 + 1)
      head.rotation.x =
        joy * 0.2 + boost * 0.1 - woe * 0.42 + 0.02 * wave(t * 3.1) - air * 0.06
      if (b.bare) return
      usual.forEach((arm, i) => {
        const s = i ? -1 : 1
        const lift = joy * (1.6 + 0.25 * wave(t * 9 + i * 2))
        arm.rotation.x = lift - s * turn * 0.22 * (1 - joy) - woe * 0.35
        arm.rotation.y = -s * joy * (0.72 + 0.12 * wave(t * 9)) - turn * 0.1
        arm.scale.setScalar(1 + joy * 0.4)
      })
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
    arms: usual,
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
  tone: string,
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

/** Two eyes that blink, close in joy and droop in sorrow. */
export function eyes(
  f: Figure,
  x: number,
  y: number,
  z: number,
  size = 1,
  look: { iris?: string; lash?: boolean; white?: boolean; tilt?: number } = {},
) {
  const { t0, step } = { t0: x * 97 + z * 13, step: 3.7 }
  const g = limb(f.head, 0, y, z, (c) => {
    c.both((p) => {
      const q = p.at(x, 0, 0, { y: -0.32, z: look.tilt ?? 0 }, size)
      if (look.white) q.ball('#ffffff', 0, 0, 0.012, 0.105, 0.125, 0.045)
      q.ball(dark, 0, 0, 0, 0.078, 0.108, 0.045)
      if (look.iris) q.ball(look.iris, 0, -0.03, -0.016, 0.056, 0.062, 0.034)
      if (look.iris) q.ball(dark, 0, -0.012, -0.03, 0.034, 0.05, 0.026)
      if (look.lash)
        for (const k of [0, 1])
          q.rod(
            dark,
            [0.055, 0.07, 0],
            [0.115 + k * 0.012, 0.11 - k * 0.05, 0.02],
            0.014,
            0.004,
            4,
          )
    })
    // The light comes from one side, so its glint is on that side of both.
    for (const s of [1, -1]) {
      const q = c.at(s * x, 0, 0, { y: -s * 0.32 }, size)
      q.ball('#ffffff', 0.024, 0.045, -0.04, 0.028, 0.034, 0.016)
      q.ball('#ffffff', -0.022, -0.042, -0.041, 0.014, 0.016, 0.01)
    }
  })
  f.moves.push(({ t, joy, woe }) => {
    const beat = (t + t0) % step
    const blink = beat < 0.16 ? Math.abs(beat / 0.08 - 1) : 1
    g.scale.y = Math.max(0.12, blink * (1 - 0.55 * woe - 0.45 * joy))
  })
  return g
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
  const g = limb(f.head, x * s, y, z, (pen) => {
    const p = s > 0 ? pen : pen.at(0, 0, 0, {}, [-1, 1, 1])
    const { tall, wide } = e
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
  const loose = e.loose ?? 1
  f.moves.push(({ t, pace, turn, lag, joy, woe, air, boost }) => {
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

/** Two joints that hang from something and stream behind it. */
export function streamer(
  f: Figure,
  parent: T.Object3D,
  at: [number, number, number],
  draw: [(pen: Clay) => void, (pen: Clay) => void],
  length: number,
  rest: { hang?: number; fly?: number; loose?: number; side?: number } = {},
) {
  const first = limb(parent, ...at, draw[0])
  const second = limb(first, 0, 0, length, draw[1])
  const { hang = 1.15, fly = 0.12, loose = 1, side = 0 } = rest
  f.moves.push(({ t, pace, turn, lag, air, joy }) => {
    const wind = Math.min(1, pace * 1.3 + joy * 0.4)
    const drop = hang + (fly - hang) * wind
    const flap = (0.05 + 0.16 * wind) * loose
    first.rotation.x = drop - air * 0.3 + flap * wave(t * 12)
    first.rotation.y = side + (turn - lag) * 0.7 + 0.1 * wave(t * 7)
    second.rotation.x = 0.1 + flap * 1.8 * wave(t * 12 - 1.4)
    second.rotation.y = (turn - lag) * 0.6 + 0.16 * wave(t * 7 - 1.2)
  })
  return first
}

export type TailMove = {
  /** How high it stands, and to which side. */
  lift: number
  side?: number
  /** Wags by itself. */
  wag?: number
  speed?: number
  loose?: number
}

/** A tail of two joints. It wags, swings wide in turns and drops in sorrow. */
export function tail(
  f: Figure,
  at: [number, number, number],
  length: number,
  draw: [(pen: Clay) => void, (pen: Clay) => void],
  m: TailMove,
) {
  const base = limb(f.root, ...at, draw[0])
  const end = limb(base, 0, 0, length, draw[1])
  const { lift, side = 0, wag = 0.12, speed = 4, loose = 1 } = m
  f.moves.push(({ t, pace, turn, lag, joy, woe, air }) => {
    const beat = wave(t * (speed + joy * 9))
    const swing = wag * (1 + joy * 1.6) * (1 - woe)
    base.rotation.x =
      -lift + woe * lift * 0.85 + pace * 0.12 + 0.03 * wave(t * 9)
    base.rotation.y =
      side + beat * swing + (turn - lag) * 0.8 * loose + lag * 0.12
    end.rotation.y =
      0.8 * swing * wave(t * (speed + joy * 9) - 0.9) +
      (turn - lag) * 0.6 * loose
    end.rotation.x = -0.12 - air * 0.3 + 0.06 * wave(t * 7 - 1)
  })
  return { base, end }
}
