import type { Kart, Race } from './index'

// Shared rounded chassis. A 1.86 m diameter swept along a 0.64 m spine
// approximates the kart body, without snagging on a wheel during an overtake.
const width = 1.86,
  spine = 0.64,
  span = width + spine,
  limit = 5
export type Bump = { tick: number; side: number; force: number }
function record(k: Kart, tick: number, side: number, force: number) {
  if (force < 0.15 || k.bump) return
  k.bump = { tick, side, force: Math.min(1, force) }
}
export function bumpers(r: Race) {
  const field = r.karts.filter((k) => !k.retired && k.finish === null)
  for (const k of field) if (k.bump && r.tick - k.bump.tick >= 20) delete k.bump
  if (field.length < 2) return
  // Stable ordering matters when a faster kart arrives at a pair side by side.
  // A centered rear hit chooses the side with more space, with a seeded tie.
  field.sort(
    (a, b) =>
      a.x - b.x ||
      (a.x > 0 || (a.x === 0 && (r.seed & 1) === 0) ? a.s - b.s : b.s - a.s) ||
      a.seat - b.seat,
  )
  const edges: { l: Kart; r: Kart; gap: number; share: number }[] = []
  for (let i = 0; i < field.length; i++) {
    for (let j = i + 1; j < field.length; j++) {
      const l = field[i],
        h = field[j]
      const along = Math.abs(l.s - h.s)
      if (along >= span) continue
      const axial = Math.max(0, along - spine)
      const gap = Math.sqrt(width * width - axial * axial)
      const trailing = l.s < h.s ? l : h
      // A driver catching a slower kart shoulders most of the deflection.
      // A parked kart cannot be shoved down the track or deny all passing lanes.
      const front = l === trailing ? h : l
      const dv = Math.max(0, trailing.v - front.v)
      const bias = Math.min(0.42, along * 0.19, dv * 0.06)
      const share =
        (l.v === 0) !== (h.v === 0)
          ? l.v > 0
            ? 1
            : 0
          : 0.5 + (l === trailing ? bias : -bias)
      edges.push({ l, r: h, gap, share })
      const penetration = gap - (h.x - l.x)
      if (penetration <= 0) continue
      const closing = Math.max(0, (l.turn - h.turn) * 6.6)
      const force = Math.min(
        1,
        Math.hypot((closing * gap) / width, (dv * axial) / width) * 0.11,
      )
      if (force >= 0.15 && !l.bump && !h.bump && along > spine) {
        trailing.v -= Math.min(1.35, dv * 0.17 * force)
      }
      record(l, r.tick, 1, force)
      record(h, r.tick, -1, force)
    }
  }
  // Solve contact chains in the lateral dimension only. Never teleport a
  // driver beyond a gate, push them outside the road, or erase progress.
  for (let pass = 0; pass < 10; pass++) {
    let moved = false
    for (let j = 0; j < edges.length; j++) {
      const { l, r: h, gap, share } = edges[pass % 2 ? edges.length - 1 - j : j]
      const push = gap - (h.x - l.x)
      if (push <= 0.001) continue
      const a = Math.max(
        0,
        Math.min(push, l.x + limit, Math.max(push * share, push - limit + h.x)),
      )
      l.x -= a
      h.x = Math.min(limit, h.x + push - a)
      moved = true
    }
    if (!moved) return
  }

  // If a moving kart is pinched between stationary ones, the preferred
  // mass split may be unsatisfiable. Reserve space back from the right
  // boundary, then enforce every clearance left to right in one tick.
  // The four bodies together require at most 3 * width between centers.
  if (!edges.some(({ l, r, gap }) => r.x - l.x < gap - 0.001)) return
  const ceiling = new Map(field.map((k) => [k, limit]))
  for (let i = edges.length - 1; i >= 0; i--) {
    const { l, r, gap } = edges[i]
    ceiling.set(l, Math.min(ceiling.get(l)!, ceiling.get(r)! - gap))
  }
  for (const k of field) k.x = Math.min(k.x, ceiling.get(k)!)
  for (const { l, r, gap } of edges)
    r.x = Math.min(limit, Math.max(r.x, l.x + gap))
}
