// The bank in the middle of the road where the great cedars stand: turf over
// roots and stones, with a lookout of boulders at either end.
import type { GpBlock } from '../../../../gp/types'
import { PLANTS } from '../../foliage'
import { type Bag, ease, hash, ink, KIND, noise2 } from '../../mesh'
import type { Stage } from '../../stage'
import { median } from '../../course'
import { flower } from '../../plants'
import { mossRock, swordFern, toadstools } from './trees'

const TURF = ['#4f7a34', '#5f8f35', '#6f9a3c', '#456f30'].map(ink)
const EARTH = ink('#6b4a33')

export function isle(stage: Stage, b: GpBlock) {
  const { plot, caps } = stage
  const half = (b.lat1 - b.lat0) / 2
  const mid = (b.lat0 + b.lat1) / 2
  // Stripes at its ends, which drivers need to see, and the outline.
  median(stage, b, ['#4f7a34'])
  if (caps.phone) return
  const step = 1
  const across = 9
  /** Half its width at a station: round at both ends. */
  const wide = (s: number) =>
    half * Math.sqrt(ease(0, 7, s - b.s0) * ease(0, 7, b.s1 - s) + 0.02)
  const at = (s: number, u: number) => {
    const { p, q, k } = between(stage, s)
    const w = wide(s) - 0.22
    const lat = mid + u * w
    const high =
      0.5 +
      (1 - u * u) *
        (0.55 + 0.5 * noise2(s / 2.3, u * 1.4 + 4)) *
        ease(b.s0, b.s0 + 5, s) *
        ease(b.s1, b.s1 - 5, s)
    const mix = (m: number, n: number) => m + (n - m) * k
    return {
      x: mix(p.x, q.x) - mix(p.nx, q.nx) * lat,
      y: mix(p.y, q.y) - mix(p.ny, q.ny) * lat + high,
      z: mix(p.z, q.z) - mix(p.nz, q.nz) * lat,
    }
  }
  for (let s = b.s0; s < b.s1; s += step) {
    const [bag] = plot.at(s)
    bag.kind = KIND.leaf
    const rows = [s, s + step].map((t) =>
      Array.from({ length: across }, (_, i) => {
        const u = (i / (across - 1)) * 2 - 1
        const o = at(t, u)
        const tone = TURF[Math.floor(noise2(t / 3, u * 2) * 3.99)]
        const bare = Math.abs(u) > 0.9 ? 0.6 : 0
        return bag.vert(o.x, o.y, o.z, tone.clone().lerp(EARTH, bare), 1)
      }),
    )
    for (let i = 0; i + 1 < across; i++)
      bag.quad(rows[0][i], rows[0][i + 1], rows[1][i], rows[1][i + 1])
    bag.kind = KIND.plain
  }
  const put = (s: number, u: number, draw: (b: Bag) => void) => {
    const o = at(s, u)
    const [bag] = plot.at(s)
    bag.place(o.x, o.y - 0.06, o.z, hash(s * 3.1 + u) * 6.3)
    draw(bag)
    bag.home()
    bag.kind = KIND.plain
  }
  // Stones at the noses, the largest behind.
  for (const [end, way] of [
    [b.s0, 1],
    [b.s1, -1],
  ])
    for (const [d, u, r] of [
      [1.3, 0, 0.36],
      [2.5, 0.35, 0.55],
      [3.1, -0.4, 0.5],
      [4.5, 0.05, 0.8],
    ])
      put(end + way * d, u, (g) => mossRock(g, r, d * 3))
  for (let s = b.s0 + 3, i = 0; s < b.s1 - 3; s += 0.7, i++) {
    const u = (hash(i * 3.7) * 2 - 1) * 0.8
    const pick = hash(i * 5.9)
    if (pick < 0.32) put(s, u, (g) => swordFern(g, 0.55 + pick, i))
    else if (pick < 0.44) put(s, u, (g) => flower(g, i))
    else if (pick < 0.5) put(s, u, (g) => toadstools(g, 0, 0, 0, 3, i))
    else if (pick < 0.56) put(s, u, (g) => mossRock(g, 0.3, i))
    else if (pick < 0.86)
      put(s, u, (g) =>
        g.stamp(PLANTS.grass, { turn: i, size: 0.5 + pick * 0.4 }),
      )
  }
}

function between({ track: { samples } }: Stage, s: number) {
  const i = Math.floor(s / 2)
  const n = samples.length
  return { p: samples[i % n], q: samples[(i + 1) % n], k: s / 2 - i }
}
