import type * as T from 'three'
import { STROKE_TURN } from '../../gp/mobs'
import type { GpHazardPose } from '../../gp/types'
import { part, type Role } from './cast'
import { joint } from './rig'
import type { Frame } from './theme'

/**
 * Plain flippers and bumpers. They light up when somebody runs into them. A
 * course may colour them, or take the way they move and bring its own shapes.
 */

export type PinballColors = { body: string; trim: string; light: string }

const RED: PinballColors = {
  body: '#e5382f',
  trim: '#fff3dc',
  light: '#ffd24a',
}

/**
 * How far a flipper that waits for somebody has swung, 0 to 1, by the time
 * since it was touched. One that beats by the clock turns by itself.
 */
const stroke = (hit: number) => {
  const u = 1 - hit
  return hit <= 0 ? 0 : Math.min(1, u / 0.16) * Math.min(1, hit / 0.45)
}

/**
 * Swings a flipper of your own for whoever touches it. Call it in `play`, with
 * the length that its hazard has.
 */
export function swingFlipper(
  o: T.Object3D,
  p: GpHazardPose,
  f: Frame,
  len: number,
) {
  const hit = f.struck?.(p.id) ?? 0
  // It kicks up a little on every hit.
  o.position.y = p.y + hit * 0.14
  if (!p.waits) return
  const by = -(p.side ?? -1) * STROKE_TURN * stroke(hit)
  if (!by) return
  const half = len / 2
  const yaw = p.yaw - by
  o.position.x += (Math.sin(yaw) - Math.sin(p.yaw)) * half
  o.position.z -= (Math.cos(yaw) - Math.cos(p.yaw)) * half
  o.rotateY(by)
}

/** Lies along the way that its hazard turns: from the pin at -z to the tip. */
export function flipperRole(
  len = 5.5,
  { body, trim }: PinballColors = RED,
): Role {
  return {
    radius: len,
    always: true,
    make(far) {
      const sides = far ? 7 : 12
      return joint(null, 0, 0, 0, (b) => {
        const pin = len / 2
        for (const [y, c, r] of [
          [0.2, trim, 0.62],
          [0.42, body, 0.7],
          [1.12, trim, 0.62],
        ] as const) {
          b.tube(c, 0, y, pin - 0.45, r, 0, y + 0.22, pin - 0.45, r, sides)
        }
        for (const x of [-1, 1])
          b.tube(
            body,
            x * 0.28,
            0.72,
            pin - 0.45,
            0.34,
            0,
            0.72,
            0.45 - pin,
            0.3,
            6,
          )
        b.tube(trim, 0, 0.98, pin - 0.6, 0.2, 0, 0.94, 0.7 - pin, 0.12, 6)
        b.lump(trim, 0, 0.72, 0.45 - pin, 0.42, 0.42, 0.42, 3, 1)
      })
    },
    play: (o, p, f) => swingFlipper(o, p, f, len),
  }
}

export function bumperRole(
  r = 1.3,
  { body, trim, light }: PinballColors = RED,
): Role {
  return {
    radius: r * 2.2,
    always: true,
    make(far) {
      const sides = far ? 10 : 20
      const root = joint(null, 0, 0, 0, (b) => {
        b.tube(trim, 0, 0, 0, r * 0.9, 0, 0.35, 0, r * 0.9, sides)
        b.tube('#2a3040', 0, 0.35, 0, r * 0.78, 0, 1.3, 0, r * 0.78, sides)
      })
      joint(root, 0, 0, 0, (b) => {
        b.glow = 0.5
        b.tube(light, 0, 0.55, 0, r * 1.02, 0, 0.85, 0, r * 1.02, sides)
        b.glow = 0
      }).name = 'ring'
      joint(root, 0, 1.3, 0, (b) => {
        b.tube(body, 0, 0, 0, r * 1.12, 0, 0.28, 0, r * 1.05, sides)
        b.tube(trim, 0, 0.28, 0, r * 1.05, 0, 0.5, 0, r * 0.45, sides)
        b.glow = 0.7
        b.lump(light, 0, 0.5, 0, r * 0.4, r * 0.24, r * 0.4, 5, 1)
        b.glow = 0
      }).name = 'cap'
      return root
    },
    play(o, p, f) {
      const hit = f.struck?.(p.id) ?? 0
      const beat = 1 + Math.sin(f.t * 5 + p.id) * 0.02
      part(o, 'ring').scale.set(beat + hit * 0.45, 1, beat + hit * 0.45)
      part(o, 'cap').position.y = 1.3 - Math.sin(hit * Math.PI) * 0.35
      const wide: T.Vector3 = part(o, 'cap').scale
      wide.setScalar(beat + hit * 0.16)
    },
  }
}
