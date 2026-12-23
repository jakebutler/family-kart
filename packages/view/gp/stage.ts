import type { GpSample, GpTrack } from '../../gp/types'
import { type Land, reach } from './land'
import { type Bag, hash, KIND } from './mesh'
import type { GpCaps } from './quality'
import type { SignStyle, Signs } from './signs'
import type { Clearing } from './theme'
import type { Plot } from './world'

export type Site = {
  x: number
  y: number
  z: number
  /** Turns a front built on +z toward the road. */
  yaw: number
  s: number
  p: GpSample
}

/** Draws one shape. `far` asks for the simple version seen from a distance. */
export type Draw = (b: Bag, far: boolean) => void

/** What themes use to place scenery on a course. */
export class Stage {
  constructor(
    readonly track: GpTrack,
    readonly land: Land,
    readonly plot: Plot,
    readonly signs: Signs,
    readonly caps: GpCaps,
  ) {}

  /** Every lamp of the course. They are drawn once and then cost the same. */
  get lamps() {
    return this.plot.lamps
  }

  /**
   * A lamp `up` metres above a place. It lights everything within `radius`
   * metres as far as the sky's `night` allows. Model the bulb with `b.glow`.
   */
  lamp(
    { x, y, z }: { x: number; y: number; z: number },
    color: string,
    radius: number,
    power = 1,
    up = 4,
  ) {
    this.lamps.add(x, y + up, z, color, radius, power)
  }

  /** The road sample nearest to a station. */
  sample(s: number) {
    const { samples } = this.track
    const n = samples.length
    return samples[((Math.round(s / 2) % n) + n) % n]
  }

  /** A place `lat` metres beside the road, on the ground unless `y` is given. */
  site(s: number, lat: number, y?: number): Site {
    const p = this.sample(s)
    const x = p.x - p.nx * lat
    const z = p.z - p.nz * lat
    return {
      x,
      y: y ?? this.land.height(x, z),
      z,
      yaw: p.yaw + (lat < 0 ? -Math.PI / 2 : Math.PI / 2),
      s: p.s,
      p,
    }
  }

  /** A place on the road's own surface: +z looks back at coming drivers. */
  onRoad(s: number, lat = 0): Site {
    const p = this.sample(s)
    return {
      x: p.x - p.nx * lat,
      y: p.y - p.ny * lat,
      z: p.z - p.nz * lat,
      yaw: p.yaw,
      s: p.s,
      p,
    }
  }

  /** Builds something there. Local +z is its front. */
  stand(at: Site, draw: Draw, scale = 1, turn = 0) {
    this.plot.at(at.s).forEach((b, level) => {
      b.place(at.x, at.y, at.z, at.yaw + turn, scale)
      draw(b, level === 1)
      b.home()
      b.kind = KIND.plain
    })
  }

  /** The same, for small things that nobody misses from afar. */
  close(at: Site, draw: (b: Bag) => void, scale = 1, turn = 0, tilt = 0) {
    const [b] = this.plot.at(at.s)
    b.place(at.x, at.y, at.z, at.yaw + turn, scale, tilt)
    draw(b)
    b.home()
    b.kind = KIND.plain
  }

  /** Letters on a building's front, `out` metres before its middle. */
  letter(
    at: Site,
    text: string,
    up: number,
    out: number,
    w: number,
    h: number,
    style: SignStyle = 'board',
    along = 0,
  ) {
    const sin = Math.sin(at.yaw)
    const cos = Math.cos(at.yaw)
    this.signs.add(
      text,
      style,
      at.x - sin * out + cos * along,
      at.y + up,
      at.z + cos * out + sin * along,
      at.yaw,
      w,
      h,
      false,
    )
  }

  /** A sign over the road on two legs, read by drivers. */
  over(
    s: number,
    text: string,
    style: SignStyle,
    up: number,
    w: number,
    h: number,
    leg: string,
  ) {
    const p = this.sample(s)
    const l = reach(p, -1) + 0.7
    const r = reach(p, 1) + 0.7
    this.plot.both(p.s, (b) => {
      b.place(p.x, p.y, p.z, p.yaw)
      for (const x of [-l, r]) {
        b.box(leg, x, up / 2 - 0.6, 0, 0.8, up + 1.6, 0.8)
        b.box('#fff3dc', x, 0.5, 0, 1.2, 1.2, 1.2)
      }
      const mid = (r - l) / 2
      b.box(leg, mid, up + h * 0.62, 0, l + r + 1.4, 0.45, 0.7)
      b.box(leg, mid, up - h * 0.62, 0, l + r, 0.3, 0.4)
      b.home()
    })
    this.signs.add(text, style, p.x, p.y + up, p.z, p.yaw, w, h)
  }

  /** A sign on one post beside the road, read by drivers. */
  notice(
    s: number,
    lat: number,
    text: string,
    w: number,
    h: number,
    style: SignStyle = 'warn',
    up = 2.6,
  ) {
    const q = this.site(s, lat)
    this.signs.add(text, style, q.x, q.p.y + up, q.z, q.p.yaw, w, h)
    this.plot.both(q.s, (b) =>
      b.box('#7d5233', q.x, q.p.y + (up - 0.6) / 2, q.z, 0.22, up + 0.4, 0.22),
    )
  }
}

/** Decides where trees and plants may grow. */
export class Grove {
  private keep: { x: number; z: number; r: number }[]
  private taken: number[] = []

  constructor(
    readonly stage: Stage,
    clear: readonly Clearing[],
  ) {
    this.keep = clear.map((c) => {
      const p = stage.sample(c.s)
      return { x: p.x - p.nx * c.lat, z: p.z - p.nz * c.lat, r: c.r }
    })
  }

  /** Is there room, `gap` metres from every other tree? */
  free(x: number, z: number, gap: number) {
    const { keep, taken } = this
    for (const k of keep) if (Math.hypot(k.x - x, k.z - z) < k.r) return false
    for (let i = 0; i < taken.length; i += 2)
      if (Math.hypot(taken[i] - x, taken[i + 1] - z) < gap) return false
    return true
  }

  take(x: number, z: number) {
    this.taken.push(x, z)
  }

  /**
   * A line of trees close behind the fences. `density` is the chance of a tree
   * every 10 m; `out` its distance from the road's edge.
   */
  line(o: {
    density(p: GpSample, side: number): number
    out(p: GpSample, side: number, seed: number): number
    tree(x: number, z: number, seed: number, p: GpSample): void
    seed?: number
    gap?: number
  }) {
    const { stage } = this
    const { samples } = stage.track
    let seed = o.seed ?? 1
    for (let i = 0; i < samples.length; i += 5)
      for (const side of [-1, 1]) {
        const p = samples[i]
        seed += 1.37
        if (hash(seed) > o.density(p, side) * stage.caps.trees) continue
        const lat = side * (reach(p, side) + o.out(p, side, seed))
        const x = p.x - p.nx * lat
        const z = p.z - p.nz * lat
        if (stage.land.nearest(x, z).d < 4.5 || !this.free(x, z, o.gap ?? 3.4))
          continue
        o.tree(x, z, seed, p)
      }
    return seed
  }

  /** Trees at random beyond the roadside, to `reach` metres outside the loop. */
  wood(o: {
    count: number
    tree(x: number, z: number, seed: number): void
    /** Share of the places inside the loop that stay open. */
    meadow?: number
    seed?: number
    near?: number
    far?: number
    margin?: number
    gap?: number
    skip?(x: number, z: number): boolean
  }) {
    const { land } = this.stage
    const m = o.margin ?? 62
    let seed = o.seed ?? 500
    for (let k = 0, made = 0; k < o.count * 9 && made < o.count; k++) {
      seed += 1.71
      const x = land.x0 - m + hash(seed) * (land.x1 - land.x0 + m * 2)
      const z = land.z0 - m + hash(seed * 1.3) * (land.z1 - land.z0 + m * 2)
      const hit = land.nearest(x, z)
      if (hit.d < (o.near ?? 9) || hit.d > (o.far ?? 74)) continue
      const inside = x > land.x0 && x < land.x1 && z > land.z0 && z < land.z1
      if (inside && hash(seed * 4.7) < (o.meadow ?? 0)) continue
      if (o.skip?.(x, z) || !this.free(x, z, o.gap ?? 5)) continue
      o.tree(x, z, seed)
      made++
    }
    return seed
  }
}
