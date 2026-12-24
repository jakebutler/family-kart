/**
 * Round letters for neon tubes, paint on a floor and score wheels: each is a
 * few lines in a box one unit high, whose left bottom corner is 0, 0.
 */
export type Line = readonly (readonly [x: number, y: number])[]

const arc = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  from: number,
  to: number,
  n = 10,
): Line =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as const
  })

/** Corners as a string: `0 0, 0.3 1` is a line from the foot to the top. */
const at = (text: string): Line =>
  text.split(',').map((p) => {
    const [x, y] = p.trim().split(' ').map(Number)
    return [x, y] as const
  })
const join = (...parts: Line[]): Line => parts.flat()

/** Width, then its lines. */
type Glyph = readonly [number, ...Line[]]

const GLYPHS: Record<string, Glyph> = {
  A: [0.68, at('0 0, 0.34 1, 0.68 0'), at('0.13 0.34, 0.55 0.34')],
  B: [
    0.58,
    join(at('0 0, 0 1'), arc(0.3, 0.77, 0.24, 0.23, 90, -90), at('0 0.54')),
    join(at('0 0'), arc(0.3, 0.27, 0.28, 0.27, -90, 90), at('0 0.54')),
  ],
  C: [0.62, arc(0.34, 0.5, 0.34, 0.5, 48, 312, 18)],
  D: [
    0.62,
    join(at('0 0, 0 1'), arc(0.2, 0.5, 0.42, 0.5, 90, -90, 14), at('0 0')),
  ],
  E: [0.54, at('0.54 1, 0 1, 0 0, 0.54 0'), at('0 0.52, 0.44 0.52')],
  F: [0.54, at('0.54 1, 0 1, 0 0'), at('0 0.52, 0.44 0.52')],
  G: [
    0.66,
    join(arc(0.34, 0.5, 0.34, 0.5, 48, 340, 18), at('0.66 0.44, 0.38 0.44')),
  ],
  H: [0.62, at('0 0, 0 1'), at('0.62 0, 0.62 1'), at('0 0.5, 0.62 0.5')],
  I: [0.04, at('0.02 0, 0.02 1')],
  J: [0.5, join(at('0.5 1'), arc(0.25, 0.27, 0.25, 0.27, 0, -180))],
  K: [0.6, at('0 0, 0 1'), at('0.58 1, 0 0.42'), at('0.2 0.62, 0.6 0')],
  L: [0.5, at('0 1, 0 0, 0.5 0')],
  M: [0.76, at('0 0, 0.04 1, 0.38 0.3, 0.72 1, 0.76 0')],
  N: [0.62, at('0 0, 0 1, 0.62 0, 0.62 1')],
  O: [0.64, arc(0.32, 0.5, 0.32, 0.5, 90, 450, 24)],
  P: [
    0.56,
    join(at('0 0, 0 1'), arc(0.28, 0.72, 0.28, 0.28, 90, -90), at('0 0.44')),
  ],
  Q: [0.64, arc(0.32, 0.5, 0.32, 0.5, 90, 450, 24), at('0.4 0.26, 0.68 -0.06')],
  R: [
    0.58,
    join(at('0 0, 0 1'), arc(0.28, 0.72, 0.28, 0.28, 90, -90), at('0 0.44')),
    at('0.28 0.44, 0.58 0'),
  ],
  S: [
    0.54,
    join(
      arc(0.27, 0.75, 0.26, 0.25, 35, 270, 12),
      arc(0.27, 0.25, 0.27, 0.25, 90, -145, 12),
    ),
  ],
  T: [0.62, at('0 1, 0.62 1'), at('0.31 1, 0.31 0')],
  U: [
    0.62,
    join(at('0 1'), arc(0.31, 0.31, 0.31, 0.31, 180, 360, 12), at('0.62 1')),
  ],
  V: [0.66, at('0 1, 0.33 0, 0.66 1')],
  W: [0.92, at('0 1, 0.23 0, 0.46 0.75, 0.69 0, 0.92 1')],
  X: [0.62, at('0 1, 0.62 0'), at('0.62 1, 0 0')],
  Y: [0.62, at('0 1, 0.31 0.5, 0.62 1'), at('0.31 0.5, 0.31 0')],
  Z: [0.58, at('0 1, 0.58 1, 0 0, 0.58 0')],
  '0': [0.56, arc(0.28, 0.5, 0.28, 0.5, 90, 450, 22)],
  '1': [0.56, at('0.08 0.76, 0.32 1, 0.32 0')],
  '2': [
    0.56,
    join(arc(0.27, 0.72, 0.27, 0.28, 165, -30, 12), at('0 0, 0.56 0')),
  ],
  '3': [
    0.56,
    join(
      arc(0.26, 0.76, 0.25, 0.24, 150, -90, 12),
      arc(0.26, 0.26, 0.28, 0.26, 90, -150, 12),
    ),
  ],
  '4': [0.6, at('0.42 0, 0.42 1, 0 0.3, 0.6 0.3')],
  '5': [
    0.56,
    join(
      at('0.5 1, 0.08 1, 0.04 0.56'),
      arc(0.26, 0.32, 0.28, 0.32, 110, -145, 14),
    ),
  ],
  '6': [
    0.56,
    join(at('0.44 1, 0.1 0.56'), arc(0.28, 0.3, 0.28, 0.3, 150, 510, 20)),
  ],
  '7': [0.56, at('0 1, 0.56 1, 0.18 0')],
  '8': [
    0.56,
    arc(0.28, 0.76, 0.23, 0.24, 90, 450, 18),
    arc(0.28, 0.26, 0.28, 0.26, 90, 450, 18),
  ],
  '9': [
    0.56,
    join(arc(0.28, 0.7, 0.28, 0.3, -30, 330, 20), at('0.46 0.44, 0.12 0')),
  ],
  '!': [0.06, at('0.03 0.32, 0.03 1'), at('0.03 0, 0.03 0.05')],
  '.': [0.06, at('0.03 0, 0.03 0.05')],
  ',': [0.08, at('0.05 0.06, 0 -0.14')],
  "'": [0.06, at('0.03 0.78, 0.03 1')],
  '-': [0.36, at('0 0.48, 0.36 0.48')],
  '&': [
    0.64,
    join(
      at('0.64 0, 0.16 0.68'),
      arc(0.28, 0.8, 0.17, 0.2, 220, -40, 10),
      arc(0.26, 0.26, 0.26, 0.28, 120, 330, 12),
      at('0.62 0.44'),
    ),
  ],
}

/** The lines of a text, one unit high and centred on 0, 0. */
export function strokes(text: string, gap = 0.22): Line[] {
  const out: Line[] = []
  let x = 0
  for (const c of text) {
    const glyph = GLYPHS[c]
    if (!glyph) {
      x += 0.36
      continue
    }
    const [wide, ...lines] = glyph
    const from = x
    for (const line of lines)
      out.push(line.map(([a, b]) => [a + from, b] as const))
    x += wide + gap
  }
  const half = (x - gap) / 2
  return out.map((line) => line.map(([a, b]) => [a - half, b - 0.5] as const))
}

/** How wide that text is, in units of its height. */
export const widthOf = (text: string, gap = 0.22) =>
  [...text].reduce((w, c) => w + (GLYPHS[c] ? GLYPHS[c][0] + gap : 0.36), -gap)
