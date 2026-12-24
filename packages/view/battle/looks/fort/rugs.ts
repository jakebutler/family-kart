import { type Bag, hash, ink, KIND } from '../../../gp/mesh'
import type { Corner } from './corners'

/** Knitted, woven and tufted: a carpet of its own in every quarter. */

type Paint = (u: number, v: number) => string

/** A carpet from x0, z0 to x1, z1, coloured stitch by stitch. */
export function rug(
  b: Bag,
  far: boolean,
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  paint: Paint,
  y = 0.045,
) {
  const cell = far ? 1.4 : 0.25
  const [w, l] = [x1 - x0, z1 - z0]
  const [nx, nz] = [Math.round(w / cell), Math.round(l / cell)]
  const patch = (a: number, d: number, e: number, f: number, tone: string) => {
    const c = ink(tone)
    const k = 0.96 + 0.08 * hash(a * 7 + e * 3)
    const put = (x: number, z: number) => b.vert(x, y, z, c, k)
    b.quad(put(a, f), put(d, f), put(a, e), put(d, e))
  }
  b.kind = KIND.carpet
  for (let j = 0; j < nz; j++) {
    const [e, f] = [z0 + (j * l) / nz, z0 + ((j + 1) * l) / nz]
    const at = (i: number) => paint((i + 0.5) / nx, (j + 0.5) / nz)
    // Stitches of one colour side by side are one piece, up to two metres.
    for (let i = 0; i < nx;) {
      const tone = at(i)
      let to = i + 1
      while (to < nx && to - i < 8 && at(to) === tone) to++
      patch(x0 + (i * w) / nx, x0 + (to * w) / nx, e, f, tone)
      i = to
    }
  }
  if (far) return
  // A fringe at both short ends.
  b.kind = KIND.fabric
  const c = ink('#efe4cc')
  for (const [x, s] of [
    [x0, -1],
    [x1, 1],
  ])
    for (let z = z0 + 0.1; z < z1; z += 0.32) {
      const out = x + s * (0.4 + 0.15 * hash(z))
      const g = (hash(z * 3) - 0.5) * 0.2
      const v = [
        b.vert(x, y, z + 0.09, c),
        b.vert(out, y - 0.03, z + 0.06 + g, c),
        b.vert(x, y, z - 0.09, c),
        b.vert(out, y - 0.03, z - 0.06 + g, c),
      ]
      if (s > 0) b.quad(v[0], v[1], v[2], v[3])
      else b.quad(v[1], v[0], v[3], v[2])
    }
}

/** A braided mat round the middle of the room. */
export function mat(b: Bag, far: boolean, r: number, tones: readonly string[]) {
  const rings = Math.round(r / (far ? 1.6 : 0.55))
  const n = far ? 36 : 96
  b.kind = KIND.carpet
  for (let j = 0; j < rings; j++) {
    const [r0, r1] = [(j / rings) * r, ((j + 1) / rings) * r]
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      const c = ink(tones[Math.floor((j / rings) * 11) % tones.length])
      const k = (i + j) % 2 ? 1.05 : 0.9
      const y = 0.05
      const at = (q: number, a: number) =>
        b.vert(Math.cos(a) * q, y, Math.sin(a) * q, c, k)
      b.quad(at(r0, a1), at(r0, a0), at(r1, a1), at(r1, a0))
    }
  }
}

const near = (u: number, at: number, by: number) => Math.abs(u - at) < by

/** What is on the carpet of each corner. */
export const PATTERNS: Record<Corner['key'], (c: Corner) => Paint> = {
  // A jumper pattern: zigzags, hearts and a wide border.
  castle: (c) => (u, v) => {
    const e = Math.min(u, 1 - u, v, 1 - v)
    if (e < 0.025) return '#f3e6d0'
    if (e < 0.06) return c.deep
    const row = Math.floor(v * 9)
    const [x, y] = [(u * 16) % 1, (v * 9) % 1]
    if (row % 3 === 0)
      return near(y, 0.5, 0.17 + 0.3 * Math.abs(x - 0.5)) &&
        near(y, 0.2 + Math.abs(x - 0.5) * 1.2, 0.2)
        ? '#f3e6d0'
        : c.hue
    if (row % 3 === 1) {
      const [p, q] = [Math.abs(x - 0.5) * 2, 1 - y]
      const inside =
        q > 0.2 + p * 0.55 &&
        q < 0.86 - 0.5 * (p - 0.45) ** 2 - (p < 0.12 ? 0.2 : 0)
      return inside && p < 0.86 ? '#f3e6d0' : '#a82a22'
    }
    return (Math.floor(u * 48) + Math.floor(v * 45)) % 2 ? c.hue : c.pale
  },
  // The way to the moon and back.
  rocket: (c) => (u, v) => {
    const e = Math.min(u, 1 - u, v, 1 - v)
    if (e < 0.03) return c.pale
    if (e < 0.05) return '#101d4a'
    const planets: [number, number, number, string, string][] = [
      [0.26, 0.3, 0.12, '#f0a01e', '#ffd27a'],
      [0.72, 0.62, 0.17, '#d8542c', '#ff9a68'],
      [0.8, 0.2, 0.07, '#e9e6dc', '#bdb9ac'],
      [0.32, 0.76, 0.09, '#3fae8a', '#8ae0b8'],
    ]
    for (const [x, y, r, p, q] of planets) {
      const [dx, dy] = [(u - x) * 1.1, v - y]
      const d = Math.hypot(dx, dy)
      if (r > 0.11 && near(dy, -dx * 0.35, 0.018) && d < r * 1.75)
        return '#fff0c0'
      if (d < r) return Math.sin(dy * 90 + dx * 18) > 0.35 ? q : p
    }
    if (hash(Math.floor(u * 50) * 13 + Math.floor(v * 46)) > 0.965)
      return '#ffe9a0'
    return (Math.floor(u * 12) + Math.floor(v * 11)) % 2 ? '#1c2f72' : '#20377f'
  },
  // The sea in rows, with a sun in the middle.
  lighthouse: (c) => (u, v) => {
    const e = Math.min(u, 1 - u, v, 1 - v)
    if (e < 0.03) return c.deep
    const [dx, dy] = [(u - 0.5) * 1.1, v - 0.5]
    const d = Math.hypot(dx, dy)
    if (d < 0.15) return '#ffcf4a'
    const a = Math.atan2(dy, dx)
    if (d < 0.26 && Math.sin(a * 12) > 0.1) return c.hue
    const k = Math.floor(v * 13 + 0.45 * Math.sin(u * 38))
    return ['#f6e7c0', '#f3d58e', '#f6e7c0', '#7fb9c9'][((k % 4) + 4) % 4]
  },
  // A town for small cars: roads, meadows and a pond.
  dinosaur: (c) => (u, v) => {
    const e = Math.min(u, 1 - u, v, 1 - v)
    if (e < 0.025) return c.deep
    const [dx, dy] = [(u - 0.5) * 1.1, v - 0.48]
    const d = Math.hypot(dx * 0.9, dy)
    const on = (q: number, w: number) => near(q, 0, w)
    const loop = d - 0.29
    if (on(loop, 0.008) && Math.sin(Math.atan2(dy, dx) * 22) > 0)
      return '#fff6d8'
    if (on(loop, 0.052)) return '#6b6f78'
    const lane = u - 0.5 - 0.06 * Math.sin(v * 7)
    if (d > 0.3 && on(lane, 0.007) && Math.sin(v * 70) > 0) return '#fff6d8'
    if (d > 0.3 && on(lane, 0.05)) return '#6b6f78'
    if (Math.hypot(dx - 0.02, dy + 0.02) < 0.12) return '#5fb4d8'
    if (Math.hypot(dx - 0.02, dy + 0.02) < 0.14) return '#e9d9a0'
    const g = hash(Math.floor(u * 11) * 5 + Math.floor(v * 10) * 17)
    return g > 0.6 ? '#7cc064' : g > 0.12 ? '#6ab158' : '#f0c84a'
  },
}
