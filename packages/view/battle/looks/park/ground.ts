import type { Room } from '../../../../battle'
import { type Bag, hash, ink, KIND } from '../../../gp/mesh'
import { groundAt } from '../../stock'

/** Lawns, paths and the square in the middle, all of them laid on the hills. */

export type P2 = readonly [number, number]

/** Points round a rectangle with round corners, `by` metres inside a room. */
export function round(room: Room, by: number, corner = room.corner): P2[] {
  const c = Math.max(1, corner - by)
  const [hx, hz] = [room.hx - by, room.hz - by]
  const out: P2[] = []
  const n = 12
  for (const [sx, sz, from] of [
    [1, -1, 0],
    [1, 1, 1],
    [-1, 1, 2],
    [-1, -1, 3],
  ])
    for (let i = 0; i <= n; i++) {
      const a = ((from + i / n) * Math.PI) / 2
      out.push([
        room.x + sx * (hx - c) + Math.sin(a) * c,
        room.z + sz * (hz - c) - Math.cos(a) * c,
      ])
    }
  out.push(out[0])
  return out
}

/** The same line in steps of about `step` metres, with its length so far. */
export function steps(line: readonly P2[], step: number) {
  const out: { x: number; z: number; at: number; dx: number; dz: number }[] = []
  let run = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const [p, q] = [line[i], line[i + 1]]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (l < 1e-3) continue
    const n = Math.max(1, Math.round(l / step))
    const [dx, dz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
    for (let k = 0; k < n + +(i + 2 === line.length); k++)
      out.push({
        x: p[0] + (dx * (l * k)) / n,
        z: p[1] + (dz * (l * k)) / n,
        at: run + (l * k) / n,
        dx,
        dz,
      })
    run += l
  }
  // Corners share the way of both sides.
  const closed =
    Math.hypot(out[0].x - out.at(-1)!.x, out[0].z - out.at(-1)!.z) < 0.01
  return out.map((p, i) => {
    const a = out[i ? i - 1 : closed ? out.length - 2 : 0]
    const b = out[i + 1 < out.length ? i + 1 : closed ? 1 : i]
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1
    return { ...p, dx: (b.x - a.x) / l, dz: (b.z - a.z) / l }
  })
}

/** A path along a line: pavers between two rows of kerb stones. */
export function path(
  b: Bag,
  far: boolean,
  room: Room,
  line: readonly P2[],
  wide: number,
  color: string,
  kerb = '#efe6d2',
) {
  const list = steps(line, far ? 3 : 1.1)
  const cols = far ? 1 : 4
  const y = (x: number, z: number) => groundAt(room, x, z) + 0.03
  const strip = (
    from: number,
    to: number,
    n: number,
    tone: string,
    up: number,
  ) => {
    const c = ink(tone)
    let old: number[] = []
    list.forEach(({ x, z, dx, dz, at }, i) => {
      const now = Array.from({ length: n + 1 }, (_, k) => {
        const lat = from + ((to - from) * k) / n
        const [px, pz] = [x - dz * lat, z + dx * lat]
        const s = 0.94 + 0.1 * hash(Math.floor(at / 1.1) * 3 + k)
        return b.vert(px, y(px, pz) + up, pz, c, s)
      })
      if (i)
        for (let k = 0; k < n; k++)
          b.quad(now[k], old[k], now[k + 1], old[k + 1])
      old = now
    })
  }
  b.kind = KIND.brick
  strip(-wide / 2, wide / 2, cols, color, 0)
  b.kind = KIND.concrete
  for (const s of [-1, 1]) {
    const [p, q] = [(s * wide) / 2 - 0.18, (s * wide) / 2 + 0.18]
    strip(p, q, 1, kerb, 0.03)
  }
}

/** A round square: rings of stone with a star of many points in them. */
export function plaza(
  b: Bag,
  far: boolean,
  room: Room,
  x: number,
  z: number,
  r0: number,
  r1: number,
  up = 0.05,
) {
  const n = far ? 32 : 96
  const rings = far ? 3 : Math.round((r1 - r0) / 0.8)
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < n; i++) {
      const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]
      const [p, q] = [
        r0 + ((r1 - r0) * j) / rings,
        r0 + ((r1 - r0) * (j + 1)) / rings,
      ]
      const u = (j + 0.5) / rings
      // Sixteen points, each narrower the farther out it is.
      const part = Math.abs(((((i + 0.5) / n) * 16) % 1) - 0.5) * 2
      const star = part < 0.86 * (1 - u) + 0.1
      const rim = u > 0.86 || u < 0.07
      const tone = rim ? '#f3ead6' : star ? '#e8a24a' : '#d8c39a'
      b.kind = rim ? KIND.concrete : KIND.brick
      const c = ink(tone)
      const s = 0.95 + 0.09 * hash(i * 3 + j * 17)
      const at = (r: number, a: number) => {
        const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r]
        return b.vert(px, groundAt(room, px, pz) + up, pz, c, s)
      }
      b.quad(at(p, a0), at(p, a1), at(q, a0), at(q, a1))
    }
}

/** Bands that the mower left, brighter where a hill catches the sun. */
export const mown = (x: number, z: number, up = 0) => {
  const k = Math.floor((x * 0.8 + z * 0.6) / 3.2)
  if (up > 0.12) return k % 2 ? '#86c552' : '#76b746'
  return k % 2 ? '#6fb646' : '#63a93d'
}
