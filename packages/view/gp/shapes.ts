import { type Bag, ink } from './mesh'

export { ball, hoop, lathe, pipe, plate } from './forms'

type P3 = readonly [number, number, number]

/** Points along a cable that hangs between two ends. */
export function hang(p: P3, q: P3, sag: number, n: number): P3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    return [
      p[0] + (q[0] - p[0]) * u,
      p[1] + (q[1] - p[1]) * u - sag * 4 * u * (1 - u),
      p[2] + (q[2] - p[2]) * u,
    ] as const
  })
}

/** A roof with two slopes and closed ends. The ridge runs along z. */
export function roof(
  b: Bag,
  color: string,
  y: number,
  w: number,
  d: number,
  rise: number,
  wall = color,
  over = 0.5,
) {
  const half = w / 2
  const drop = (rise / half) * over
  const thick = 0.28
  const [c, e] = [ink(color), ink(wall)]
  const z = d / 2 + over
  for (const s of [-1, 1]) {
    const eave = [s * (half + over), y - drop] as const
    const quad = (up: number, flip: boolean, shade: number) => {
      const v = [
        b.vert(eave[0], eave[1] + up, z, c, shade),
        b.vert(0, y + rise + up, z, c, shade),
        b.vert(eave[0], eave[1] + up, -z, c, shade),
        b.vert(0, y + rise + up, -z, c, shade),
      ]
      if (flip) b.quad(v[1], v[0], v[3], v[2])
      else b.quad(v[0], v[1], v[2], v[3])
    }
    quad(thick, s > 0, 1.04)
    quad(0, s < 0, 0.7)
    // The eave and the two verges.
    b.box(color, eave[0], eave[1] + thick / 2, 0, 0.12, thick + 0.12, z * 2)
    const len = Math.hypot(half + over, rise + drop)
    const a = Math.atan2(rise + drop, half + over)
    for (const end of [-z, z])
      b.box(
        color,
        eave[0] / 2,
        (eave[1] + y + rise) / 2 + thick / 2,
        end,
        len,
        thick + 0.08,
        0.14,
        { z: -s * a },
      )
  }
  for (const [end, s] of [
    [d / 2, 1],
    [-d / 2, -1],
  ]) {
    const v = [
      b.vert(-half * s, y, end, e, 0.95),
      b.vert(half * s, y, end, e, 0.95),
      b.vert(0, y + rise, end, e),
    ]
    b.tri(v[0], v[1], v[2])
  }
}
