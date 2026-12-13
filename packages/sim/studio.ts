import type { RaceRoute } from '../routes'

// Precompute a signed, continuous road frame for each segment. Heading
// convention is 0 north, positive clockwise. Interpolate over the short arc.
const delta = (a: number, b: number) =>
  Math.atan2(Math.sin(b - a), Math.cos(b - a))
export function pathSampler(route: RaceRoute) {
  const { path, length } = route
  const n = path.length - 1
  const at = (i: number) => path[(i + n) % n]
  const headings = path.map((_, i) =>
    Math.atan2(at(i + 1).x - at(i - 1).x, at(i - 1).z - at(i + 1).z),
  )
  const bends = headings.map(
    (_, i) =>
      delta(headings[(i + n - 1) % n], headings[(i + 1) % n]) /
      (i === 0 || i === n
        ? length - path[n - 1].s + path[1].s
        : path[i + 1].s - path[i - 1].s),
  )
  return (s: number, offset = 0) => {
    const d = ((s % length) + length) % length
    let lo = 0,
      hi = n
    while (hi > lo + 1) {
      const mid = (lo + hi) >> 1
      if (path[mid].s <= d) lo = mid
      else hi = mid
    }
    const a = path[lo],
      b = path[hi],
      u = (d - a.s) / (b.s - a.s)
    const yaw = headings[lo] + delta(headings[lo], headings[hi]) * u
    const curvature = Math.max(
      -0.075,
      Math.min(0.075, bends[lo] + (bends[hi] - bends[lo]) * u),
    )
    return {
      x: a.x + (b.x - a.x) * u + Math.cos(yaw) * offset,
      z: a.z + (b.z - a.z) * u + Math.sin(yaw) * offset,
      yaw,
      curve: Math.abs(curvature) > 0.008,
      curvature,
    }
  }
}
