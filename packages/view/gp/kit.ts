import { type Bag, hash, ink, KIND } from './mesh'
import { person } from './people'
import { ball, pipe } from './shapes'

/** Lamplight behind a window. */
export const LAMP = '#ffe9a8'

const TRIM = '#fff3dc'
export function windows(
  b: Bag,
  x0: number,
  x1: number,
  y: number,
  z: number,
  n: number,
  w = 1.2,
  h = 1.4,
) {
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1)
    const { kind } = b
    b.kind = KIND.gloss
    for (const s of [-1, 1])
      b.box(TRIM, x + s * (w / 2 + 0.09), y, z + 0.03, 0.18, h + 0.02, 0.2)
    b.box(TRIM, x, y + h / 2 + 0.1, z + 0.04, w + 0.44, 0.2, 0.24)
    b.box(TRIM, x, y - h / 2 - 0.08, z + 0.07, w + 0.5, 0.15, 0.32)
    b.box(TRIM, x, y, z + 0.08, 0.06, h, 0.08)
    b.box(TRIM, x, y + h * 0.12, z + 0.08, w, 0.06, 0.08)
    b.kind = KIND.glass
    b.glow = 0.55
    b.box(LAMP, x, y, z + 0.02, w, h, 0.1)
    b.glow = 0
    b.kind = kind
  }
}

export function gable(
  b: Bag,
  color: string,
  y: number,
  w: number,
  d: number,
  rise: number,
) {
  const a = Math.atan2(rise, w / 2)
  const len = Math.hypot(rise, w / 2) + 0.5
  for (const s of [-1, 1])
    b.box(color, (s * w) / 4, y + rise / 2, 0, len, 0.32, d, { z: -s * a })
}

export function balloon(b: Bag, far: boolean, n: number) {
  const tones = [
    ['#e5382f', '#ffc531'],
    ['#2f7fd0', '#fff3dc'],
  ][n % 2]
  const gores = far ? 8 : 12
  const cuts = far ? 1 : 4
  const rows = far ? 6 : 16
  b.phase = n * 0.4
  b.sway = 0.5
  b.kind = KIND.fabric
  // Cloth that swells between its seams.
  const at = (j: number, k: number) => {
    const u = j / rows
    const t = u * Math.PI * 0.86 + 0.14 * Math.PI
    const a = (k / (gores * cuts)) * Math.PI * 2
    const w = Math.abs(Math.sin(((k / cuts) % 1) * Math.PI))
    const pear = u < 0.45 ? 0.82 + 0.18 * (u / 0.45) : 1
    const r = 4.65 * Math.sin(t) ** 0.92 * pear * (1 + 0.045 * w)
    return [
      Math.cos(a) * r,
      6.9 - 6.3 * Math.cos(t) * (u < 0.5 ? 1.17 : 0.88),
      Math.sin(a) * r,
    ] as const
  }
  for (let g = 0; g < gores; g++)
    for (let j = 0; j < rows; j++) {
      const band = !far && (j === 8 || j === 9)
      const c = ink(band ? tones[(g + 1) % 2] : tones[g % 2])
      const row = (r: number) =>
        Array.from({ length: cuts + 1 }, (_, k) => {
          const [x, y, z] = at(r, g * cuts + k)
          return b.vert(x, y, z, c, 0.86 + 0.2 * (r / rows))
        })
      const [p, q] = [row(j), row(j + 1)]
      for (let k = 0; k < cuts; k++) b.quad(p[k + 1], p[k], q[k + 1], q[k])
    }
  b.kind = KIND.straw
  if (far) {
    b.box('#a9713f', 0, -2.4, 0, 1.7, 1.3, 1.7)
    b.kind = KIND.plain
    b.sway = 0
    return
  }
  const { bevel } = b
  b.bevel = 0.16
  b.box('#a9713f', 0, -2.4, 0, 1.6, 1.2, 1.6)
  b.bevel = bevel
  b.kind = KIND.fabric
  const [w, y] = [0.8, -1.78]
  pipe(
    b,
    '#6e4630',
    [
      [-w, y, -w],
      [w, y, -w],
      [w, y, w],
      [-w, y, w],
      [-w, y, -w],
    ],
    0.075,
    7,
  )
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const [px, py, pz] = [x * 1.32, 1.35, z * 1.32]
      b.tube('#5a4030', x * w, y, z * w, 0.025, px, py, pz, 0.02, 5)
      // Bags of sand over the side.
      ball(b, '#e0cfa4', x * 0.45, -2.35, z * 0.86, 0.16, 0.22, 9, 6)
    }
  b.kind = KIND.steel
  b.tube('#8f98a2', 0, -0.9, 0, 0.16, 0, -0.55, 0, 0.22, 10)
  b.glow = 1
  ball(b, '#ffb347', 0, -0.2, 0, 0.17, 0.42, 9, 7)
  b.glow = 0
  b.kind = KIND.plain
  b.sway = 0
}

export function stand(b: Bag, far: boolean) {
  b.kind = KIND.planks
  for (let row = 0; row < 4; row++) {
    const [y, z] = [0.4 + row * 0.5, -row * 0.95]
    const c = row % 2 ? '#2f7fd0' : '#4a94dc'
    if (far) {
      b.box(c, 0, y, z, 13, 0.24, 0.98)
      continue
    }
    // A bench of three boards, and the deck where feet rest.
    for (let k = 0; k < 3; k++)
      b.box(c, 0, y + 0.08, z - 0.3 + k * 0.155, 13, 0.05, 0.14)
    b.box('#a9764a', 0, y - 0.24, z + 0.2, 13, 0.06, 0.62)
    for (let k = 0; k < 6; k++)
      b.box('#5f6875', -6 + k * 2.4, y - 0.1, z - 0.15, 0.07, 0.34, 0.4)
  }
  b.box('#7d5233', 0, 0.5, -2.1, 13, 1.2, 4.6)
  b.kind = KIND.gloss
  for (const x of [-6.2, 6.2]) {
    b.tube('#fff3dc', x, 0, -3.6, 0.13, x, 5.4, -3.6, 0.11, 8)
    b.tube('#fff3dc', x, 0, 1, 0.11, x, 4.2, 1, 0.1, 8)
  }
  // An awning that hangs between its rails, with a fringe.
  b.kind = KIND.fabric
  const n = far ? 1 : 9
  const cuts = far ? 1 : 8
  for (let i = 0; i < n; i++) {
    const c = ink(i % 2 ? '#fff8ec' : '#e5382f')
    const [x0, x1] = [-6.75 + (13.5 * i) / n, -6.75 + (13.5 * (i + 1)) / n]
    const row = (u: number, drop = 0, dim = 1) => {
      const z = 1.6 - 6 * u
      const y = 4.3 + 1.1 * u - 0.28 * Math.sin(u * Math.PI) - drop
      return [b.vert(x0, y, z, c, dim), b.vert(x1, y, z, c, dim)]
    }
    for (let k = 0; k < cuts; k++) {
      const [p, q] = [row(k / cuts), row((k + 1) / cuts)]
      b.sheet(p[0], p[1], q[1])
      b.sheet(p[0], q[1], q[0])
    }
    if (far) continue
    const [p, q] = [row(0, 0, 0.95), row(0, 0.34, 0.85)]
    const tip = b.vert((x0 + x1) / 2, 3.72, 1.6, c, 0.8)
    b.sheet(p[0], p[1], q[1])
    b.sheet(p[0], q[1], q[0])
    b.sheet(q[0], q[1], tip)
  }
  b.kind = KIND.plain
}

/** Somebody who cheers. `far` no longer matters: see people.ts. */
export function fan(
  b: Bag,
  x: number,
  y: number,
  z: number,
  seed: number,
  _far?: boolean,
) {
  person(b, seed, { x, y, z, turn: (hash(seed * 4.1) - 0.5) * 0.7 })
}
