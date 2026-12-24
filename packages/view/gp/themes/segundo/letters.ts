// Letters of one round stroke, for things that move or bend and so cannot
// have a sign.
import type { Bag } from '../../mesh'
import { pipe } from '../../shapes'

type P = readonly [number, number]
/** An arc round (x, y) from one angle to another, in quarters of a turn. */
const arc = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
): P[] => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * 4))
  return Array.from({ length: n + 1 }, (_, i): P => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 2
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]
  })
}

/** Strokes in a box 1 wide and 1.5 tall. */
const GLYPH: Record<string, P[][]> = {
  A: [
    [
      [0, 0],
      [0.5, 1.5],
      [1, 0],
    ],
    [
      [0.18, 0.5],
      [0.82, 0.5],
    ],
  ],
  E: [
    [
      [0.95, 1.5],
      [0.1, 1.5],
      [0.1, 0],
      [0.95, 0],
    ],
    [
      [0.1, 0.78],
      [0.8, 0.78],
    ],
  ],
  G: [
    [...arc(0.5, 0.75, 0.5, 0.75, 0.5, 4), [0.55, 0.75]],
    [
      [1, 0.75],
      [1, 0.1],
    ],
  ],
  H: [
    [
      [0.05, 0],
      [0.05, 1.5],
    ],
    [
      [0.95, 0],
      [0.95, 1.5],
    ],
    [
      [0.05, 0.78],
      [0.95, 0.78],
    ],
  ],
  I: [
    [
      [0.5, 0],
      [0.5, 1.5],
    ],
  ],
  J: [[[0.85, 1.5], [0.85, 0.45], ...arc(0.45, 0.45, 0.4, 0.45, 0, -2)]],
  M: [
    [
      [0, 0],
      [0.06, 1.5],
      [0.5, 0.55],
      [0.94, 1.5],
      [1, 0],
    ],
  ],
  O: [arc(0.5, 0.75, 0.5, 0.75, 0, 4)],
  R: [
    [
      [0.08, 0],
      [0.08, 1.5],
      [0.5, 1.5],
      ...arc(0.55, 1.12, 0.4, 0.38, 1, -1),
      [0.08, 0.74],
    ],
    [
      [0.45, 0.74],
      [0.98, 0],
    ],
  ],
  S: [
    [
      ...arc(0.5, 1.12, 0.42, 0.38, 0.4, 3),
      ...arc(0.5, 0.38, 0.44, 0.38, 1, -1.6),
    ],
  ],
  T: [
    [
      [0, 1.5],
      [1, 1.5],
    ],
    [
      [0.5, 1.5],
      [0.5, 0],
    ],
  ],
  Y: [
    [
      [0, 1.5],
      [0.5, 0.75],
      [1, 1.5],
    ],
    [
      [0.5, 0.75],
      [0.5, 0],
    ],
  ],
}

/** Writes round (0, 0) at depth `z`, letters `1.5 * size` tall, facing +z. */
export function letters(
  b: Bag,
  text: string,
  color: string,
  size: number,
  z = 0,
  thick = 0.13,
) {
  const step = 1.36
  const wide = text.length * step - (step - 1)
  ;[...text].forEach((ch, n) => {
    for (const path of GLYPH[ch] ?? [])
      pipe(
        b,
        color,
        path.map(
          ([x, y]) =>
            [(n * step + x - wide / 2) * size, (y - 0.75) * size, z] as const,
        ),
        thick * size,
        8,
      )
  })
}
