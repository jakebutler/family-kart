// Block letters: planks on a hill, stripes mown into a lawn, or a shout.
const FONT: Record<string, string> = {
  A: '0111010001111111000110001',
  B: '1111010001111101000111110',
  C: '0111110000100001000001111',
  D: '1111010001100011000111110',
  E: '1111110000111101000011111',
  F: '1111110000111101000010000',
  G: '0111110000100111000101111',
  H: '1000110001111111000110001',
  I: '0111000100001000010001110',
  K: '1000110010111001001010001',
  L: '1000010000100001000011111',
  M: '1000111011101011000110001',
  N: '1000111001101011001110001',
  O: '0111010001100011000101110',
  P: '1111010001111101000010000',
  R: '1111010001111101001010001',
  S: '0111110000011100000111110',
  T: '1111100100001000010000100',
  U: '1000110001100011000101110',
  W: '1000110001101011101110001',
  Y: '1000110001011100010000100',
  1: '0010001100001000010001110',
  2: '1111000001011101000011111',
  3: '1111000001011100000111110',
  '!': '0010000100001000000000100',
}

/** Calls back for each stroke: column, row from the top, and its length. */
export function strokes(
  text: string,
  draw: (col: number, row: number, run: number, letter: number) => void,
) {
  ;[...text].forEach((c, n) => {
    const bits = FONT[c]
    if (!bits) return
    for (let r = 0; r < 5; r++)
      for (let i = 0; i < 5; i++) {
        if (bits[r * 5 + i] !== '1') continue
        let run = 1
        while (i + run < 5 && bits[r * 5 + i + run] === '1') run++
        draw(n * 6 + i, r, run, n)
        i += run
      }
  })
}
/** Columns that a line of letters takes. */
export const width = (text: string) => text.length * 6 - 1
