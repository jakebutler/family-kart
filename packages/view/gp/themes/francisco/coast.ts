import { JAPANTOWN } from '../../../../gp/courses/francisco'
import { clamp, ease, noise2 } from '../../mesh'
import type { Stage } from '../../stage'
import type { Theme } from '../../theme'

/**
 * Where the town ends and the bay begins. The town lies in the north and west,
 * the tower stands on a cape in the east, and the bridge runs south from it to
 * an island, whose causeway leads back into the fog and home.
 */
const TOWN: readonly (readonly [x: number, z: number])[] = [
  [-700, -900],
  [420, -900],
  [430, -420],
  [372, -330],
  [364, -246],
  [336, -186],
  [296, -172],
  [250, -184],
  [206, -196],
  [150, -178],
  [104, -132],
  [84, -60],
  [66, 20],
  [58, 78],
  [52, 124],
  [6, 146],
  [-90, 168],
  [-260, 230],
  [-700, 420],
]
/** The island at the far end of the bridge, with its lighthouse. */
export const ISLAND = { x: 186, z: 122, r: 40 } as const
/** Middle of the cape on which the tower stands, and its height. */
export const CAPE = { x: 287, z: -245, y: 8.6 } as const

function outside(x: number, z: number) {
  let near = Infinity
  let within = false
  for (let i = 0, j = TOWN.length - 1; i < TOWN.length; j = i++) {
    const [ax, az] = TOWN[j]
    const [bx, bz] = TOWN[i]
    const [dx, dz] = [bx - ax, bz - az]
    const u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
    near = Math.min(near, Math.hypot(x - ax - dx * u, z - az - dz * u))
    if (az > z !== bz > z && x < ax + ((z - az) / dz) * dx) within = !within
  }
  return within ? -near : near
}

/** Metres out in the bay: less than 0 on land. */
export function shore(x: number, z: number) {
  const wave = (noise2(x / 23 + 4, z / 23) - 0.5) * 9
  const isle = Math.hypot(x - ISLAND.x, z - ISLAND.z) - ISLAND.r
  return Math.min(outside(x, z), isle) + wave
}

export const hills: NonNullable<Theme['land']['hills']> = (x, z, out) => {
  const roll = noise2(x / 34 + 3, z / 34 + 9) * 2.6
  const bump = (cx: number, cz: number, wx: number, wz: number) =>
    Math.exp(-(((x - cx) / wx) ** 2 + ((z - cz) / wz) ** 2))
  // Steep streets in the north, the twin hills behind them.
  let y =
    3.4 +
    roll +
    19 * bump(150, -330, 120, 62) +
    30 * bump(40, -400, 90, 80) +
    26 * bump(-150, -240, 80, 110) +
    12 * bump(-150, 60, 70, 90) +
    Math.min(12, out * 0.05)
  const cape = Math.hypot(x - CAPE.x, z - CAPE.z)
  y += (CAPE.y - y) * (1 - ease(46, 92, cape))
  const isle = Math.hypot(x - ISLAND.x, z - ISLAND.z)
  if (isle < 90)
    y = 2.6 + 15 * Math.exp(-((isle / 24) ** 2)) + noise2(x / 9, z / 9) * 2.4
  const wet = shore(x, z)
  if (wet < -9) return y
  // Rocks at the water's edge, then the bed of the bay.
  const u = ease(-9, 7, wet)
  return y + (-12 - y) * u + (1 - Math.abs(2 * u - 1)) * roll * 0.9
}

/** A place on the bridge: it runs dead straight, so heights are the world's. */
export function onBridge(stage: Stage, s: number, lat: number, y: number) {
  const a = stage.sample(JAPANTOWN.lip + 6)
  const b = stage.sample(JAPANTOWN.cables)
  const long = JAPANTOWN.cables - JAPANTOWN.lip - 6
  const [tx, tz] = [(b.x - a.x) / long, (b.z - a.z) / long]
  const d = s - JAPANTOWN.lip - 6
  return {
    x: a.x + tx * d - tz * lat,
    y,
    z: a.z + tz * d + tx * lat,
    /** Local +z looks back along the bridge, +x to the right. */
    yaw: Math.atan2(tx, -tz),
    s,
    p: stage.sample(s),
  }
}
