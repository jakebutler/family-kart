import * as T from 'three'
import { partDetail } from '../geometry'
import { type Clay, limb, type Rib } from './clay'
import { MAT } from './mats'
import { boat } from './karts/boat'
import { cable } from './karts/cable'
import { comet } from './karts/comet'
import { cooler } from './karts/cooler'
import { crate } from './karts/crate'
import { jet } from './karts/jet'
import type { Ride } from './karts/kind'
import { leafy } from './karts/leafy'
import { log } from './karts/log'
import { plane } from './karts/plane'
import { rock } from './karts/rock'

export type { Ride }

/** Paint that shines by itself, for lamps and flames. */
export const glow = (c: string, k = 1.8) => new T.Color(c).multiplyScalar(k)

export const RIDES: Ride[] = [
  comet,
  jet,
  rock,
  leafy,
  log,
  crate,
  cable,
  boat,
  plane,
  cooler,
]

/** Half the width of a steering wheel. */
const HELM = 0.225
/**
 * A steering wheel on its column. What it returns turns about its own y axis,
 * which points at the driver; -z is its top.
 */
export function helm(tub: T.Object3D, aside: number, ring = '#20253a') {
  const tilt = 1.05
  const column = limb(tub, aside, 0.955, -0.44, (c) => {
    c.as(MAT.metal, 0.35).rod(
      '#77819a',
      [0, -0.02, -0.03],
      [0, -0.25, -0.24],
      0.032,
      0.036,
    )
    c.as(MAT.rubber, 0.2).ball('#1b1e29', 0, -0.13, -0.13, 0.044)
  })
  const mount = limb(column, 0, 0, 0)
  mount.rotation.x = tilt
  const wheel = limb(mount, 0, 0, 0, (c) => {
    const grip = c.as(MAT.leather, 0.35)
    grip.hoop(ring, 0, 0, 0, HELM, 0.032)
    // Where the hands go it is bound with thicker leather, stitched inside.
    for (const s of [1, -1])
      for (const k of [0, 1])
        grip.hoop(
          k ? '#c23a2e' : ring,
          0,
          0,
          0,
          HELM,
          k ? 0.0345 : 0.037,
          { y: s * 1.62 - 0.5 + (s < 0 ? 0 : 0) - (k ? 0.02 : 0) + Math.PI },
          k ? 0.05 : 1,
        )
    const metal = c.as(MAT.metal, 0.75)
    for (const a of [Math.PI, Math.PI / 2, -Math.PI / 2])
      metal
        .at(0, -0.012, 0, { y: a })
        .soft('#aeb8c8', 0, 0, -HELM * 0.52, 0.055, 0.016, HELM * 0.95, 0.006)
    c.as(MAT.rubber, 0.4).lathe('#1b1e29', 0, -0.025, 0, [
      [0.062, 0],
      [0.066, 0.02],
      [0.055, 0.04],
      [0, 0.046],
    ])
    c.as(MAT.paint, 0.9, 0, 0.5).lathe('#ffc93a', 0, 0.012, 0, [
      [0.034, 0],
      [0.032, 0.012],
      [0, 0.017],
    ])
  })
  wheel.userData.r = HELM
  return wheel
}

/** Flames from the exhausts. */
export function flames(c: Clay, [x, , , hue]: Ride['jets']) {
  const outer = glow(hue, 1.9)
  const core = glow('#ffffd8', 2)
  const one = (p: Clay) => {
    p.skin(
      outer,
      [
        [x, 0, -0.04, 0.1],
        [x, 0, 0.16, 0.155],
        [x, 0, 0.46, 0.09],
        [x, 0, 0.86, 0],
      ],
      { steps: 5, sides: 9 },
    )
    p.skin(
      core,
      [
        [x, 0, 0.0, 0.07],
        [x, 0, 0.3, 0.09],
        [x, 0, 1.0, 0],
      ],
      { steps: 3, sides: 6 },
    )
  }
  if (x) c.both(one)
  else one(c)
}
