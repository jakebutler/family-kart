import * as T from 'three'
import { worldPoses } from '../../gp/rides/mag'
import type { GpClass, GpHazardPose, GpTrack } from '../../gp/types'
import { Doll, isClay } from './doll'
import { pen, withFine } from './mesh'
import { Rig } from './rig'
import { CAST_REACH } from './shadow'
import { rush, type Steps } from './steps'
import type { Frame } from './theme'

/** A model that moves, in one draw call. */
export type Actor = {
  rig: Rig | Doll
  /** Where it is, for leaving it out of view. */
  at: T.Vector3
  radius: number
  live: boolean
  /** Metres beyond which it is left out. Otherwise the fog decides. */
  reach?: number
  /** Its shadow falls where nobody sees it, or is that of its plain model. */
  pale?: 'none' | 'plain'
  /** Metres from its middle within which it is drawn in full. Else as all. */
  fine?: number
  /** Left out when its middle is this close to the lens, which it would fill. */
  lens?: number
}

export type Cast = {
  actors: Actor[]
  /** `nth` counts the hazards of one kind and look, from 0. */
  pose(p: GpHazardPose, nth: number, f: Frame): void
  /** Things that move by themselves. Set `live` and place them here. */
  idle?(f: Frame): void
}

/** How round the version for afar is, as a share of the one near by. */
export const AFAR = 0.34

/** Two versions of one model, posed together. */
export function actor(
  make: (far: boolean) => T.Group,
  phone: boolean,
  radius: number,
): Actor {
  return rush(actorSteps(make, phone, radius))
}

/** The same with pauses, for courses that build without a jolt. */
export function* actorSteps(
  make: (far: boolean) => T.Group,
  phone: boolean,
  radius: number,
  name = 'actor',
): Steps<Actor> {
  const near = make(phone)
  yield name
  const models = [near]
  if (!phone) {
    models.push(withFine(pen.fine * AFAR, () => make(true)))
    yield name
  }
  // Clay has a shader of its own, for fur and lacquer.
  const rig = isClay(near) ? new Doll(near, models) : new Rig(near, models)
  return { rig, at: new T.Vector3(), radius, live: false }
}

export const part = (o: T.Object3D, name: string) => o.getObjectByName(name)!

/** Puts a model where its hazard is, facing the way of the road. */
export function put(o: T.Object3D, p: GpHazardPose, turn = 0) {
  o.position.set(p.x, p.y, p.z)
  // On a loop or in a pipe it stands on the road, whatever way that points.
  if (p.roll !== undefined) {
    o.rotation.set(p.pitch ?? 0, -p.yaw, p.roll, 'YXZ')
    o.rotateY(turn)
  } else o.rotation.set(0, -p.yaw + turn, 0)
}

export type Role = {
  make: (far: boolean) => T.Group
  /** Metres from its middle to its furthest part. */
  radius: number
  /** Show it even when it neither warns nor hits. */
  always?: boolean
  /** Metres beyond which it is left out, for small things and hidden ones. */
  reach?: number
  /** Metres from the lens at which a big one that passes is left out. */
  lens?: number
  /** Moves its joints. It already stands where the hazard is. */
  play?(o: T.Object3D, p: GpHazardPose, f: Frame, memory: Memory): void
}
/** Kept for each actor between frames, for steps and wheels that turn. */
export type Memory = {
  x: number
  z: number
  /** Metres travelled. */
  far: number
  /** Free for the role's own use. */
  a: number
  b: number
}

/**
 * The simple way to stage hazards: one role for each look (or kind). Every
 * hazard gets a model of its own.
 */
export function castRoles(...args: Parameters<typeof castSteps>): Cast {
  return rush(castSteps(...args))
}

/**
 * The same with a pause after each model. Use this one: `cast` may be a
 * generator, and then `return yield* castSteps(track, phone, roles)`.
 */
export function* castSteps(
  track: GpTrack,
  phone: boolean,
  roles: Record<string, Role>,
  idle?: { actors: Actor[]; play(f: Frame): void },
): Steps<Cast> {
  const roleOf = (h: { look?: string; kind: string }) =>
    roles[h.look || h.kind] ? h.look || h.kind : ''
  const mine = new Map<number, { a: Actor; role: Role; m: Memory }>()
  for (const h of track.hazards) {
    const role = roles[roleOf(h)]
    if (!role) continue
    mine.set(h.id, {
      a: {
        ...(yield* actorSteps(role.make, phone, role.radius, roleOf(h))),
        reach: role.reach,
        lens: role.lens,
      },
      role,
      m: { x: 0, z: 0, far: 0, a: 0, b: 0 },
    })
  }
  return {
    actors: [...[...mine.values()].map((v) => v.a), ...(idle?.actors ?? [])],
    pose(p, _nth, f) {
      const one = mine.get(p.id)
      if (!one) return
      const { a, role, m } = one
      a.live = !!role.always || p.active || p.cue
      if (!a.live) return
      put(a.rig.root, p)
      const step = Math.hypot(p.x - m.x, p.z - m.z)
      if (step < 6) m.far += step
      m.x = p.x
      m.z = p.z
      role.play?.(a.rig.root, p, f, m)
      a.at.copy(a.rig.root.position)
    },
    idle: idle?.play,
  }
}

/** Runs a course's cast: poses it once a frame, then shows it to each camera. */
const ahead = new T.Vector3()
const off = new T.Vector3()

/**
 * Whether something big stands between the lens and the kart it follows, some
 * seven metres ahead. It would fill the picture, so this view goes without it.
 * What is very big, such as a dragon along the road, is never left out.
 */
export function inTheWay(
  a: { at: T.Vector3; radius: number },
  lens: T.Vector3,
  facing: T.Vector3,
) {
  if (a.radius > 4.5) return false
  const depth = off.subVectors(a.at, lens).dot(facing)
  if (depth < -a.radius || depth > 6) return false
  const aside = Math.sqrt(Math.max(0, off.lengthSq() - depth * depth))
  return a.radius > 0.35 * depth && aside < a.radius * 0.8
}

export function stageCast(track: GpTrack, cast: Cast) {
  const root = new T.Group()
  root.matrixAutoUpdate = false
  for (const a of cast.actors) a.rig.addTo(root)
  const ball = new T.Sphere()
  const count = new Map<string, number>()
  return {
    root,
    /** Returns the poses, so that effects need not ask again. */
    update(f: Frame, klass: GpClass) {
      const poses = worldPoses(track, f.tick, f.on, f.lap, klass)
      for (const a of cast.actors) a.live = false
      cast.idle?.(f)
      count.clear()
      for (const p of poses) {
        const key = p.look || p.kind
        const nth = count.get(key) ?? 0
        count.set(key, nth + 1)
        cast.pose(p, nth, f)
      }
      for (const a of cast.actors) if (a.live) a.rig.pose()
      return poses
    },
    /** Shows what is near this camera, distant actors in less detail. */
    view(
      cam: T.PerspectiveCamera,
      frustum: T.Frustum,
      fogFar: number,
      detail: number,
      /** Less than 1 in a small picture, where `fine` ends sooner. */
      share = 1,
      /** Heights between which things are seen. */
      [low, high]: readonly number[] = [-Infinity, Infinity],
      /** One of many panes: plain models cast the shadows, and fur is thinner. */
      small = false,
    ) {
      cam.getWorldDirection(ahead)
      for (const a of cast.actors) {
        const d = a.at.distanceTo(cam.position) - a.radius
        ball.center.copy(a.at)
        ball.radius = a.radius
        const far = Math.min(fogFar, a.reach ?? fogFar)
        const show =
          a.live &&
          a.at.y > low &&
          a.at.y < high &&
          d < far &&
          (a.lens === undefined
            ? !inTheWay(a, cam.position, ahead)
            : d + a.radius > a.lens) &&
          frustum.intersectsSphere(ball)
        const full = a.fine ? d + a.radius < a.fine * share : d < detail
        const level = !show ? -1 : full || a.rig.meshes.length < 2 ? 0 : 1
        const casts = d < CAST_REACH && !a.pale
        const plain = a.pale === 'plain' || (small && casts)
        if (a.rig instanceof Rig) a.rig.show(level, casts, plain)
        else a.rig.show(level, casts, small ? 4 : 12, plain)
      }
    },
  }
}
