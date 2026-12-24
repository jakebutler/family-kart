import { sampleAt } from '../../../../gp/track'
import type { GpSample } from '../../../../gp/types'
import { type Bag, ink } from '../../mesh'
import type { Stage } from '../../stage'
import { MAT } from './kit'
import { strokes } from './strokes'

/** Metres along the road and to the right of its middle. */
export type Dot = readonly [along: number, lat: number]

const p = {} as GpSample

/**
 * Paint on the road, as shapes with sharp edges however near the lens comes.
 * Later shapes lie on earlier ones: give each its `layer`.
 */
export class Paint {
  layer = 0
  kind: number = MAT.gloss
  glow = 0
  phase = 0

  /** `s0` is where 0 metres along lies. */
  constructor(
    private stage: Stage,
    private b: Bag,
    private s0: number,
  ) {}

  private vert([d, lat]: Dot, color: string) {
    sampleAt(this.stage.track, this.s0 + d, p)
    const up = 0.028 + this.layer * 0.013
    return this.b.vert(
      p.x - p.nx * lat,
      p.y - p.ny * lat + up,
      p.z - p.nz * lat,
      ink(color),
    )
  }

  private pen(draw: () => void) {
    const { b } = this
    const old = [b.kind, b.glow, b.phase]
    b.kind = this.kind
    b.glow = this.glow
    b.phase = this.phase
    draw()
    ;[b.kind, b.glow, b.phase] = old
  }

  /** Does the road bend or rise between two places, so that a chord shows? */
  private bends(lo: number, hi: number, lat: number) {
    if (hi - lo < 0.7) return false
    const at = (d: number) => {
      const q = sampleAt(this.stage.track, this.s0 + d, p)
      return [q.x - q.nx * lat, q.y - q.ny * lat, q.z - q.nz * lat] as const
    }
    const [a, b] = [at(lo), at(hi)]
    const n = Math.max(2, Math.ceil((hi - lo) / 2))
    for (let i = 1; i < n; i++) {
      const u = i / n
      const c = at(lo + (hi - lo) * u)
      if (Math.abs(a[1] + (b[1] - a[1]) * u - c[1]) > 0.006) return true
    }
    return false
  }

  /** Triangles for a shape without dents, cut where the road has its seams. */
  private lay(color: string, pts: readonly Dot[]) {
    const fan = (list: readonly Dot[]) => {
      const v = list.map((q) => this.vert(q, color))
      for (let i = 1; i + 1 < v.length; i++) this.b.tri(v[0], v[i], v[i + 1])
    }
    let [lo, hi, l0, l1] = [Infinity, -Infinity, Infinity, -Infinity]
    for (const [d, l] of pts) {
      lo = Math.min(lo, d)
      hi = Math.max(hi, d)
      l0 = Math.min(l0, l)
      l1 = Math.max(l1, l)
    }
    if (!this.bends(lo, hi, l0) && !this.bends(lo, hi, l1)) return fan(pts)
    /** What is left of a shape on one side of a line, across or along. */
    const cut = (
      list: readonly Dot[],
      at: number,
      side: number,
      along: 0 | 1 = 0,
    ) => {
      const out: Dot[] = []
      list.forEach((a, i) => {
        const b = list[(i + 1) % list.length]
        const [p0, p1] = [(a[along] - at) * side, (b[along] - at) * side]
        if (p0 >= 0) out.push(a)
        if (p0 >= 0 !== p1 >= 0) {
          const u = p0 / (p0 - p1)
          const o = along ? 0 : 1
          const w = a[o] + (b[o] - a[o]) * u
          out.push(along ? [w, at] : [at, w])
        }
      })
      return out
    }
    for (let k = Math.floor((this.s0 + lo) / 2 + 1e-6); ; k++) {
      const from = k * 2 - this.s0
      if (from > hi - 1e-6) break
      const piece = cut(cut(pts, from, 1), from + 2, -1)
      if (piece.length < 3) continue
      // On a road that twists, a wide triangle would dive under it.
      const twist = Math.abs(
        this.stage.sample(k * 2).ny - this.stage.sample(k * 2 + 2).ny,
      )
      const lats = piece.map((q) => q[1])
      const [l, r] = [Math.min(...lats), Math.max(...lats)]
      const strips =
        twist * (r - l) < 0.012 ? 1 : Math.min(9, Math.ceil((r - l) / 1.6))
      for (let j = 0; j < strips; j++) {
        const [a, b] = [j, j + 1].map((q) => l + ((r - l) * q) / strips)
        const part = strips < 2 ? piece : cut(cut(piece, a, 1, 1), b, -1, 1)
        if (part.length > 2) fan(part)
      }
    }
  }

  /** A shape that has no dents. */
  poly(color: string, pts: readonly Dot[]) {
    this.pen(() => {
      let area = 0
      pts.forEach(([d, l], i) => {
        const [e, m] = pts[(i + 1) % pts.length]
        area += l * e - m * d
      })
      this.lay(color, area > 0 ? pts : [...pts].reverse())
    })
  }

  /** `long` metres along the road and `wide` across, both from its middle. */
  disc(
    color: string,
    d: number,
    lat: number,
    wide: number,
    long = wide,
    n = 28,
  ) {
    this.poly(
      color,
      Array.from({ length: n }, (_, i): Dot => {
        const a = (i / n) * Math.PI * 2
        return [d + Math.sin(a) * long, lat + Math.cos(a) * wide]
      }),
    )
  }

  ring(
    color: string,
    d: number,
    lat: number,
    r0: number,
    r1: number,
    stretch = 1,
    n = 36,
  ) {
    const r = (r0 + r1) / 2
    const line = Array.from({ length: n + 1 }, (_, i): Dot => {
      const a = (i / n) * Math.PI * 2
      return [d + Math.sin(a) * r * stretch, lat + Math.cos(a) * r]
    })
    this.line(color, line, r1 - r0, false)
  }

  star(
    color: string,
    d: number,
    lat: number,
    r: number,
    points = 5,
    waist = 0.45,
    stretch = 1,
    turn = 0,
  ) {
    const at = (i: number): Dot => {
      const a = ((i / points / 2) * 360 + turn) * (Math.PI / 180)
      const q = i % 2 ? r * waist : r
      return [d + Math.cos(a) * q * stretch, lat + Math.sin(a) * q]
    }
    for (let i = 0; i < points; i++)
      this.poly(color, [[d, lat], at(i * 2 - 1), at(i * 2), at(i * 2 + 1)])
  }

  /** A stroke of paint with round corners. */
  line(color: string, pts: readonly Dot[], wide: number, round = true) {
    const last = pts.length - 1
    const loop =
      Math.hypot(pts[0][0] - pts[last][0], pts[0][1] - pts[last][1]) < 1e-3
    const way = (a: Dot, b: Dot): Dot | null => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return l > 1e-6 ? [(b[0] - a[0]) / l, (b[1] - a[1]) / l] : null
    }
    this.pen(() => {
      const rows = pts.map((q, i): [Dot, Dot] => {
        const a = pts[i ? i - 1 : loop ? last - 1 : 0]
        const c = pts[i < last ? i + 1 : loop ? 1 : last]
        const u = way(a, q) ?? way(q, c) ?? [1, 0]
        const v = way(q, c) ?? u
        const [x, y] = [u[0] + v[0], u[1] + v[1]]
        const l = Math.hypot(x, y) || 1
        // Farther out in a corner, but not without end.
        const k = wide / 2 / Math.max(0.5, (x * u[0] + y * u[1]) / l) / l
        return [
          [q[0] + y * k, q[1] - x * k],
          [q[0] - y * k, q[1] + x * k],
        ]
      })
      for (let i = 0; i < last; i++)
        this.lay(color, [
          rows[i][0],
          rows[i][1],
          rows[i + 1][1],
          rows[i + 1][0],
        ])
    })
    if (!round || loop) return
    for (const q of [pts[0], pts[last]])
      this.disc(color, q[0], q[1], wide / 2, wide / 2, 12)
  }

  /** An arrow that points on. */
  arrow(color: string, d: number, lat: number, wide: number, long: number) {
    const neck = d + long * 0.42
    this.poly(color, [
      [d, lat - wide / 4],
      [neck, lat - wide / 4],
      [neck, lat + wide / 4],
      [d, lat + wide / 4],
    ])
    this.poly(color, [
      [neck, lat - wide / 2],
      [d + long, lat],
      [neck, lat + wide / 2],
    ])
  }

  /** Letters for whoever comes along: `high` runs along the road. */
  text(
    color: string,
    text: string,
    d: number,
    lat: number,
    high: number,
    wide: number,
    thick: number,
  ) {
    for (const line of strokes(text))
      this.line(
        color,
        line.map(([x, y]) => [d + y * high, lat + x * wide] as const),
        thick,
      )
  }
}
