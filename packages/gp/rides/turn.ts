/** Yaw, pitch and roll, as karts carry them: rolled, then nose up, then turned. */
type Turn = { yaw: number; pitch: number; roll: number }
type Q = [x: number, y: number, z: number, w: number]

function quat({ yaw, pitch, roll }: Turn): Q {
  const sy = Math.sin(-yaw / 2)
  const cy = Math.cos(yaw / 2)
  const sp = Math.sin(pitch / 2)
  const cp = Math.cos(pitch / 2)
  const sr = Math.sin(roll / 2)
  const cr = Math.cos(roll / 2)
  return [
    cy * sp * cr + sy * cp * sr,
    sy * cp * cr - cy * sp * sr,
    cy * cp * sr - sy * sp * cr,
    cy * cp * cr + sy * sp * sr,
  ]
}

/**
 * Goes from one way of lying to another by the shortest turn. On a road that
 * stands on its head, mixing the three angles would throw a kart about.
 */
export function mixTurn(a: Turn, b: Turn, u: number): Turn {
  const p = quat(a)
  const q = quat(b)
  const dot = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3]
  const k = dot < 0 ? -u : u
  const m = p.map((v, i) => v * (1 - u) + q[i] * k)
  const n = 1 / (Math.hypot(...m) || 1)
  const [x, y, z, w] = m.map((v) => v * n)
  const nose = Math.max(-1, Math.min(1, 2 * (w * x - y * z)))
  return {
    pitch: Math.asin(nose),
    yaw: -Math.atan2(2 * (x * z + w * y), 1 - 2 * (x * x + y * y)),
    roll: Math.atan2(2 * (x * y + w * z), 1 - 2 * (x * x + z * z)),
  }
}
