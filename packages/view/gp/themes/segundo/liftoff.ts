// The very end of the runway, where the road stops and the sky begins: two
// arms that let go at the last moment, fire on both sides, and two terraces
// far out over the water for everybody who counts down with them.
import { SEGUNDO as S } from '../../../../gp/courses/segundo'
import { actor, part } from '../../cast'
import { type Bag, ease, hash, KIND } from '../../mesh'
import { person } from '../../people'
import { joint } from '../../rig'
import { ball, pipe } from '../../shapes'
import type { Site, Stage } from '../../stage'
import type { Show } from './cast'
import { between, C } from './draw'
import { truss } from './orbit'

const LIP = S.lip
const RED = '#e5482f'

/** How near the lip somebody is, 0 to 1. Effects see all karts and say so. */
export const crowdedLip = { near: 0 }

/** A place `ahead` metres beyond the end of the road, and level with it. */
function beyond(stage: Stage, ahead: number, lat: number, up = 0): Site {
  const p = between(stage, LIP - 1)
  const [tx, tz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
  return {
    x: p.x + tx * ahead - tz * lat,
    y: p.y + up,
    z: p.z + tz * ahead + tx * lat,
    yaw: p.yaw,
    s: LIP - 2,
    p,
  }
}

/** Where fire stands up on both sides as somebody takes off. */
export const pillars: { x: number; y: number; z: number; size: number }[] = []

/** An arrow of lamps that points up, for anybody who is still in doubt. */
function upward(b: Bag, far: boolean, x: number, y: number, z: number) {
  b.kind = KIND.plain
  ;['#ffc42e', '#ff8a2e', '#ff4a30'].forEach((tone, i) => {
    b.glow = 1
    for (const s of [-1, 1])
      b.tube(
        tone,
        x + s * 2.2,
        y + i * 1.7,
        z,
        0.28,
        x,
        y + 1.5 + i * 1.7,
        z,
        0.28,
        far ? 5 : 12,
      )
    b.glow = 0
  })
}

/** Two terraces on stilts that stand in the sea, full of people. */
export function* terraces(stage: Stage) {
  pillars.length = 0
  for (const side of [-1, 1])
    for (const ahead of [-9, 1.5]) {
      const lat = side * 12.8
      const { x, z } = beyond(stage, ahead, lat)
      const y = between(stage, LIP + ahead - 1).y + 1.2
      pillars.push({ x, y, z, size: 2.6 })
      stage.stand({ ...beyond(stage, ahead, lat), y }, (b, far) => {
        // The burner that it comes out of, on a leg of its own.
        b.kind = KIND.metal
        b.tube('#39424f', 0, -8, 0, 0.4, 0, -0.6, 0, 0.5, far ? 7 : 14)
        b.tube(C.yellow, 0, -0.6, 0, 0.7, 0, -0.1, 0, 1.05, far ? 8 : 20)
        b.tube('#20262f', 0, -0.1, 0, 1.05, 0, 0.15, 0, 0.9, far ? 8 : 20)
        b.kind = KIND.plain
      })
    }
  for (const side of [-1, 1]) {
    // The rocket goes up on the right, so there they stand farther out.
    const at = beyond(stage, 25, side < 0 ? -20 : 25, 6.6)
    const site = { ...at, yaw: at.yaw + side * 0.62 }
    stage.stand(site, (b, far) => {
      b.kind = KIND.steel
      const deep = -at.y - 7
      for (const [x, z] of [
        [-5.4, -2.6],
        [5.4, -2.6],
        [-5.4, 2.6],
        [5.4, 2.6],
      ]) {
        b.tube('#f4f6f8', x * 1.5, deep, z * 2.2, 0.5, x, -0.6, z, 0.36, 12)
        for (const u of [0.25, 0.6])
          b.tube(
            RED,
            x * (1.5 - 0.5 * u),
            deep * (1 - u),
            z * (2.2 - 1.2 * u),
            0.2,
            -x * (1.5 - 0.5 * (u + 0.3)),
            deep * (1 - u - 0.3),
            z * (2.2 - 1.2 * (u + 0.3)),
            0.2,
            7,
          )
      }
      b.kind = KIND.planks
      b.box('#d8b07a', 0, -0.2, 0, 13.6, 0.4, 7.2)
      b.box('#c99d64', 0, 0.35, 0.8, 13.4, 0.7, 5)
      b.box('#c99d64', 0, 1.2, -1.9, 13.4, 1, 3.2)
      b.kind = KIND.gloss
      b.box(C.orange, 0, -0.3, 3.66, 13.8, 0.7, 0.2)
      b.box(C.teal, 0, -0.72, 3.62, 13.8, 0.2, 0.16)
      // The rail, with a cloth of stripes on it.
      b.kind = KIND.steel
      b.tube('#dfe5ea', -6.7, 1.15, 3.5, 0.07, 6.7, 1.15, 3.5, 0.07, 8)
      for (let i = 0; i <= 6; i++)
        b.tube(
          '#dfe5ea',
          -6.7 + i * 2.23,
          0,
          3.5,
          0.06,
          -6.7 + i * 2.23,
          1.15,
          3.5,
          0.06,
          6,
        )
      b.kind = KIND.fabric
      for (let i = 0; i < 12; i++)
        b.box(
          i % 2 ? '#fffaf0' : side < 0 ? '#e5382f' : '#2f7fd0',
          -6.14 + i * 1.116,
          0.6,
          3.6,
          1.1,
          0.8,
          0.05,
        )
      b.kind = KIND.plain
      upward(b, far, 0, 3.6, -3.4)
      // Lamps on strings from post to post.
      b.kind = KIND.steel
      for (const s of [-1, 1])
        b.tube('#f4f6f8', s * 6.6, 0, -3.3, 0.12, s * 6.6, 7, -3.3, 0.1, 8)
      b.kind = KIND.plain
      for (let i = 0; i < 15; i++) {
        const u = i / 14
        const y = 7 - 5 * u * (1 - u)
        b.glow = 1
        ball(
          b,
          ['#fff3c8', '#ff6a5a', '#7fe0a0', '#7fd6ff'][i % 4],
          -6.6 + 13.2 * u,
          y,
          -3.3,
          0.17,
          0.2,
          far ? 5 : 10,
          far ? 3 : 7,
        )
        b.glow = 0
      }
      const many = far ? 5 : 9
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < many; i++) {
          const k = i + row * 11 + (side > 0 ? 40 : 0)
          b.cheer = 0.5 + 0.5 * hash(k)
          b.phase = hash(k * 1.7)
          person(b, k * 3 + 1, {
            x: -5.6 + (i * 11.2) / (many - 1) + (hash(k) - 0.5) * 0.5,
            y: row ? 1.7 : 0.7,
            z: row ? -1.6 : 1.8,
            turn: Math.PI,
          })
        }
      b.cheer = 0
      b.phase = 0
    })
    stage.lamp({ ...site, y: site.y + 5 }, '#ffd9a0', 17, 1.6, 0)
    yield 'terrace'
  }
}

/** One arm, from its post at the origin along x, `s` metres to that side. */
function arm(b: Bag, far: boolean, s: number) {
  const from = b.pos.length
  truss(b, far, 0.4, 10.6, 1.3, 1.5, 0, 0, RED)
  b.rework(from, (v) => v.set(v.z * s, v.y, v.x))
  b.kind = KIND.gloss
  for (let i = 0; i < 8; i++)
    b.box(
      i % 2 ? '#262b34' : C.yellow,
      s * (1 + i * 1.24),
      -0.95,
      0,
      1.25,
      0.34,
      1.7,
    )
  // A hand of two fingers, padded so that nobody gets a scratch.
  b.kind = KIND.metal
  b.box('#5b6675', s * 11, 0, 0, 1, 2.2, 2)
  for (const z of [-0.8, 0.8]) {
    b.kind = KIND.gloss
    b.box('#c9d3de', s * 12, 0.5 * z, z, 1.7, 0.5, 0.5, { z: s * z * 0.4 })
    b.kind = KIND.rubber
    ball(b, '#262b34', s * 12.8, 0.7 * z, z, 0.46, 0.46, far ? 8 : 16, 10)
  }
  b.kind = KIND.rubber
  // The hose that has filled the tank until now.
  pipe(
    b,
    '#ffb01f',
    [
      [0, 1.2, 0.9],
      [s * 3, 0.5, 1.1],
      [s * 6, 1.1, 1],
      [s * 9, 0.4, 1.1],
      [s * 11, 0.9, 0.9],
    ],
    0.17,
    far ? 5 : 10,
  )
  b.kind = KIND.plain
  b.glow = 1
  for (let i = 0; i < 6; i++)
    ball(
      b,
      i % 2 ? '#fff3c8' : '#ff4a30',
      s * (1.6 + i * 1.8),
      0.96,
      0,
      0.16,
      0.18,
      10,
      7,
    )
  b.glow = 0
}

/** The two arms: closed as long as nobody comes, then out of the way. */
export function arms(stage: Stage, phone: boolean): Show {
  const at = beyond(stage, 7, 0, 5.2)
  const wide = 15.4
  const a = actor(
    (far) => {
      const root = joint(null, 0, 0, 0)
      for (const s of [-1, 1]) {
        joint(root, s * wide, 0, 0, (b) => {
          // A post that stands beside the wall of the ramp, with its joint.
          b.kind = KIND.steel
          b.tube('#c9d1da', 0, -17, 0, 0.7, 0, 3.4, 0, 0.56, far ? 8 : 20)
          b.kind = KIND.gloss
          b.tube(C.yellow, 0, -1.5, 0, 1.05, 0, 1.5, 0, 1.05, far ? 8 : 22)
          b.kind = KIND.plain
          b.glow = 1
          ball(b, '#ff4636', 0, 3.8, 0, 0.42, 0.5, 14, 9)
          b.glow = 0
        })
        joint(root, s * wide, 0, 0, (b) => arm(b, far, -s)).name =
          s < 0 ? 'left' : 'right'
      }
      return root
    },
    phone,
    20,
  )
  a.at.set(at.x, at.y, at.z)
  a.reach = 260
  const { root } = a.rig
  root.position.copy(a.at)
  root.rotation.y = -at.yaw
  const [left, right] = [part(root, 'left'), part(root, 'right')]
  let open = 0
  let last = 0
  return {
    a,
    play(f) {
      a.live = true
      const dt = Math.min(0.1, Math.max(0, f.t - last))
      last = f.t
      // They let go at once, and come back when nobody hurries them.
      const want = crowdedLip.near > 0.2 ? 1 : 0
      open +=
        Math.sign(want - open) *
        Math.min(Math.abs(want - open), dt * (want ? 1.25 : 0.3))
      const u = ease(0, 1, open)
      // It swings a little too far, and back.
      const turn = u * 1.75 + Math.sin(Math.min(1, open) * Math.PI) * 0.12
      left.rotation.y = turn
      right.rotation.y = -turn
      left.rotation.z = u * 0.12
      right.rotation.z = -u * 0.12
    },
  }
}
