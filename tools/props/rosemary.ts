import type { Bag } from '../../packages/view/gp/mesh'
import type { GpHazardPose } from '../../packages/gp/types'
import { actor, type Role } from '../../packages/view/gp/cast'
import type { Frame } from '../../packages/view/gp/theme'
import { PARK, SHOW } from '../../packages/view/gp/themes/rosemary/cast-park'
import { HOME } from '../../packages/view/gp/themes/rosemary/cast-home'
import { TOWN } from '../../packages/view/gp/themes/rosemary/cast-town'
import { WILD } from '../../packages/view/gp/themes/rosemary/cast-wild'
import * as wild from '../../packages/view/gp/themes/rosemary/jungle'
import type { Model } from '../../packages/view/gp/stamps'
import type { Props } from '../gp-props'

const ROLES: Record<string, Role> = { ...HOME, ...TOWN, ...PARK, ...WILD }

/** Every hazard on its own, in the middle of what it does. */
const cast = Object.fromEntries(
  Object.entries(ROLES).map(([name, role]) => [
    name,
    (_b: unknown, far: boolean) => {
      const { rig } = actor(role.make, far, role.radius)
      const p = {
        id: 0,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        ground: 0,
        active: true,
        cue: false,
        u: 0.4,
        warn: 1,
        phase: 0.4,
        turn: 0.6,
        vLat: 0,
        vAlong: 0,
        lateral: 0,
        s: 0,
        height: 2,
        power: 1,
      } as unknown as GpHazardPose
      const m = { x: 0, z: 0, far: 1.3, a: 0, b: 0 }
      const f: Frame = { tick: 60, t: 1.1, dt: 0.016, lap: 1, on: true }
      for (let i = 0; i < 60; i++)
        role.play?.(rig.root, p, { ...f, t: 0.1 + i / 60 }, m)
      rig.root.position.set(0, 0, 0)
      return rig
    },
  ]),
)

const stands = Object.fromEntries(
  Object.entries(SHOW).map(([name, { make, play }]) => [
    name,
    (_b: unknown, far: boolean) => {
      const { rig } = actor(make, far, 5)
      play?.(rig.root, { tick: 60, t: 1.1, dt: 0.016, lap: 1, on: true })
      return rig
    },
  ]),
)

/** Plants of the little world, one metre tall here. */
const grown = Object.fromEntries(
  Object.entries({ ...wild, blade: wild.BLADES[1] })
    .filter(([, m]) => !!(m as Model).draw)
    .map(([name, m]) => [
      name.toLowerCase(),
      (b: Bag, far: boolean) => (m as Model).draw(b, far ? 2 : 0),
    ]),
)

export const PROPS: Props = { ...cast, ...stands, ...grown }
