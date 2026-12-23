// Emerson, Eliza and Everlyn. Each has a place of their own on the lap, and is
// busy there whenever somebody comes by.
import * as T from 'three'
import { ROSEMARY } from '../../../../gp/courses/rosemary'
import { type Bag, KIND } from '../../mesh'
import { joint } from '../../rig'
import { ball, lathe, pipe, plate } from '../../shapes'
import type { Site, Stage } from '../../stage'
import { strokes, width } from './letters'
import { CHALK, GOLD, INK, NAVY, RED, ROYAL, WOOD } from './palette'
import { arm, FAMILY, type Looks, person } from './people'
import { baseball } from './park'
import { tag } from './tags'

type Make = (far: boolean) => T.Group
const { sin, cos, abs, PI, max, min } = Math
const root = () => joint(null, 0, 0, 0)
const named = <O extends T.Object3D>(o: O, name: string) => {
  o.name = name
  return o
}

/** What somebody shouts, in a balloon that faces +z. Its foot is at 0. */
function shout(parent: T.Object3D, text: string, color: string, y: number) {
  return named(
    joint(parent, 0, y, 0, (b) => {
      const k = 0.095
      const half = (width(text) * k) / 2 + 0.3
      const [low, high] = [0.4, 0.4 + 5 * k + 0.5]
      b.glow = 0.55
      plate(
        b,
        '#ffffff',
        [
          [-half, low + 0.2],
          [-half + 0.2, low],
          [-0.3, low],
          [0, 0],
          [0.15, low],
          [half - 0.2, low],
          [half, low + 0.2],
          [half, high - 0.2],
          [half - 0.2, high],
          [-half + 0.2, high],
          [-half, high - 0.2],
        ],
        -0.06,
        0.06,
        color,
      )
      strokes(text, (col, row, run) =>
        b.box(
          color,
          (col + run / 2) * k - half + 0.3,
          high - 0.25 - (row + 0.5) * k,
          0.08,
          run * k,
          k,
          0.08,
        ),
      )
      b.glow = 0
    }),
    'shout',
  )
}
/** Pops a balloon up, or folds it away. */
export function say(o: T.Object3D, on: boolean, t: number, dt: number) {
  const s = o.getObjectByName('shout')!
  const want = on ? 1 + 0.05 * sin(t * 9) : 0
  const k = s.scale.x + (want - s.scale.x) * min(1, dt * 11)
  s.scale.setScalar(max(0.001, k))
  s.visible = k > 0.03
}

/** Body, head and two arms that move. The feet are at 0. */
function child(parent: T.Object3D, far: boolean, o: Looks, hat = false) {
  const body = named(
    joint(parent, 0, 0, 0, (b) => {
      person(b, far, { ...o, bare: true })
      if (!hat) return
      // A helmet, with a stripe that makes it faster.
      const n = far ? 6 : 12
      lathe(
        b,
        ROYAL,
        0,
        1.6,
        -0.02,
        [
          [0.39, 0],
          [0.38, 0.16],
          [0.22, 0.34],
          [0, 0.4],
        ],
        n,
      )
      b.box(GOLD, 0, 1.84, 0, 0.1, 0.36, 0.72)
    }),
    'body',
  )
  for (const s of [-1, 1])
    named(
      joint(body, s * 0.27, 1.12, 0, (b) =>
        arm(b, far, o.shirt, o.skin ?? '#f3cfae', s, 0),
      ),
      s < 0 ? 'armL' : 'armR',
    )
  return body
}
/** Lifts an arm sideways: 0 hangs, 3 points up. */
export function lift(o: T.Object3D, left: number, right: number) {
  o.getObjectByName('armL')!.rotation.z = -left
  o.getObjectByName('armR')!.rotation.z = right
}

// ---- Emerson flies over the road --------------------------------------

export const RAMP = { s: 137, lip: 11.4, out: 19, high: 5 }
const MID = (RAMP.lip + RAMP.out) / 2
const REACH = (RAMP.out - RAMP.lip) / 2
/** Height of the bowls at a distance from the middle of the road. */
export const bowl = (lat: number) =>
  1.2 + (RAMP.high - 1.2) * ((abs(lat) - MID) / REACH) ** 2

export const emerson: Make = (far) => {
  const o = root()
  const board = named(joint(o, 0, 0, 0), 'spin')
  joint(board, 0, 0, 0, (b) => {
    const n = far ? 4 : 8
    b.kind = KIND.gloss
    b.box(RED, 0, 0.42, 0, 0.72, 0.12, 2.1)
    for (const s of [-1, 1])
      b.box(RED, 0, 0.52, s * 1.15, 0.72, 0.12, 0.44, { x: -s * 0.5 })
    for (const z of [-0.7, 0.7])
      for (const s of [-1, 1])
        b.tube(GOLD, s * 0.22, 0.2, z, 0.2, s * 0.44, 0.2, z, 0.2, n)
    b.kind = KIND.plain
  })
  const lean = named(joint(board, 0, 0.46, 0), 'lean')
  // Sideways on the board, as one stands.
  lean.rotation.y = PI / 2
  child(lean, far, { ...FAMILY.emerson, style: 'none' }, true)
  shout(o, 'WOOHOO!', '#1f8bd6', 3)
  return o
}
/** Where he is after `t` seconds: lateral, height, turn and tilt. */
export function ride(t: number) {
  const [air, roll] = [1.7, 1.9]
  const half = air + roll
  const k = Math.floor(t / half)
  const u = t - k * half
  const way = k % 2 ? -1 : 1
  if (u < air) {
    const a = u / air
    return {
      lat: way * RAMP.lip * (2 * a - 1),
      up: RAMP.high + 5.2 * 4 * a * (1 - a),
      // One whole turn, slow at both ends.
      spin: way * PI * 2 * (a * a * (3 - 2 * a)),
      tilt: 0.7 * (1 - 2 * a) * way,
      way,
      flying: true,
    }
  }
  // Down the far bowl, up its outer wall, and back again.
  const a = (u - air) / roll
  const lat = way * (MID - REACH * cos(a * PI * 2))
  const slope = (2 * (RAMP.high - 1.2) * (abs(lat) - MID)) / REACH ** 2
  return {
    lat,
    up: bowl(lat),
    spin: 0,
    tilt: Math.atan(slope) * way,
    way: a < 0.5 ? way : -way,
    flying: false,
  }
}

function ramps(stage: Stage) {
  for (const side of [-1, 1]) {
    const at = stage.onRoad(RAMP.s)
    const low = stage.site(RAMP.s, side * RAMP.out).y - at.y - 1.5
    stage.stand(at, (b, far) => {
      const n = far ? 4 : 10
      const deep = 2.6
      const x = (i: number) =>
        side * (RAMP.lip + ((RAMP.out - RAMP.lip) * i) / n)
      for (let i = 0; i < n; i++) {
        const [p, q] = [x(i), x(i + 1)]
        const [y, h] = [bowl(p), bowl(q)]
        const mid = (p + q) / 2
        const long = Math.hypot(q - p, h - y) + 0.06
        b.kind = KIND.wood
        b.box('#e6b878', mid, (y + h) / 2 - 0.12, 0, long, 0.24, deep * 2, {
          z: Math.atan2(h - y, q - p),
        })
        b.kind = KIND.gloss
        // Painted sides, in his favorite blue.
        for (const s of [-1, 1])
          plate(
            b,
            i % 2 ? '#1f8bd6' : '#2f9be4',
            [
              [p, low],
              [q, low],
              [q, h - 0.2],
              [p, y - 0.2],
            ],
            s > 0 ? deep - 0.2 : -deep,
            s > 0 ? deep : 0.2 - deep,
          )
        b.kind = KIND.plain
      }
      for (const e of [RAMP.lip, RAMP.out]) {
        b.tube(
          '#e8edf2',
          side * e,
          RAMP.high,
          -deep,
          0.16,
          side * e,
          RAMP.high,
          deep,
          0.16,
          far ? 4 : 7,
        )
        b.box(
          GOLD,
          side * e,
          (RAMP.high + low) / 2,
          0,
          0.3,
          RAMP.high - low - 0.3,
          deep * 2,
        )
      }
      if (far) return
      // Stars, one for each time that he landed it.
      for (let k = 0; k < 3; k++)
        ball(
          b,
          GOLD,
          side * (13 + k * 2),
          0.6,
          deep + 0.05,
          0.3,
          undefined,
          5,
          3,
        )
    })
    const p = stage.onRoad(RAMP.s, side * MID)
    const face: Site = { ...p, y: p.y }
    tag(
      stage,
      face,
      side < 0 ? "EMERSON'S SKY RAMP" : 'HELMET: YES. BRAKES: NO.',
      3.1,
      2.75,
      5,
      3.4,
    )
  }
  stage.lamp(stage.onRoad(RAMP.s), '#ffd9a0', 24, 1.2, 9)
}

// ---- Eliza pitches ----------------------------------------------------

export const ELIZA = { x: -9.8, up: 12.9 }
export const eliza: Make = (far) => {
  const o = root()
  joint(o, 0, 0, 0, (b) => {
    const n = far ? 6 : 12
    b.kind = KIND.gloss
    b.tube(CHALK, 0, -0.9, 0, 0.75, 0, -0.25, 0, 0.85, n)
    b.tube('#e0508f', 0, -0.25, 0, 1.05, 0, 0, 0, 1.1, n)
    b.kind = KIND.plain
    b.tube(CHALK, 1, 0, 0.5, 0.06, 1.35, 1.1, 0.5, 0.06, 4)
  })
  named(
    joint(o, 1.35, 1.1, 0.55, (b) => {
      // The big wheel that says how fast.
      const n = far ? 6 : 10
      for (let i = 0; i < n; i++) {
        const [a, c] = [i, i + 1].map((k) => (k / n) * PI * 2)
        b.tube(
          i % 2 ? GOLD : RED,
          cos(a) * 0.62,
          sin(a) * 0.62,
          0,
          0.08,
          cos(c) * 0.62,
          sin(c) * 0.62,
          0,
          0.08,
          4,
          false,
        )
      }
      b.box(GOLD, 0, 0, 0, 1.2, 0.1, 0.08)
      b.box(GOLD, 0, 0, 0, 0.1, 1.2, 0.08)
    }),
    'wheel',
  )
  child(o, far, {
    ...FAMILY.eliza,
    trim: GOLD,
  })
  named(
    joint(o, -0.9, 2.2, 0.2, (b) => baseball(b, true, 0, 0, 0, 0.42)),
    'ball',
  )
  shout(o, 'HEADS UP!', '#e0508f', 2.4)
  return o
}

// ---- Everlyn has a duck -----------------------------------------------

export const everlyn: Make = (far) => {
  const o = root()
  const n = far ? 8 : 16
  const rock = named(
    joint(o, 0, 0, 0, (b) => {
      b.kind = KIND.gloss
      const c = '#ffd62e'
      ball(b, c, 0, 1.35, 0, 1.7, 1.35, n, far ? 5 : 9)
      // Tail and wings.
      b.cone(c, 0, 1.7, -1.5, 0.7, 1.2, far ? 5 : 8)
      for (const s of [-1, 1])
        ball(b, '#ffc51a', s * 1.5, 1.6, -0.2, 0.36, 0.7, n, 6)
      ball(b, c, 0, 3.1, 1.15, 1, undefined, n, far ? 5 : 9)
      b.tube(c, 0, 1.9, 0.85, 1, 0, 2.8, 1.1, 0.8, n)
      // A bill, and eyes that have seen the slide.
      ball(b, '#ff8a2e', 0, 2.95, 2.15, 0.55, 0.2, n, 5)
      for (const s of [-1, 1]) {
        ball(b, '#ffffff', s * 0.42, 3.4, 1.9, 0.25, 0.3, 9, 6)
        ball(b, INK, s * 0.41, 3.42, 2.09, 0.12, 0.16, 7, 5)
      }
      // Reins, in case the duck should ever listen.
      b.kind = KIND.plain
      if (!far)
        for (const s of [-1, 1])
          pipe(
            b,
            RED,
            [
              [s * 0.8, 3, 1.7],
              [s * 0.9, 2.9, 0.7],
              [s * 0.3, 4.2, 0.9],
            ],
            0.06,
            4,
          )
    }),
    'rock',
  )
  const seat = named(joint(rock, 0, 3.98, 1.1), 'seat')
  // On top of its head: the view is better.
  child(seat, far, FAMILY.everlyn)
  seat.scale.setScalar(1.3)
  joint(seat, 0, 0, 0, (b) =>
    lathe(
      b,
      (j) => (j < 1 ? NAVY : '#ffffff'),
      0,
      1.92,
      0,
      [
        [0.3, 0],
        [0.31, 0.12],
        [0.42, 0.3],
        [0, 0.36],
      ],
      far ? 6 : 12,
    ),
  )
  named(
    joint(seat, 0.4, 1.9, 0.1, (b) => {
      // A pool noodle is a lance if you hold it right.
      b.tube('#3fd06a', 0, -0.6, 0, 0.1, 0.2, 1.7, 0.2, 0.1, 6)
    }),
    'noodle',
  )
  shout(o, 'SPLASH!', '#8d5bd0', 6.9)
  return o
}
/** The deck of a small platform, on which the duck stands. */
function duckStand(stage: Stage) {
  const at = stage.site(DUCK.s, DUCK.lat)
  stage.stand(at, (b, far) => {
    const n = far ? 8 : 16
    b.kind = KIND.gloss
    lathe(
      b,
      (j) => (j % 2 ? '#ffffff' : '#3fb4e0'),
      0,
      -0.4,
      0,
      [
        [3.6, 0],
        [3.7, 0.7],
        [3.5, 0.95],
        [3.1, 0.95],
        [3, 0.6],
        [0, 0.6],
      ],
      n,
    )
    b.kind = KIND.plain
    for (const x of [-2.9, 2.9])
      b.tube(WOOD, x, 0, 3.6, 0.14, x, 1.4, 3.6, 0.14, 4)
  })
  tag(stage, at, "EVERLYN'S DUCK", 1.4, 3.8, 4.4, 2.2, -1.9)
  tag(stage, at, 'THIS DUCK DOES NOT SHARE', 1.4, 3.8, 3.4, 2.2, 2.1)
  stage.lamp(at, '#ffd9a0', 14, 1.4, 6)
}
export const DUCK = { s: 1168, lat: -14.8 }

export function kids(stage: Stage) {
  ramps(stage)
  duckStand(stage)
  // Her name hangs from the machine, over the left wheel.
  const p = stage.onRoad(ROSEMARY.machine)
  const at: Site = { ...p, x: p.x, z: p.z }
  tag(stage, at, "ELIZA'S PITCHES", 11.2, 3.3, 4.6, 2.4, ELIZA.x)
  tag(stage, at, "TODAY'S PITCH: EXTRA SPICY", 11.2, 3.3, 4.6, 2.4, -ELIZA.x)
}
