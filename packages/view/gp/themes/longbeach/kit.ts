import type { GpSample } from '../../../../gp/types'
import { type Bag, hash, KIND } from '../../mesh'
import { lathe } from '../../shapes'
import type { SignLook } from '../../signs'
import type { Site, Stage } from '../../stage'

export const TURQ = '#2fc4bd'
export const LAGOON = '#128a96'
export const CORAL = '#ff7a63'
export const BUTTER = '#ffd66b'
export const CREAM = '#fff4dc'
export const CHROME = '#cfdbe2'
export const NAVY = '#22304f'
export const PINK = '#ff4fa0'
export const CYAN = '#48ecf5'
export const RED = '#e2413a'
export const WHITE = '#fbf7ee'

export const MAT = KIND

/** A ring that lies flat, as thick as a cord. */
export const loop = (
  b: Bag,
  color: string,
  x: number,
  y: number,
  z: number,
  r: number,
  thick: number,
  sides: number,
) =>
  lathe(
    b,
    color,
    x,
    y,
    z,
    [0, 1, 2, 3, 4, 5, 6].map((k): [number, number] => {
      const a = (k / 6) * Math.PI * 2
      return [r + Math.cos(a) * thick, Math.sin(a) * thick]
    }),
    sides,
  )

export type P3 = readonly [number, number, number]

/** Metres east of the start line, and north of it. */
export type Place = {
  /** Height; on the ground if left out. */
  y?: number
  /** Compass bearing its front looks to: 0 north, 90 east. */
  face?: number
  /** The stretch of road it belongs to, if not the nearest. */
  s?: number
}

export function spot(stage: Stage, x: number, n: number, o: Place = {}): Site {
  const p = o.s === undefined ? stage.land.nearest(x, -n).p : stage.sample(o.s)
  return {
    x,
    y: o.y ?? stage.land.height(x, -n),
    z: -n,
    yaw: (((o.face ?? 180) + 180) * Math.PI) / 180,
    s: p.s,
    p,
  }
}

/** A timber or steel bar without ends. */
export function bar(b: Bag, color: string, p: P3, q: P3, r: number, sides = 4) {
  b.tube(color, p[0], p[1], p[2], r, q[0], q[1], q[2], r, sides, false)
}

/** A point beside the road: `lat` to its right and `up` above it. */
export function off(
  p: GpSample,
  lat: number,
  up = 0,
): [number, number, number] {
  return [p.x - p.nx * lat, p.y - p.ny * lat + up, p.z - p.nz * lat]
}

/** Colours of a sign that shines at night. */
export const lookNeon = (
  back: string,
  edge: string,
  text: string,
): SignLook => ({
  back,
  edge,
  ink: text,
  lit: true,
})

export const some = <V>(list: readonly V[], n: number) =>
  list[Math.floor(hash(n) * list.length) % list.length]

/** Letters five dots wide and seven high, each row a number of five bits. */
const FONT: Record<string, readonly number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 25, 21, 21, 19, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14],
  1: [4, 12, 4, 4, 4, 4, 14],
  2: [14, 17, 1, 6, 8, 16, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 1, 17, 14],
  6: [14, 16, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 4, 4, 4],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
  '!': [4, 4, 4, 4, 4, 0, 4],
  ':': [0, 4, 4, 0, 4, 4, 0],
  '.': [0, 0, 0, 0, 0, 0, 4],
}

/**
 * Letters built of solid bars, for signs that change or move. They stand on
 * `y`, centred on `x`, and face +z. `h` is their height in metres.
 */
export function letters(
  b: Bag,
  text: string,
  color: string,
  x: number,
  y: number,
  z: number,
  h: number,
  thick = 0.14,
) {
  const d = h / 7
  const wide = text.length * 6 - 1
  ;[...text].forEach((c, i) => {
    const rows = FONT[c]
    if (!rows) return
    const left = x + (i * 6 - wide / 2) * d
    // Runs across first, then what is left of each column, to save triangles.
    const on = rows.map((r) =>
      Array.from({ length: 5 }, (_, k) => (r >> (4 - k)) & 1),
    )
    const box = (k0: number, k1: number, j0: number, j1: number) =>
      b.box(
        color,
        left + ((k0 + k1 + 1) / 2) * d,
        y + h - ((j0 + j1 + 1) / 2) * d,
        z,
        (k1 - k0 + 1) * d,
        (j1 - j0 + 1) * d,
        thick,
      )
    for (let j = 0; j < 7; j++)
      for (let k = 0; k < 5; k++) {
        if (!on[j][k]) continue
        let e = k
        while (e < 4 && on[j][e + 1]) e++
        let f = j
        if (e === k) while (f < 6 && on[f + 1][k]) f++
        for (let m = k; m <= e; m++) for (let g = j; g <= f; g++) on[g][m] = 0
        box(k, e, j, f)
      }
  })
}

/** A heart on a painted board. */
export function love(
  c: CanvasRenderingContext2D,
  color: string,
  x: number,
  y: number,
  r: number,
) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2
    const v =
      13 * Math.cos(a) -
      5 * Math.cos(2 * a) -
      2 * Math.cos(3 * a) -
      Math.cos(4 * a)
    c.lineTo(x + Math.sin(a) ** 3 * r, y - (v / 16) * r)
  }
  c.fill()
}
