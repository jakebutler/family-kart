// Letters cut from wood, for words on things that move or curve.
import type { Bag } from '../../mesh'

/** Strokes on a grid two wide and four high. */
const STROKES: Record<string, string> = {
  A: '0014 1420 0121',
  B: '0004 0414 1423 2312 0212 1221 2110 1000',
  C: '2414 1403 0301 0110 1020',
  D: '0004 0414 1423 2321 2110 1000',
  E: '2404 0400 0020 0212',
  F: '2404 0400 0212',
  G: '2414 1403 0301 0110 1020 2022 2212',
  H: '0004 2024 0222',
  I: '1014',
  J: '2421 2110 1001',
  K: '0004 2402 0220',
  L: '0400 0020',
  M: '0004 0412 1224 2420',
  N: '0004 0420 2024',
  O: '0103 0314 1423 2321 2110 1001',
  P: '0004 0414 1423 2312 1202',
  R: '0004 0414 1423 2312 1202 1220',
  S: '2414 1403 0312 1221 2110 1000',
  T: '0424 1410',
  U: '0401 0110 1021 2124',
  V: '0410 1024',
  W: '0400 0012 1220 2024',
  Y: '0412 2412 1210',
}

/** Words centred on x, `size` metres high, standing 0.1 m proud of z. */
export function letters(
  b: Bag,
  text: string,
  x: number,
  y: number,
  z: number,
  size: number,
  color: string,
) {
  const u = size / 4
  const step = u * 2.9
  const thick = size * 0.17
  let at = x - ((text.length - 1) * step) / 2
  for (const c of text) {
    for (const s of (STROKES[c] ?? '').split(' ')) {
      if (s.length < 4) continue
      const [x0, y0, x1, y1] = [...s].map(Number)
      const dx = (x1 - x0) * u
      const dy = (y1 - y0) * u
      b.box(
        color,
        at + ((x0 + x1) / 2 - 1) * u,
        y + ((y0 + y1) / 2) * u,
        z,
        Math.hypot(dx, dy) + thick,
        thick,
        0.1,
        { z: Math.atan2(dy, dx) },
      )
    }
    at += step
  }
}
