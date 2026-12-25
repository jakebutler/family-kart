/** Everything here is measured in the letters of a pane, from its upper left. */
export type Rim = {
  w: number
  h: number
  /** Down to where the item and its words reach on the left. */
  item: number
  /** How high the radar in the lower right corner is, and how wide if not so. */
  radar: number
  wide?: number
  /** Down to where the names and balloons reach at the top. */
  top: number
  /** How high the news stand in the lower left corner, and how wide. */
  feed: number
  news: number
  /** From one arrow to the next, and from its middle to the edge. */
  gap: number
  inset: number
}
export type Pointer = {
  x: number
  y: number
  /** Where the arrow points: 0 is up, clockwise. */
  angle: number
}

/** Whoever is this far to the side stands at the upper end of the rim. */
const SIDE = 0.6
/** From here on somebody is behind rather than beside. */
export const BEHIND = 1.9

type Leg = [x0: number, y0: number, x1: number, y1: number]

/**
 * The way round the pane that is free for arrows: down the left side below the
 * item, along the bottom past the news to the radar, and up the right side.
 */
function legs(r: Rim): Leg[] {
  const half = r.gap / 2
  const [left, right, low] = [r.inset, r.w - r.inset, r.h - r.inset]
  const from = r.item + half
  const last = Math.max(left, r.w - (r.wide ?? r.radar) - half)
  const first = Math.min(last, r.feed ? r.news + half : left)
  const middle = Math.min(last, Math.max(first, r.w / 2))
  return [
    [left, from, left, Math.max(from, r.feed ? r.h - r.feed - half : low)],
    [first, low, middle, low],
    [middle, low, last, low],
    [right, Math.max(r.top + half, r.h - r.radar - half), right, r.top + half],
  ]
}
const long = ([a, b, c, d]: Leg) => Math.hypot(c - a, d - b)

/**
 * Where the arrows to those stand who are out of the picture. Each is on the
 * side to which one turns, the lower the further behind. They keep out of each
 * other's way, and off everything else that is written on a pane.
 */
export function rimSpots(r: Rim, turns: readonly number[]): Pointer[] {
  const way = legs(r)
  const ends = [0]
  for (const leg of way) ends.push(ends.at(-1)! + long(leg))
  /** Metres of rim up to an angle. */
  const along = (turn: number) => {
    const a = Math.min(Math.PI, Math.abs(turn))
    const beside = Math.min(1, Math.max(0, (a - SIDE) / (BEHIND - SIDE)))
    const behind = Math.max(0, (a - BEHIND) / (Math.PI - BEHIND))
    return turn < 0
      ? behind
        ? ends[1] + (ends[2] - ends[1]) * behind
        : ends[1] * beside
      : behind
        ? ends[3] - (ends[3] - ends[2]) * behind
        : ends[4] - (ends[4] - ends[3]) * beside
  }
  const list = turns
    .map((turn, i) => ({ i, turn, s: along(turn) }))
    .sort((a, b) => a.s - b.s)
  // Pushed on by the one before, and back again if that is over the end.
  for (let n = 1; n < list.length; n++)
    list[n].s = Math.max(list[n].s, list[n - 1].s + r.gap)
  for (let n = list.length - 1, most = ends[4]; n >= 0; n--) {
    list[n].s = Math.max(0, Math.min(list[n].s, most))
    most = list[n].s - r.gap
  }
  const spots: Pointer[] = []
  for (const { i, turn, s } of list) {
    let n = 0
    while (n < 3 && s > ends[n + 1]) n++
    const [a, b, c, d] = way[n]
    const u = long(way[n]) ? (s - ends[n]) / long(way[n]) : 0
    spots[i] = { x: a + (c - a) * u, y: b + (d - b) * u, angle: turn }
  }
  return spots
}
