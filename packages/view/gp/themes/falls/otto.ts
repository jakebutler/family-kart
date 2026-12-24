// Otto, the shepherd who lives with Steve and Mary. His head, his colours and
// his bandana are those of the driver, so he is the same dog everywhere.
import * as T from 'three'
import { OTTO, ottoHead } from '../../../cast/animals'
import { type Clay, limb, mix, rise, type Rib } from '../../../cast/clay'
import { type Beat, type Figure, tail } from '../../../cast/figure'
import { bandana } from '../../../cast/wear'
import { type PartDetail, withDetail } from '../../../geometry'
import type { Actor } from '../../cast'
import { Doll } from '../../doll'

const wave = Math.sin
const HIP = 0.86

/** The stick of the day: half its length, and how thick it is. */
export type Stick = { half: number; r: number; twig?: boolean }

export type Pup = {
  actor: Actor
  /** Moves and turns the whole dog. */
  dog: T.Object3D
  /** A stick that nobody holds, in the frame of the world. */
  toy: T.Object3D
  held: T.Object3D
  parts: Model
  size: number
}

type Model = {
  root: T.Group
  dog: T.Group
  body: T.Group
  neck: T.Group
  legs: [T.Group, T.Group][]
  held: T.Group
  toy: T.Group
  f: Figure
}

function branch(c: Clay, { half, r, twig }: Stick) {
  const bark = '#8a5a35'
  const ribs: Rib[] = []
  for (let i = 0; i <= 6; i++) {
    const u = i / 6
    const bend = twig ? wave(u * 5) * r * 0.9 : 0
    ribs.push([-half + u * half * 2, bend, 0, r * (1.12 - u * 0.26)])
  }
  c.skin(bark, ribs, { across: [0, 0, 1], steps: 8, sides: r > 0.2 ? 14 : 8 })
  for (const e of [-1, 1])
    c.ball('#e9c48c', e * half, 0, 0, r * 0.16, r * 0.92, r * 0.92)
  if (!twig) return
  c.rod(bark, [half * 0.4, 0, 0], [half * 0.7, r * 5, 0], r * 0.6, r * 0.3, 5)
  c.ball('#5fae4a', half * 0.74, r * 5.6, 0, r * 1.6, r * 0.8, r * 1.2)
}

function model(stick: Stick): Model {
  const root = limb(null, 0, 0, 0)
  const dog = limb(root, 0, 0, 0)
  const body = limb(dog, 0, HIP, 0, (c) => {
    c.skin(
      (_u, _a, x, y, z) => {
        const side = Math.abs(x)
        if (y < -0.18) return mix(OTTO.tan, OTTO.cream, rise(0.3, 0.1, side))
        const saddle = rise(-0.1, 0.05, y - side * 0.2) * rise(-0.62, -0.3, z)
        return mix(OTTO.tan, OTTO.sable, saddle)
      },
      [
        [0, 0.08, 0.76, 0],
        [0, 0.07, 0.7, 0.2, 0.2],
        [0, 0.05, 0.46, 0.33, 0.32],
        [0, 0.04, 0.1, 0.31, 0.31],
        [0, 0.03, -0.3, 0.37, 0.38],
        [0, 0.1, -0.56, 0.31, 0.32],
        [0, 0.24, -0.72, 0.2, 0.22],
        [0, 0.3, -0.78, 0],
      ],
      { steps: 14, sides: 16 },
    )
  })
  const legs = [
    [0.19, -0.5],
    [-0.19, -0.5],
    [0.21, 0.5],
    [-0.21, 0.5],
  ].map(([x, z], i) => {
    const hind = i > 1
    const upper = limb(body, x, -0.08, z, (c) =>
      c.skin(
        (u) => mix(OTTO.tan, OTTO.paw, u),
        hind
          ? [
              [0, 0.12, 0, 0.13, 0.22],
              [0, -0.08, 0.02, 0.12, 0.2],
              [0, -0.36, 0.1, 0.075, 0.085],
              [0, -0.42, 0.12, 0],
            ]
          : [
              [0, 0.1, 0, 0.12, 0.15],
              [0, -0.12, 0, 0.1, 0.12],
              [0, -0.38, 0, 0.075, 0.08],
              [0, -0.44, 0, 0],
            ],
        { steps: 6, sides: 10 },
      ),
    )
    const lower = limb(upper, 0, -0.38, hind ? 0.1 : 0, (c) => {
      c.skin(
        [OTTO.paw, OTTO.tan],
        [
          [0, 0.05, 0, 0.07],
          [0, -0.2, -0.02, 0.066],
          [0, -0.33, -0.02, 0.075],
        ],
        { steps: 4, sides: 8 },
      )
      c.ball(OTTO.cream, 0, -0.34, -0.07, 0.1, 0.07, 0.14)
    })
    return [upper, lower] as [T.Group, T.Group]
  })
  // The neck leans forward. The head sits on it as it does on the driver.
  const neck = limb(body, 0, 0.2, -0.52, (c) =>
    c.skin(
      (_u, _a, _x, _y, z) => mix(OTTO.tan, OTTO.sable, rise(0, 0.16, z)),
      [
        [0, -0.12, 0.06, 0.26, 0.28],
        [0, 0.14, 0, 0.23, 0.24],
        [0, 0.4, -0.06, 0.2, 0.2],
      ],
      { steps: 5, sides: 12 },
    ),
  )
  const head = limb(neck, 0, 0.26, -0.1)
  const chest = {
    w: 0.3,
    d: 0.3,
    neck: [0.2, 0] as [number, number],
    collar: 0.27,
  }
  const f: Figure = {
    root: body,
    torso: neck,
    head,
    arms: [limb(neck, 0, 0, 0), limb(neck, 0, 0, 0)],
    skull: { y: 0.4, z: 0, ...OTTO.skull },
    chest,
    crown: 0.4,
    moves: [],
    late: [],
  }
  ottoHead(f)
  // On a dog the corner of the cloth hangs on the chest.
  const cloth = limb(neck, 0, 0, 0)
  cloth.rotation.y = Math.PI
  bandana({ ...f, torso: cloth }, OTTO.bandana, '#ffffff')
  tail(
    f,
    [0, 0.16, 0.62],
    0.36,
    [
      (c) =>
        c.skin(
          (_u, a) => (wave(a) > -0.2 ? OTTO.sable : OTTO.tan),
          [
            [0, 0, -0.05, 0.08],
            [0, 0, 0.14, 0.12],
            [0, 0, 0.4, 0.15],
          ],
          { steps: 4 },
        ),
      (c) =>
        c.skin(
          (u, a) =>
            u > 0.72 ? OTTO.tailTip : wave(a) > -0.2 ? OTTO.sable : OTTO.tan,
          [
            [0, 0, -0.04, 0.15],
            [0, 0.03, 0.14, 0.145],
            [0, 0.1, 0.3, 0.09],
            [0, 0.17, 0.4, 0],
          ],
          { steps: 6 },
        ),
    ],
    { lift: 0.75, side: 0, wag: 0.5, speed: 11 },
  )
  const held = limb(head, 0, 0.17, -0.56, (c) => branch(c, stick))
  const toy = limb(root, 0, 0, 0, (c) => branch(c, stick))
  return { root, dog, body, neck, legs, held, toy, f }
}

export function pup(
  phone: boolean,
  stick: Stick,
  size: number,
  radius: number,
  reach = 110,
): Pup {
  const levels: PartDetail[] = phone ? [4] : [2, 4]
  const models = levels.map((d) => withDetail(d, () => model(stick)))
  const [m] = models
  const rig = new Doll(
    m.root,
    models.map((o) => o.root),
  )
  const actor = { rig, at: new T.Vector3(), radius, live: false, reach }
  m.dog.scale.setScalar(size)
  m.toy.scale.setScalar(size)
  return { actor, dog: m.dog, toy: m.toy, held: m.held, parts: m, size }
}

export type Act = {
  x: number
  y: number
  z: number
  /** 0 looks north (-z), as roads do. */
  yaw: number
  t: number
  /** Metres run, for legs that keep step. */
  run?: number
  /** 0 stands, 1 gallops. */
  pace?: number
  joy?: number
  /** 0..1: on his haunches. */
  sit?: number
  /** 0..1: paddles, only his head and back above the water. */
  swim?: number
  /** Metres off the ground, and how steeply. */
  hop?: number
  pitch?: number
  /** Where he looks: to a side, and up. */
  look?: [side: number, up: number]
  holds?: boolean
}

const beat: Beat = {
  steps: 0,
  fresh: false,
  t: 0,
  pace: 0,
  turn: 0,
  lag: 0,
  boost: 0,
  joy: 0,
  woe: 0,
  air: 0,
  look: 0,
}

export function play(p: Pup, o: Act) {
  const { t, pace = 0, joy = 0, sit = 0, swim = 0, run = 0 } = o
  const { dog, body, neck, legs, f } = p.parts
  p.actor.live = true
  p.actor.at.set(o.x, o.y + 1, o.z)
  // Half a metre of run is one step of a dog this size.
  const gait = (run / p.size) * 2.6
  const bound = Math.abs(wave(gait)) * 0.2 * pace
  dog.position.set(o.x, o.y + (o.hop ?? 0) + bound * p.size, o.z)
  dog.rotation.set((o.pitch ?? 0) + wave(gait) * 0.12 * pace, -o.yaw, 0, 'YXZ')
  body.position.y = HIP - sit * 0.2 - swim * 0.86
  body.rotation.x = sit * 0.62 + swim * 0.12
  neck.rotation.x = -0.5 - sit * 0.4 + pace * 0.12 - swim * 0.1
  legs.forEach(([upper, lower], i) => {
    const hind = i > 1
    const pair = i % 2 ? 0.5 : 0
    const step = wave(gait + (hind ? 2.4 : 0) + pair)
    const paddle = wave(t * 8 + i * 1.9)
    upper.rotation.x =
      step * 0.95 * pace +
      paddle * 0.7 * swim +
      sit * (hind ? 0.75 : -0.62) +
      (1 - pace) * wave(t * 11 + i) * 0.05 * joy
    lower.rotation.x =
      -Math.max(0, wave(gait + (hind ? 2.4 : 0) + pair + 1.1)) * 1.1 * pace -
      swim * 0.5 -
      sit * (hind ? 1.35 : 0)
  })
  const [side, up] = o.look ?? [0, 0]
  Object.assign(beat, { t, pace: Math.min(1, pace) * 0.7, joy: joy * 0.5 })
  for (const move of f.moves) move(beat)
  f.head.rotation.set(
    0.42 + sit * -0.1 + up - pace * 0.08 + 0.05 * wave(t * 2.3),
    side,
    0.12 * wave(t * 1.1),
    'YXZ',
  )
  p.held.visible = !!o.holds
}

/** Lets a stick fly, spinning. Without a place it is not there. */
export function toss(
  p: Pup,
  at: { x: number; y: number; z: number } | null,
  spin = 0,
) {
  p.toy.visible = !!at
  if (!at) return
  p.toy.position.set(at.x, at.y, at.z)
  p.toy.rotation.set(0.3, spin * 0.4, spin)
}
