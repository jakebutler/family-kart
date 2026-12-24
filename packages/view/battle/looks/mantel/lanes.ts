import { type Bag, hash, ink, KIND, noise2 } from '../../../gp/mesh'
import type { Site } from '../../site'
import { groundAt } from '../../stock'
import { as, jit, smooth, tone } from './kit'
import { bed } from './litter'
import { free } from './rim'

/**
 * Lanes that peep out of the snow: from every door to a square in the middle
 * with a picture laid in stones. All of it is flat enough to drive over.
 */
export type Lanes = {
  stones: readonly string[]
  /** Boards across the lane instead of stones. */
  boards?: boolean
  /** Hairpins where it is steep, with flowers in every bend. */
  crooked?: boolean
  /** The picture: a colour by its bearing and by how far out, 0 to 1. */
  picture(a: number, r: number): string
}
const PI = Math.PI
const SQUARE = 3.4

/** The spot nearest to the middle where the square has room. */
function squareOf(site: Site, i: number) {
  const { x, z } = site.def.rooms[i]
  let best = { x, z, d: -9, far: 0 }
  for (let k = 0; k < 260; k++) {
    const far = Math.sqrt(k / 260) * 18
    const [p, q] = [x + Math.cos(k * 2.4) * far, z + Math.sin(k * 2.4) * far]
    const d = Math.min(free(site, i, p, q), SQUARE + 0.3)
    if (d > best.d + 0.05) best = { x: p, z: q, d, far }
  }
  return best
}

/** Sends a way to and fro across the slope, wherever there is one. */
function hairpins(
  at: (u: number) => [number, number],
  long: number,
  high: (x: number, z: number) => number,
) {
  const n = 240
  const line: [number, number][] = []
  const bends: [number, number][] = []
  let turn = 0
  let was = 0
  for (let k = 0; k <= n; k++) {
    const [x, z] = at(k / n)
    const [p, q] = at(Math.min(1, (k + 1) / n))
    const l = Math.hypot(p - x, q - z) || 1
    const [dx, dz] = [(p - x) / l, (q - z) / l]
    const slope = Math.abs(high(x + dx, z + dz) - high(x - dx, z - dz)) / 2
    const steep = smooth(0.07, 0.2, slope)
    turn += ((long / n) * (2 * PI)) / 6
    const side = Math.sin(turn)
    const out = 2.3 * steep * side
    line.push([x - dz * out, z + dx * out])
    // The bed is on the inside of the bend, where the street turns round it.
    if (steep > 0.6 && Math.sign(Math.cos(turn)) !== was && k) {
      const o = -side * 1.5
      bends.push([x - dz * o, z + dx * o])
    }
    was = Math.sign(Math.cos(turn))
  }
  const far = [0]
  for (let k = 1; k <= n; k++)
    far.push(
      far[k - 1] +
        Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]),
    )
  const all = far[n]
  return {
    long: all,
    bends,
    at(u: number): [number, number] {
      let k = 1
      while (k < n && far[k] < u * all) k++
      const t = (u * all - far[k - 1]) / (far[k] - far[k - 1] || 1)
      return [
        line[k - 1][0] + (line[k][0] - line[k - 1][0]) * t,
        line[k - 1][1] + (line[k][1] - line[k - 1][1]) * t,
      ]
    },
  }
}

export function drawLanes(site: Site, i: number, look: Lanes) {
  const room = site.def.rooms[i]
  const mid = squareOf(site, i)
  const doors = site.def.portals.filter((p) => p.room === i && p.y < 0.6)
  site.both(i, (b, far) => {
    b.away = 2.5
    /** A pebble: a low dome with as many corners as it needs. */
    const stone = (
      x: number,
      z: number,
      w: number,
      d: number,
      turn: number,
      c: string,
    ) => {
      const hue = ink(c)
      const n = far ? 4 : 7
      const y = groundAt(room, x, z)
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
      const top = b.vert(x, y + 0.032, z, hue, 1.05)
      const rim = Array.from({ length: n }, (_, k) => {
        const a = (k / n) * PI * 2 + 0.4
        const [u, v] = [Math.cos(a) * w, Math.sin(a) * d]
        const [px, pz] = [x + u * cos - v * sin, z + u * sin + v * cos]
        return b.vert(px, groundAt(room, px, pz) + 0.006, pz, hue, 0.8)
      })
      for (let k = 0; k < n; k++) b.tri(top, rim[(k + 1) % n], rim[k])
    }
    as(b, look.boards ? KIND.wood : KIND.gloss, () => {
      const step = far ? 0.9 : 0.46
      for (const [k, p] of doors.entries()) {
        // Straight out of the door, then round to the square.
        const [nx, nz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
        const sign = (room.x - p.x) * nx + (room.z - p.z) * nz > 0 ? 1 : -1
        const [ax, az] = [p.x + nx * sign * 9, p.z + nz * sign * 9]
        const long = Math.hypot(p.x - mid.x, p.z - mid.z)
        const at = (u: number): [number, number] => [
          (1 - u) ** 2 * p.x + 2 * u * (1 - u) * ax + u * u * mid.x,
          (1 - u) ** 2 * p.z + 2 * u * (1 - u) * az + u * u * mid.z,
        ]
        const way = look.crooked
          ? hairpins(at, long, (x, z) => groundAt(room, x, z))
          : { at, long: long * 1.08, bends: [] }
        const n = Math.round(way.long / step)
        for (const [q, [x, z]] of way.bends.entries())
          if (Math.hypot(x - mid.x, z - mid.z) > SQUARE + 1)
            if (free(site, i, x, z) > 0.9)
              bed(b, far, x, groundAt(room, x, z), z, q)
        for (let j = 1; j < n; j++) {
          const [x, z] = way.at(j / n)
          if (Math.hypot(x - mid.x, z - mid.z) < SQUARE + 0.1) break
          const [x1, z1] = way.at((j + 0.5) / n)
          const l = Math.hypot(x1 - x, z1 - z) || 1
          const [dx, dz] = [(x1 - x) / l, (z1 - z) / l]
          const turn = Math.atan2(dz, dx)
          if (look.boards) {
            if (free(site, i, x, z) < 1.4 || hash(j * 7 + k) < 0.07) continue
            const y = groundAt(room, x, z)
            b.box(
              tone(look.stones[(j * 7) % look.stones.length], jit(j) * 0.12),
              x,
              y + 0.004,
              z,
              step * 0.84,
              0.05,
              2.5 + jit(j * 3 + k) * 0.35,
              { y: -turn + jit(j * 5) * 0.04 },
            )
            continue
          }
          const m = far ? 2 : 5
          for (let q = 0; q <= m; q++) {
            const v = (q / m) * 2 - 1 + (j % 2) / m
            const [px, pz] = [
              x - dz * v * 1.2 + jit(j * 9 + q) * 0.05,
              z + dx * v * 1.2 + jit(j * 5 + q) * 0.05,
            ]
            // Snow has drifted over the edges, and over whole stretches.
            const drift =
              noise2(px * 0.5 + 9, pz * 0.5) + 0.5 * v * v + jit(j + q) * 0.12
            if (drift > 0.92 || free(site, i, px, pz) < 0.4) continue
            stone(
              px,
              pz,
              step * 0.47,
              (1.2 / m) * 0.92,
              turn + jit(j * 3 + q) * 0.12,
              tone(
                look.stones[(j * 5 + q * 3 + k) % look.stones.length],
                jit(j * 11 + q) * 0.1,
              ),
            )
          }
        }
      }
      if (mid.d < SQUARE - 0.2) return
      // Rings of stones round a round one in the middle.
      stone(mid.x, mid.z, 0.3, 0.3, 0, look.picture(0, 0))
      const rings = far ? 4 : 9
      for (let j = 1; j <= rings; j++) {
        const r = (j / rings) * SQUARE
        const n = Math.round((2 * PI * r) / (far ? 0.9 : 0.42))
        for (let k = 0; k < n; k++) {
          const a = ((k + (j % 2) / 2) / n) * PI * 2
          stone(
            mid.x + Math.sin(a) * r,
            mid.z - Math.cos(a) * r,
            (SQUARE / rings) * 0.46,
            (PI * r) / n - 0.012,
            a - PI / 2,
            tone(look.picture(a, j / rings), jit(j * 31 + k) * 0.07),
          )
        }
      }
    })
    b.away = 0
  })
}

const wave = (a: number, n: number) => Math.abs(((a * n) / (PI * 2)) % 1)

/** A flake of snow in blue and white. */
export const flake = (a: number, r: number) => {
  const p = Math.abs(wave(a, 6) - 0.5) * 2
  const arm = p > 1 - 0.16 / Math.max(0.16, r)
  const twig =
    (Math.abs(r - 0.55) < 0.07 || Math.abs(r - 0.8) < 0.07) && p > 0.5
  if (r > 0.95) return '#d9a441'
  return arm || twig || r < 0.12 ? '#f7fbff' : r > 0.5 ? '#2a6fb0' : '#4a94d0'
}
/** Half an orange. */
export const slice = (a: number, r: number) => {
  if (r > 0.95) return '#e8741a'
  if (r > 0.84 || r < 0.15) return '#fff3d6'
  // Eight segments, and between them skin that is as thick all the way out.
  const side = Math.abs(wave(a + 0.05, 8) - 0.5) * 2
  return (1 - side) * r > 0.16 ? '#ff8f1f' : '#fff3d6'
}
/** A starfish on the sand, in a ring of sea. */
export const star = (a: number, r: number) => {
  if (r > 0.95) return '#fff4e2'
  const p = Math.abs(wave(a, 5) - 0.5) * 2
  return r < 0.34 + 0.5 * p ** 1.6
    ? p > 0.8
      ? '#ffb199'
      : '#ff7a59'
    : '#2aa3a8'
}
/** The wheel of a compass in red, black and gold. */
export const rose = (a: number, r: number) => {
  if (r > 0.95) return '#c0432e'
  if (r < 0.14) return '#ffd46a'
  const p = Math.abs(wave(a, 4) - 0.5) * 2
  const q = Math.abs(wave(a + PI / 4, 4) - 0.5) * 2
  if (r < 0.2 + 0.72 * p ** 2.4) return '#c0432e'
  if (r < 0.2 + 0.5 * q ** 2.4) return '#d9a441'
  return r > 0.78 ? '#4a4e68' : '#e9e2d6'
}
