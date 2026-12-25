import { type Bag, hash, ink, KIND, noise2 } from '../../../gp/mesh'
import type { Site } from '../../site'
import { within } from '../../../../battle/space'
import { groundAt } from '../../stock'
import { as, blend, jit, smooth, tone } from './kit'
import { sideOf } from './globe'
import { free } from './rim'

/**
 * Lanes that peep out of the snow: from every door to a square with a picture
 * laid in stones, or to the foot of a ramp. All of it is flat enough to drive over.
 */
export type Lanes = {
  stones: readonly string[]
  /** Boards across the lane instead of stones. */
  boards?: boolean
  /** Where its square is, from the middle of the globe. */
  square: readonly [x: number, z: number]
  /** The picture there: a colour by its bearing and by how far out, 0 to 1. */
  picture(a: number, r: number): string
}
const PI = Math.PI
const SQUARE = 5.2

/** Each town lays the lanes from the doors on its own side of the globe. */
export function drawLanes(
  site: Site,
  i: number,
  towns: readonly (Lanes & { town: string })[],
) {
  const room = site.def.rooms[i]
  const doors = site.def.portals.filter((p) => p.room === i && p.y < 0.6)
  const squares = towns.map((q) => ({
    ...q,
    x: room.x + q.square[0],
    z: room.z + q.square[1],
  }))
  const ramps = site.def.blocks.filter((q) => q.y2 !== undefined)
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
    as(b, KIND.gloss, () => {
      const step = far ? 0.9 : 0.46
      for (const [k, p] of doors.entries()) {
        // Straight out of the door, then round to the nearest square. If it
        // looks at a ramp, the lane leads up to that.
        const [nx, nz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
        const [ex, ez] = [p.x + nx * 19, p.z + nz * 19]
        const look =
          towns.find((t) => sideOf(room, t.town, p.x, p.z) > 0.5) ?? towns[1]
        const ramp = ramps.some((q) => within(q, ex, ez))
        const mid = ramp
          ? { x: ex, z: ez }
          : squares.reduce((q, r) =>
              Math.hypot(r.x - p.x, r.z - p.z) <
              Math.hypot(q.x - p.x, q.z - p.z)
                ? r
                : q,
            )
        const [ax, az] = [p.x + nx * 10, p.z + nz * 10]
        const long = Math.hypot(p.x - mid.x, p.z - mid.z)
        const at = (u: number): [number, number] => [
          (1 - u) ** 2 * p.x + 2 * u * (1 - u) * ax + u * u * mid.x,
          (1 - u) ** 2 * p.z + 2 * u * (1 - u) * az + u * u * mid.z,
        ]
        const wide = 1.7
        const n = Math.round((long * 1.05) / step)
        for (let j = 1; j < n; j++) {
          const [x, z] = at(j / n)
          if (!ramp && Math.hypot(x - mid.x, z - mid.z) < SQUARE + 0.1) break
          const [x1, z1] = at((j + 0.5) / n)
          const l = Math.hypot(x1 - x, z1 - z) || 1
          const [dx, dz] = [(x1 - x) / l, (z1 - z) / l]
          const turn = Math.atan2(dz, dx)
          if (look.boards) {
            if (free(site, i, x, z) < 1.4 || hash(j * 7 + k) < 0.07) continue
            const y = groundAt(room, x, z)
            b.kind = KIND.wood
            b.box(
              tone(look.stones[(j * 7) % look.stones.length], jit(j) * 0.12),
              x,
              y + 0.004,
              z,
              step * 0.84,
              0.05,
              4.2 + jit(j * 3 + k) * 0.5,
              { y: -turn + jit(j * 5) * 0.04 },
            )
            b.kind = KIND.gloss
            continue
          }
          // Near the door its light lies on the stones.
          const shine = smooth(19, 4, Math.hypot(x - p.x, z - p.z))
          const m = far ? 3 : 7
          for (let q = 0; q <= m; q++) {
            const v = (q / m) * 2 - 1 + (j % 2) / m
            const [px, pz] = [
              x - dz * v * wide + jit(j * 9 + q) * 0.05,
              z + dx * v * wide + jit(j * 5 + q) * 0.05,
            ]
            // Snow has drifted over the edges, and over whole stretches.
            const drift =
              noise2(px * 0.5 + 9, pz * 0.5) + 0.5 * v * v + jit(j + q) * 0.12
            if (drift > 0.92 || free(site, i, px, pz) < 0.4) continue
            stone(
              px,
              pz,
              step * 0.47,
              (wide / m) * 0.92,
              turn + jit(j * 3 + q) * 0.12,
              blend(
                tone(
                  look.stones[(j * 5 + q * 3 + k) % look.stones.length],
                  jit(j * 11 + q) * 0.1,
                ),
                p.color,
                shine * 0.8,
              ),
            )
          }
        }
      }
      // Rings of stones round a round one in the middle.
      for (const { x, z, picture } of squares) {
        stone(x, z, 0.3, 0.3, 0, picture(0, 0))
        const rings = far ? 5 : 13
        for (let j = 1; j <= rings; j++) {
          const r = (j / rings) * SQUARE
          const n = Math.round((2 * PI * r) / (far ? 1 : 0.44))
          for (let k = 0; k < n; k++) {
            const a = ((k + (j % 2) / 2) / n) * PI * 2
            stone(
              x + Math.sin(a) * r,
              z - Math.cos(a) * r,
              (SQUARE / rings) * 0.46,
              (PI * r) / n - 0.012,
              a - PI / 2,
              tone(picture(a, j / rings), jit(j * 31 + k) * 0.07),
            )
          }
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
