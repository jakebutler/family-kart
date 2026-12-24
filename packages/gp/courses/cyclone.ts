// The coaster of Retro Row GP as one piece of mag road: the bend at the top of
// the lift, the dive, the loop, the bowl and the corkscrew over the street.
import type { Shape, ShapePin } from '../rides/shapes'

const DEG = Math.PI / 180

/** From 0 to 1 with a soft start and a soft end that each take `ease` of it. */
function glide(u: number, ease: number) {
  const under = (v: number) => v * v * v * (1 - v / 2)
  const all = 1 - ease
  if (u <= 0) return 0
  if (u >= 1) return 1
  if (u < ease) return (ease * under(u / ease)) / all
  if (u > all) return 1 - (ease * under((1 - u) / ease)) / all
  return (ease / 2 + u - ease) / all
}
const smooth = (u: number) => {
  const v = Math.max(0, Math.min(1, u))
  return v * v * (3 - 2 * v)
}

/** Metres along the way of the coaster, before anything is added to it. */
export type Ride = {
  /** The bend at the top: a quarter to the right, leaning by `tilt` degrees. */
  top: number
  tilt: number
  brink: number
  /** Down at `steep` degrees: over the edge, straight on, and level again. */
  over: number
  fall: number
  out: number
  steep: number
  flat: number
  /** Radius at the top of the loop, and metres that it moves to the right. */
  loop: number
  shift: number
  gap: number
  /** The bowl: metres round half a turn, and how far its floor leans. */
  bowl: number
  lean: number
  /** Metres from the middle of the road to its inner edge in there. */
  wide: number
  /** Metres that it climbs on the way round. */
  climb: number
  run: number
  /** The corkscrew: metres ahead, and how far its axis lies above the road. */
  screw: number
  radius: number
  end: number
  /** How much of its bends steers for the driver. */
  guide: number
}

export type Mark =
  | 'top'
  | 'brink'
  | 'over'
  | 'fall'
  | 'out'
  | 'flat'
  | 'loop'
  | 'gap'
  | 'bowl'
  | 'run'
  | 'screw'
  | 'end'

const EASE = 0.3

/**
 * Lays it. The plan's height runs straight from the crest to the end, `drop`
 * metres lower, and the pins say how far the road is from that line. `at` has
 * the metres from its beginning to each part.
 */
export function cyclone(o: Ride, drop: number) {
  const round = (o.loop * Math.PI * 2) / (1 - EASE)
  const lens: [Mark, number][] = [
    ['top', o.top],
    ['brink', o.brink],
    ['over', o.over],
    ['fall', o.fall],
    ['out', o.out],
    ['flat', o.flat],
    ['loop', round],
    ['gap', o.gap],
    ['bowl', o.bowl],
    ['run', o.run],
    ['screw', o.screw],
    ['end', o.end],
  ]
  const from = {} as Record<Mark, number>
  let base = 0
  for (const [key, len] of lens) {
    from[key] = base
    base += len
  }
  /** Which way the road goes at `d`, before it leans: heading and nose. */
  const way = (d: number) => ({
    nose:
      -o.steep *
        DEG *
        (smooth((d - from.over) / o.over) - smooth((d - from.out) / o.out)) +
      Math.PI * 2 * glide((d - from.loop) / round, EASE),
    head:
      (Math.PI / 2) * glide((d - from.top) / o.top, 0.3) +
      Math.PI * glide((d - from.bowl) / o.bowl, 0.28),
  })
  const N = Math.round(base * 8)
  const step = base / N
  const spots: Omit<ShapePin, 'd'>[] = []
  const run = new Float64Array(N + 1)
  let [x, y, z] = [0, 0, 0]
  for (let i = 0; i <= N; i++) {
    const d = i * step
    const { nose, head } = way(d)
    const bowl = Math.min(
      smooth((d - from.bowl + 6) / 42),
      smooth((from.run + 6 - d) / 42),
    )
    const roll = Math.PI * 2 * glide((d - from.screw) / o.screw, EASE)
    const top = Math.min(
      smooth((d - from.top) / (o.top * 0.45)),
      smooth((from.brink - d) / (o.top * 0.45)),
    )
    const lean = DEG * (o.lean * bowl + o.tilt * top) + roll
    const [cn, sn] = [Math.cos(nose), Math.sin(nose)]
    const [ch, sh] = [Math.cos(head), Math.sin(head)]
    const [cl, sl] = [Math.cos(lean), Math.sin(lean)]
    // The bowl stands on its inner edge, and the screw winds to the left.
    const high =
      Math.sin(o.lean * DEG * bowl) * o.wide + o.radius * (1 - Math.cos(roll))
    const side = -o.radius * Math.sin(roll)
    spots.push({
      x: x + ch * side,
      y: y + high + o.climb * smooth((d - from.bowl) / o.bowl),
      // The loop moves to the right of a road that has turned by a quarter.
      z: z - o.shift * smooth((d - from.loop) / round) - sh * side,
      up: [-sh * sn * cl + ch * sl, cn * cl, -ch * sn * cl - sh * sl],
    })
    if (i) {
      const [a, b] = [spots[i - 1], spots[i]]
      run[i] = run[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    }
    const mid = way(d + step / 2)
    x += Math.sin(mid.head) * Math.cos(mid.nose) * step
    y += Math.sin(mid.nose) * step
    z += Math.cos(mid.head) * Math.cos(mid.nose) * step
  }
  const length = run[N]
  const count = Math.round(length / 3)
  const pins: ShapePin[] = []
  let i = 0
  for (let k = 0; k <= count; k++) {
    const d = (length * k) / count
    while (i < N - 1 && run[i + 1] < d) i++
    const u = Math.min(1, (d - run[i]) / (run[i + 1] - run[i] || 1))
    const [a, b] = [spots[i], spots[i + 1]]
    const mix = (p: number, q: number) => p + (q - p) * u
    pins.push({
      x: mix(a.x, b.x),
      y: mix(a.y, b.y) + (drop * d) / length,
      z: mix(a.z, b.z),
      up: [mix(a.up[0], b.up[0]), mix(a.up[1], b.up[1]), mix(a.up[2], b.up[2])],
      d,
    })
  }
  const at = {} as Record<Mark, number>
  for (const [key] of lens) at[key] = run[Math.round(from[key] / step)]
  const shape: Shape = {
    length,
    pins,
    turn: 270,
    ride: { look: 'cyclone', guide: o.guide },
  }
  return { shape, at, low: spots[N].y }
}
