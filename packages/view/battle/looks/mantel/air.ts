import type { BattleState } from '../../../../battle'
import { times } from '../../../gp/effects'
import { hash } from '../../../gp/mesh'
import { puff, SPRAY } from '../../../gp/motes'
import { MOTE, type MoteSpec } from '../../../gp/particles'
import type { ThemeFx } from '../../../gp/theme'
import type { ArenaFx } from '../../site'
import { townOf } from './globe'
import type { V3 } from './kit'
import { bender } from './rim'
import { fallsAt } from './snoqualmie'
import { trace } from './toys'

/** Smoke, steam, spray and sparks in and around the globes. */

const TAU = Math.PI * 2
const some = (size = 1) => (Math.random() - 0.5) * 2 * size

const CHUFF: MoteSpec = {
  ...puff('#f3f5fa', 0.36, 2.2, 0.62),
  grow: 2.1,
  fall: -0.5,
  drag: 1.4,
}
const STEAM: MoteSpec = {
  ...puff('#f4f8ff', 0.4, 1.5, 0.3),
  grow: 1.5,
  fall: -0.6,
  drag: 1,
}
const MIST: MoteSpec = {
  ...puff('#eef7ff', 0.8, 2.4, 0.26),
  grow: 1.3,
  fall: -0.1,
  drag: 0.9,
}
const ICY: MoteSpec = { ...SPRAY, color: '#dff4ff', size: 0.09, life: 1 }
const STAR = (color: string): MoteSpec => ({
  kind: MOTE.ember,
  color,
  size: 0.1,
  life: 0.9,
  fall: 1.2,
  drag: 1.1,
})

/** Smoke from chimneys: where each one stands, by its globe. */
export const chimneys: { room: number; at: V3 }[] = []

export function mantelFx(kit: ArenaFx): ThemeFx {
  const { site, motes, caps } = kit
  const { def } = site
  const phone = !caps.film
  const less = phone ? 0.4 : 1
  const stars = def.portals.map((p) => [STAR(p.color), STAR('#ffffff')])
  const falls = def.rooms.flatMap((room, i) =>
    townOf(room, i) === 'snoqualmie'
      ? [{ i, at: bender(site, i, fallsAt(site, i)) }]
      : [],
  )
  const veils = def.flaps.filter((f) => f.look === 'veil')
  const geysers = def.springs
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.look === 'geyser')
  return {
    ambient(karts, { dt, t }) {
      // Only what somebody is near enough to see.
      const seen = def.rooms.map((room) =>
        karts.some((k) => Math.hypot(k.x - room.x, k.z - room.z) < room.r + 3),
      )
      for (const [i, p] of def.portals.entries()) {
        if (!seen[p.room] && !seen[def.portals[p.to].room]) continue
        const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)]
        const spring = p.h - p.w / 2
        for (let n = times(7 * less, dt); n > 0; n--) {
          // Sparks run up the wreath and drift out into the room.
          const a = Math.random() * Math.PI
          const x = Math.cos(a) * (p.w / 2)
          const y =
            Math.random() < 0.5
              ? Math.random() * spring
              : spring + Math.sin(a) * (p.w / 2)
          motes.add(
            stars[i][Math.random() < 0.3 ? 1 : 0],
            p.x + c * x,
            p.y + y,
            p.z + s * x,
            s * (0.6 + Math.random()) + some(0.3),
            0.5 + some(0.4),
            -c * (0.6 + Math.random()) + some(0.3),
            0.5 + Math.random() * 0.7,
          )
        }
      }
      // Whoever has just gone through leaves a storm of stars on both sides.
      for (const r of trace.rush) {
        const p = def.portals[r.portal]
        const power = Math.max(0, 1 - r.t / 0.7)
        if (!p || !power) continue
        const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)]
        for (let n = times(190 * power * less, dt); n > 0; n--) {
          const a = Math.random() * TAU
          const d = Math.sqrt(Math.random()) * p.w * 0.46
          const out = 5 + Math.random() * 11 * power
          motes.add(
            stars[r.portal][n % 3 ? 0 : 1],
            p.x + c * Math.cos(a) * d,
            p.y + p.h * 0.5 + Math.sin(a) * d * 0.7,
            p.z + s * Math.cos(a) * d,
            s * out + c * Math.cos(a) * 3,
            Math.sin(a) * 3 + 1,
            -c * out + s * Math.cos(a) * 3,
            0.8 + Math.random() * 1.2,
          )
        }
        kit.flare(
          p.x + s * 1.5,
          p.y + 2,
          p.z - c * 1.5,
          p.color,
          13,
          power * 1.4,
        )
      }
      for (const { i, at } of falls) {
        if (!seen[i]) continue
        for (let n = times(16 * less, dt); n > 0; n--) {
          const [x, y, z] = at(some(2.2), 0.3 + Math.random() * 0.6, 0.7)
          const room = def.rooms[i]
          motes.add(
            MIST,
            x,
            y,
            z,
            (room.x - x) * 0.04,
            0.5,
            (room.z - z) * 0.04,
          )
        }
      }
      for (const f of veils) {
        if (!karts.some((k) => Math.hypot(k.x - f.x, k.z - f.z) < 40)) continue
        const [c, s] = [Math.cos(f.yaw), Math.sin(f.yaw)]
        for (let n = times(20 * less, dt); n > 0; n--) {
          const x = some(f.w / 2)
          motes.add(
            ICY,
            f.x + c * x,
            f.y + 0.1,
            f.z + s * x,
            some(1.1),
            1.2 + Math.random() * 1.6,
            some(1.1),
          )
        }
        for (let n = times(5 * less, dt); n > 0; n--) {
          const x = some(f.w / 2)
          motes.add(
            MIST,
            f.x + c * x,
            f.y + 0.2,
            f.z + s * x + 0.3,
            some(0.4),
            0.4,
            0.5,
            0.7,
          )
        }
      }
      for (const { p, i } of geysers) {
        const near = karts.some((k) => Math.hypot(k.x - p.x, k.z - p.z) < 60)
        if (!near) continue
        const j = trace.jump.find((e) => e.spring === i)
        // It mutters all the time, and roars under whoever drives onto it.
        const roar = j ? Math.max(0, 1 - j.t / 0.9) : 0
        const mood = Math.max(roar, 0.16 + 0.12 * Math.sin(t * 1.7))
        const up = 3.2 + 12 * mood
        for (let n = times((26 + 150 * roar) * less, dt); n > 0; n--)
          motes.add(
            ICY,
            p.x + some(p.r * 0.4),
            p.y + 0.2,
            p.z + some(p.r * 0.4),
            some(0.6 + roar * 1.4),
            up * (0.6 + Math.random() * 0.5),
            some(0.6 + roar * 1.4),
            0.9 + Math.random(),
          )
        for (let n = times((3.4 + 26 * roar) * less, dt); n > 0; n--)
          motes.add(
            STEAM,
            p.x + some(p.r * 0.5),
            p.y + 0.5 + roar * 2.4 * Math.random(),
            p.z + some(p.r * 0.5),
            some(0.4),
            1 + 5 * mood,
            some(0.4),
            0.5 + 0.8 * mood,
          )
      }
      const { chimney, way } = trace
      def.rooms.forEach((room, i) => {
        if (!seen[i] || townOf(room, i) !== 'snoqualmie') return
        // Four beats to a turn of the wheels.
        const beat = Math.max(0, Math.sin(t * 9))
        for (let n = times((8 + 34 * beat) * less, dt); n > 0; n--)
          motes.add(
            CHUFF,
            chimney.x + some(0.06),
            chimney.y,
            chimney.z + some(0.06),
            Math.sin(way) * 1.6,
            1.7 + beat,
            -Math.cos(way) * 1.6,
            0.6 + 0.6 * Math.random(),
          )
      })
      for (const [n, { room, at }] of chimneys.entries())
        if (seen[room] && !trace.dark[room])
          for (let q = times(3 * less, dt); q > 0; q--)
            motes.add(
              CHUFF,
              ...at,
              0.25 * Math.sin(t * 0.3 + n),
              0.9,
              some(0.12),
              0.6 + 0.5 * hash(n + Math.floor(t)),
            )
    },
  }
}

/** Notes what happened, for the sparks and for things that move. */
export function follow(
  battle: BattleState,
  dt: number,
  events: readonly { kind: string; tick: number; a: number; b: number }[],
  tick: number,
) {
  for (const r of trace.rush) r.t += dt
  for (const r of trace.jump) r.t += dt
  trace.rush = trace.rush.filter((r) => r.t < 1)
  trace.jump = trace.jump.filter((r) => r.t < 3)
  for (const e of events) {
    if (e.tick <= last || e.tick > tick) continue
    if (e.kind === 'portal')
      for (const portal of [e.a, e.b]) trace.rush.push({ portal, t: 0 })
    if (e.kind === 'spring' && e.a >= 0) trace.jump.push({ spring: e.a, t: 0 })
  }
  last = tick
  trace.dark = battle.dark
  trace.shake = battle.shake
}
let last = -1
