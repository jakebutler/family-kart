import { look } from './light'
import { keyed } from '../../gp/track'
import type { GpSample, GpTrack } from '../../gp/types'
import { clamp, ease, noise2 } from './mesh'

type Keys = readonly [number, number][]

/** Height of the ground just outside the road, where it leaves road level. */
const LEFT: Keys = [
  [172, -1.7],
  [196, 5.5],
  [228, 7],
  [300, 6],
  [340, 4],
  [356, -1.6],
  [376, -2.6],
  [388, -6],
  [398, -6],
  [412, -1.4],
  [424, -2],
  [444, -7.4],
  [476, -6],
  [492, 1],
  [504, 7.4],
  [512, 8.6],
  [522, 9.8],
  [530, 17],
  [540, 22],
  [566, 27],
  [600, 34],
  [640, 36],
  [700, 38],
  [790, 38],
  [822, 36],
  [862, 26],
  [902, 16],
  [940, 7],
  [964, 2.6],
  [984, 0.6],
]
const RIGHT: Keys = [
  [172, -1.7],
  [196, 4],
  [228, 5],
  [300, 7],
  [340, 6],
  [356, -1.6],
  [376, -2.6],
  [388, -6],
  [398, -6],
  [412, -1.4],
  [424, -2],
  [444, -7.4],
  [476, -6],
  [492, 0],
  [504, 7.2],
  [512, 8.4],
  [524, 9.2],
  [560, 11],
  [600, 18],
  [622, 22],
  [656, 27],
  [700, 26],
  [760, 21],
  [830, 15],
  [880, 12],
  [936, 6],
  [964, 2],
  [984, 0.6],
]

/** Where a wall of rock, not a verge, meets the road. */
export function rocky(p: GpSample, side: number) {
  return (side < 0 ? p.wallL : p.wallR) === 'cliff'
}

export function reach(p: GpSample, side: number) {
  return side < 0 ? p.leftW + p.leftShoulder : p.rightW + p.rightShoulder
}

/** Ground level beside the road. */
export function bankAt(p: GpSample, side: number) {
  const keys = side < 0 ? LEFT : RIGHT
  if (p.s < keys[0][0] || p.s > keys[keys.length - 1][0])
    return p.y - p.ny * side * reach(p, side) - 0.35
  return keyed(keys, p.s)
}

export type Shade = (x: number, z: number) => number

/** The ground around the course, and the soft shadows that fall on it. */
export class Land {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  private marks: { p: GpSample; l: number; r: number; hl: number; hr: number }[]
  private casters = new Map<number, number[]>()

  constructor(readonly track: GpTrack) {
    let x0 = Infinity
    let x1 = -Infinity
    let z0 = Infinity
    let z1 = -Infinity
    this.marks = []
    for (let i = 0; i < track.samples.length; i += 2) {
      const p = track.samples[i]
      x0 = Math.min(x0, p.x)
      x1 = Math.max(x1, p.x)
      z0 = Math.min(z0, p.z)
      z1 = Math.max(z1, p.z)
      this.marks.push({
        p,
        l: reach(p, -1),
        r: reach(p, 1),
        hl: bankAt(p, -1),
        hr: bankAt(p, 1),
      })
    }
    this.x0 = x0
    this.x1 = x1
    this.z0 = z0
    this.z1 = z1
  }

  /** Nearest road: sample, metres from its edge (negative on it) and side. */
  nearest(x: number, z: number) {
    let best = Infinity
    let hit = this.marks[0]
    let side = 1
    for (const m of this.marks) {
      const dx = x - m.p.x
      const dz = z - m.p.z
      const lat = -(dx * m.p.nx + dz * m.p.nz)
      const d = Math.hypot(dx, dz) - (lat < 0 ? m.l : m.r)
      if (d < best) {
        best = d
        hit = m
        side = lat < 0 ? -1 : 1
      }
    }
    return { p: hit.p, d: best, side }
  }

  /** Hills away from the road: a valley inside the loop, mountains outside. */
  private wild(x: number, z: number) {
    const out = Math.max(
      this.x0 - 14 - x,
      x - this.x1 - 14,
      this.z0 - 14 - z,
      z - this.z1 - 14,
      0,
    )
    const roll = noise2(x / 58 + 7, z / 58 + 3) * 7 + noise2(x / 21, z / 21) * 2
    return (
      -1 + roll + Math.min(46, out * 0.36) * (0.55 + noise2(x / 40, z / 40))
    )
  }

  height(x: number, z: number) {
    let sum = 0
    let weight = 0
    let near = Infinity
    for (const m of this.marks) {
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
    if (!weight) return wild
    const away = ease(5, 62, near)
    const roadside =
      sum / weight + noise2(x / 9, z / 9) * Math.min(2.4, near * 0.16)
    return roadside + (wild - roadside) * away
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
