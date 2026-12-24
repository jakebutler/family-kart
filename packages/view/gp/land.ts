import { look } from './light'
import { keyed } from '../../gp/track'
import { riseOf } from '../../gp/rides/trough'
import type { GpSample, GpTrack } from '../../gp/types'
import { clamp, ease, noise2 } from './mesh'
import type { Theme } from './theme'

/** Where a wall of rock, not a verge, meets the road. */
export function rocky(p: GpSample, side: number) {
  return (side < 0 ? p.wallL : p.wallR) === 'cliff'
}

/** A place on the road or beside it: `lat` metres to the right of its middle. */
export function put(
  p: GpSample,
  lat: number,
  lift: number,
  o: { x: number; y: number; z: number },
) {
  o.x = p.x - p.nx * lat
  o.y = p.y - p.ny * lat + lift
  if (p.lipL || p.lipR) o.y += riseOf(p, lat)
  o.z = p.z - p.nz * lat
  return o
}

export function reach(p: GpSample, side: number) {
  return side < 0 ? p.leftW + p.leftShoulder : p.rightW + p.rightShoulder
}

/** The stretch of open water at a station, if any. Its surface is at 0. */
export const poolAt = (track: GpTrack, s: number) =>
  track.water.find((w) => s > w.s0 && s < w.s1)

export type Shade = (x: number, z: number) => number

type Mark = { p: GpSample; l: number; r: number; hl: number; hr: number }

/** The ground around the course, and the soft shadows that fall on it. */
export class Land {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  private marks: Mark[]
  /** Those that lie on the ground, and so shape it. */
  private ground: Mark[]
  /** The most that a road reaches to one side. */
  private widest: number
  private casters = new Map<number, number[]>()

  constructor(
    readonly track: GpTrack,
    readonly theme: Pick<Theme, 'land' | 'spans'>,
  ) {
    let x0 = Infinity
    let x1 = -Infinity
    let z0 = Infinity
    let z1 = -Infinity
    this.marks = []
    for (let i = 0; i < track.samples.length; i += 2) {
      const p = track.samples[i].mag
        ? this.below(track.samples, i)
        : track.samples[i]
      x0 = Math.min(x0, p.x)
      x1 = Math.max(x1, p.x)
      z0 = Math.min(z0, p.z)
      z1 = Math.max(z1, p.z)
      this.marks.push({
        p,
        l: reach(p, -1),
        r: reach(p, 1),
        hl: this.bank(p, -1),
        hr: this.bank(p, 1),
      })
    }
    this.widest = Math.max(...this.marks.map((m) => Math.max(m.l, m.r)))
    const high = theme.spans?.filter((b) => b.aloft) ?? []
    this.ground = high.length
      ? this.marks.filter(
          ({ p }) => !high.some((b) => p.s >= b.s0 && p.s < b.s1),
        )
      : this.marks
    this.x0 = x0
    this.x1 = x1
    this.z0 = z0
    this.z1 = z1
  }

  /**
   * A mag road may stand on its head. The ground takes notice of what is lowest
   * of it round here: this is a level road there.
   */
  private below(samples: readonly GpSample[], i: number): GpSample {
    const p = samples[i]
    const long = Math.hypot(p.tx, p.tz)
    const back = samples[(i - 6 + samples.length) % samples.length]
    // Where it climbs straight up, go by the way it came.
    const [tx, tz] = long > 0.3 ? [p.tx, p.tz] : [p.x - back.x, p.z - back.z]
    const k = 1 / (Math.hypot(tx, tz) || 1)
    let y = Infinity
    let wide = 0
    for (let j = -60; j <= 60; j++) {
      const q = samples[(i + j + samples.length) % samples.length]
      if (!q.mag || Math.hypot(q.x - p.x, q.z - p.z) > 9) continue
      const edge = q.pipe ? 0 : Math.max(reach(q, -1), reach(q, 1))
      y = Math.min(y, q.y - Math.abs(q.ny) * edge)
      if (q.pipe && q.pipe < 0) y = Math.min(y, q.y + 2 * q.pipe)
    }
    for (const side of [-1, 1])
      wide = Math.max(
        wide,
        p.pipe ? Math.min(Math.abs(p.pipe), reach(p, side)) : reach(p, side),
      )
    return {
      ...p,
      y,
      tx: tx * k,
      ty: 0,
      tz: tz * k,
      nx: tz * k,
      ny: 0,
      nz: -tx * k,
      leftW: wide,
      rightW: wide,
      leftShoulder: 0,
      rightShoulder: 0,
    }
  }

  /** Ground level beside the road. */
  bank(p: GpSample, side: number) {
    const { left, right } = this.theme.land
    const keys = side < 0 ? left : right
    if (!keys.length || p.s < keys[0][0] || p.s > keys[keys.length - 1][0])
      return p.y - p.ny * side * reach(p, side) - (p.mag ? 0.9 : 0.35)
    return keyed(keys, p.s)
  }

  /**
   * Nearest road: sample, metres from its edge (negative on it) and side.
   * `grounded` leaves out road that hangs in the air.
   */
  nearest(x: number, z: number, grounded = false) {
    const marks = grounded ? this.ground : this.marks
    let best = Infinity
    let hit = marks[0]
    let side = 1
    // No mark farther off than this can still win.
    let limit = Infinity
    for (const m of marks) {
      const dx = x - m.p.x
      const dz = z - m.p.z
      if (dx * dx + dz * dz > limit) continue
      const lat = -(dx * m.p.nx + dz * m.p.nz)
      const d = Math.hypot(dx, dz) - (lat < 0 ? m.l : m.r)
      if (d < best) {
        best = d
        hit = m
        side = lat < 0 ? -1 : 1
        const far = Math.max(0, d + this.widest) + 0.01
        limit = far * far
      }
    }
    return { p: hit.p, d: best, side }
  }

  /** Hills away from the road: a valley inside the loop, higher outside. */
  private wild(x: number, z: number) {
    const out = Math.max(
      this.x0 - 14 - x,
      x - this.x1 - 14,
      this.z0 - 14 - z,
      z - this.z1 - 14,
      0,
    )
    const own = this.theme.land.hills
    if (own) return own(x, z, out)
    const roll = noise2(x / 58 + 7, z / 58 + 3) * 7 + noise2(x / 21, z / 21) * 2
    return (
      -1 + roll + Math.min(46, out * 0.36) * (0.55 + noise2(x / 40, z / 40))
    )
  }

  height(x: number, z: number) {
    let sum = 0
    let weight = 0
    let near = Infinity
    for (const m of this.ground) {
      const dx = x - m.p.x
      const dz = z - m.p.z
      const r2 = dx * dx + dz * dz
      if (r2 > 10000) continue
      const r = Math.sqrt(r2)
      const lat = -(dx * m.p.nx + dz * m.p.nz)
      const u = ease(-0.35, 0.35, lat / (r + 0.01))
      const d = Math.max(0, r - (m.l + (m.r - m.l) * u))
      if (d < near) near = d
      const k = 1 / (d + 2.5)
      const w = k * k * k * k
      sum += w * (m.hl + (m.hr - m.hl) * u)
      weight += w
    }
    const wild = this.wild(x, z)
    const away = ease(5, 62, near)
    const roadside = weight
      ? sum / weight + noise2(x / 9, z / 9) * Math.min(2.4, near * 0.16)
      : wild
    const y = roadside + (wild - roadside) * away
    const flat = this.theme.land.level?.(x, z)
    return flat ? y + (flat[0] - y) * flat[1] : y
  }

  /** Adds a round shadow, offset away from the sun by its caster's height. */
  cast(x: number, z: number, radius: number, high: number, dark = 0.4) {
    // The sun draws them where it can.
    if (look.fine) return
    const cx = x + high * 0.36
    const cz = z + high * 0.28
    const cell = 8
    const reachOut = radius * 1.35
    for (
      let ix = Math.floor((cx - reachOut) / cell);
      ix <= Math.floor((cx + reachOut) / cell);
      ix++
    )
      for (
        let iz = Math.floor((cz - reachOut) / cell);
        iz <= Math.floor((cz + reachOut) / cell);
        iz++
      ) {
        const key = ix * 8192 + iz
        const list = this.casters.get(key)
        if (list) list.push(cx, cz, radius, dark)
        else this.casters.set(key, [cx, cz, radius, dark])
      }
  }

  readonly shadeAt: Shade = (x, z) => {
    const list = this.casters.get(Math.floor(x / 8) * 8192 + Math.floor(z / 8))
    if (!list) return 1
    let light = 1
    for (let i = 0; i < list.length; i += 4) {
      const d = Math.hypot(x - list[i], z - list[i + 1]) / list[i + 2]
      if (d < 1.35) light *= 1 - list[i + 3] * (1 - ease(0.55, 1.35, d))
    }
    return clamp(light, 0.45, 1)
  }
}
