import * as T from 'three'
import { JET_LANE, SEGUNDO } from '../../../../gp/courses/segundo'
import type { GpHazardPose } from '../../../../gp/types'
import { type Actor, actor, type Cast, castRoles, part, type Role } from '../../cast'
import { clamp, ease } from '../../mesh'
import type { Stage } from '../../stage'
import type { Frame } from '../../theme'
import { SHED } from './airfield'
import { FIELD } from './ground'
import { hangarLine } from './jumbo'
import { FLEET, jet } from './planes'

const HZ = 60

/**
 * The departures. While a jet can touch karts its place comes from the race.
 * Before that it rolls out of its hangar; afterwards it climbs into the haze.
 */
function departures(stage: Stage, phone: boolean) {
  const { track } = stage
  const { seat } = hangarLine(stage)
  const defs = track.hazards.filter((h) => h.look?.startsWith('jet'))
  const planes = new Map(
    defs.map((d, i) => {
      const a = actor(jet(FLEET[i % FLEET.length]), phone, 24)
      return [d.id, { a, d, run: 0, last: new T.Vector3(), yaw: 0, up: 0 }]
    }),
  )
  const pose = (p: GpHazardPose, f: Frame) => {
    const one = planes.get(p.id)
    if (!one) return
    const { a, d } = one
    const root = a.rig.root
    const body = part(root, 'body')
    const side = (d.sway?.[0][1] ?? 1) < 0 ? -1 : 1
    const period = d.periodTicks
    const phase =
      (((f.tick - Math.round((d.delay ?? 0) * HZ)) % period) + period) % period
    // A gentler class has slower jets. The first sight of one tells which.
    const usual = Math.round(((d.s1! - d.s) / d.speed!) * HZ)
    if (p.active && phase < period - usual - 2)
      one.run = Math.round(usual / 0.8)
    const start = period - (one.run || usual)
    root.rotation.order = 'YXZ'
    let pitch = 0
    let roll = 0
    let wheels = 1
    a.live = true
    if (p.active) {
      const turn = ease(d.s, d.s + 40, p.s)
      root.position.set(p.x, p.y, p.z)
      root.rotation.y = -(p.yaw - side * 0.42 * (1 - turn))
      pitch =
        0.2 * ease(596, 636, p.s) -
        0.1 * ease(680, 740, p.s) +
        0.08 * ease(770, 800, p.s)
      // It leans into the bend with the karts below it.
      roll = 0.3 * ease(664, 700, p.s) * (1 - ease(776, 806, p.s))
      wheels = 1 - ease(668, 700, p.s)
      one.last.copy(root.position)
      one.yaw = p.yaw
    } else if (phase >= start - 1.9 * HZ) {
      const v = clamp((start - phase) / (1.9 * HZ), 0, 1)
      const at = seat(d.s - 5 * v, side * (40 + 40 * v), FIELD + 0.2 - 25)
      root.position.set(at.x, at.y, at.z)
      root.rotation.y = -(at.yaw - side * (0.42 + 1.1 * ease(0, 0.8, v)))
    } else if (phase < 2.5 * HZ && one.last.lengthSq()) {
      const t = phase / HZ
      const far = 25 * t + 16 * t * t
      root.position.set(
        one.last.x + Math.sin(one.yaw + 0.16 * t) * far,
        one.last.y + 8 * t + 7 * t * t,
        one.last.z - Math.cos(one.yaw + 0.16 * t) * far,
      )
      root.rotation.y = -(one.yaw + 0.2 * t)
      pitch = 0.28
      roll = -0.2 * t
      wheels = 0
    } else {
      a.live = false
      return
    }
    root.rotation.x = 0
    root.rotation.z = 0
    body.rotation.set(pitch, 0, roll)
    // Turn about the middle of the hull, not about its wheels.
    body.position.set(0, 0, 0)
    const gear = part(root, 'gear')
    gear.visible = wheels > 0.02
    gear.scale.set(1, Math.max(0.02, wheels), 1)
    gear.position.y = 5.6 * (1 - wheels)
    for (let i = 0; i < 4; i++) {
      const prop = root.getObjectByName(`prop${i}`)
      if (prop) prop.rotation.z = f.t * (22 + i)
    }
    part(root, 'beacon').visible = (f.t * 1.3 + p.id * 0.37) % 1 < 0.45
    a.at.copy(root.position)
    a.at.y += 7
  }
  return { actors: [...planes.values()].map((o) => o.a), pose, ids: planes }
}

const roles: Record<string, Role> = {}

export function cast(stage: Stage, phone: boolean): Cast {
  const jets = departures(stage, phone)
  const idle: Actor[] = [...jets.actors]
  const base = castRoles(stage.track, phone, roles, {
    actors: idle,
    play() {},
  })
  return {
    ...base,
    pose(p, n, f) {
      if (jets.ids.has(p.id)) jets.pose(p, f)
      else base.pose(p, n, f)
    },
  }
}

void JET_LANE
void SEGUNDO
void SHED
