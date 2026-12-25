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
  /**
   * How far the player's own kart reaches to each side of the middle, if it
   * stands so low that there is no room for an arrow under it.
   */
  kart?: number
}
/** Somebody who is out of the picture. */
export type Away = {
  /** Which way to turn: right is above 0, and pi is right behind. */
  turn: number
  far: number
  /** How large the arrow is. */
  size: number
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

type Leg = [x0: number, y0: number, x1: number, y1: number, free: boolean]

/**
 * The way round the pane that is free for arrows: down the left side below the
 * item, along the bottom past the news and the player's kart to the radar, and
 * up the right side.
 */
function legs(r: Rim): Leg[] {
  const half = r.gap / 2
  const [left, right, low] = [r.inset, r.w - r.inset, r.h - r.inset]
  const from = r.item + half
  const down = Math.max(from, r.feed ? r.h - r.feed - half : low)
  const last = Math.max(left, r.w - (r.wide ?? r.radar) - half * 1.2)
  const first = Math.min(last, r.feed ? r.news + half : left)
  // Off the kart, unless a narrow pane has no room beside it.
  const off = r.kart ? r.kart + r.gap * 0.4 : 0
  const beside = Math.min(last, Math.max(first, r.w / 2 + off))
  const before = r.w / 2 - off
  const up = Math.max(r.top + half, r.h - r.radar - half)
  return [
    [left, from, left, down, true],
    [Math.min(first, before), low, before, low, first <= before],
    [beside, low, last, low, true],
    [right, up, right, r.top + half, true],
  ]
}

/** Two arrows never stand closer than this, as a part of `gap`. */
const APART = 0.86
/** Steps along the rim, in letters. */
const STEP = 0.2

/**
 * Where the arrows to those stand who are out of the picture. Each is on the
 * side to which one turns, the lower the further behind. They keep off all that
 * is written on a pane. Whoever is nearest chooses first and the others make
 * room, along the rim. If there is none left, the furthest gets no arrow.
 */
export function rimSpots(
  r: Rim,
  list: readonly Away[],
): (Pointer | undefined)[] {
  const way = legs(r)
  // How far round the rim each leg begins.
  const ends = [0]
  for (const [a, b, c, d] of way)
    ends.push(ends.at(-1)! + Math.hypot(c - a, d - b))
  /** Where somebody wants to stand. */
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
  const free = way.flatMap(([a, b, c, d, open], n) => {
    if (!open) return []
    const long = ends[n + 1] - ends[n]
    const many = Math.ceil(long / STEP)
    return Array.from({ length: many + 1 }, (_, i) => {
      const u = many ? i / many : 0
      return {
        x: a + (c - a) * u,
        y: b + (d - b) * u,
        s: ends[n] + long * u,
        right: n > 1,
      }
    })
  })
  const spots: (Pointer | undefined)[] = list.map(() => undefined)
  const taken: {
    x: number
    y: number
    s: number
    want: number
    size: number
  }[] = []
  const near = list.map((o, i) => ({ ...o, i })).sort((a, b) => a.far - b.far)
  for (const { i, turn, size } of near) {
    const want = along(turn)
    let best: (typeof free)[number] | undefined
    let least = Infinity
    for (const p of free) {
      let cost = Math.abs(p.s - want) + (p.right === turn >= 0 ? 0 : 0.5)
      let clash = false
      for (const t of taken) {
        const need = (r.gap * APART * (size + t.size)) / 2
        // The metres stand over an arrow, so it takes more room upwards.
        clash ||=
          Math.abs(p.x - t.x) < need &&
          Math.abs(p.y - t.y) < need + r.gap * 0.15
        // In the order in which one would turn to them, if that goes.
        if ((p.s - t.s) * (want - t.want) < 0) cost += 100
      }
      if (clash || cost >= least) continue
      least = cost
      best = p
    }
    if (!best) continue
    const { x, y, s } = best
    taken.push({ x, y, s, want, size })
    spots[i] = { x, y, angle: turn }
  }
  return spots
}
