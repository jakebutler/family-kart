/**
 * Which triangles of a shape can be seen from outside. The rest are buried in
 * it. When the shape has changed, `mark` no longer matches and every triangle
 * is drawn.
 */
export type Shown = {
  /** Tells whether the shape is still the same. */
  mark: number
  /** One bit for each triangle, six in a character. */
  bits: string
}

/**
 * The same for the joints of every kart, by the mark of each joint's shape, so
 * that drivers and outfits share what they have in common. Made by
 * `node tools/gp-sight.mjs karts` whenever one of those shapes changes.
 */
export type ShownJoints = Readonly<Record<string, string>>

const FIRST = 40
const BACKSLASH = 92

export function markOf(points: ArrayLike<number>) {
  let h = points.length
  // The shift keeps round numbers away from where rounding turns.
  for (let i = 0; i < points.length; i++)
    h = (Math.imul(h, 31) + Math.round(points[i] * 512 + 0.137)) >>> 0
  return h
}

export function writeShown(
  flags: ArrayLike<unknown>,
  points: ArrayLike<number>,
): Shown {
  let bits = ''
  for (let i = 0; i < flags.length; i += 6) {
    let n = FIRST
    for (let k = 0; k < 6; k++) if (flags[i + k]) n += 1 << k
    bits += String.fromCharCode(n >= BACKSLASH ? n + 1 : n)
  }
  return { mark: markOf(points), bits }
}

/** A flag for each triangle, or null when the shape has changed. */
export function readShown(
  shown: Shown | undefined,
  points: ArrayLike<number>,
  triangles: number,
) {
  if (!shown || shown.mark !== markOf(points)) return null
  return readBits(shown.bits, triangles)
}

export function readBits(bits: string | undefined, triangles: number) {
  if (bits?.length !== Math.ceil(triangles / 6)) return null
  const flags = new Uint8Array(triangles)
  for (let i = 0; i < triangles; i++) {
    const code = bits.charCodeAt(Math.floor(i / 6))
    const n = code - FIRST - (code > BACKSLASH ? 1 : 0)
    flags[i] = (n >> (i % 6)) & 1
  }
  return flags
}
