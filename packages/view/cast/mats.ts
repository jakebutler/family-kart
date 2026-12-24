/**
 * What a part of a driver or a kart is made of. The shader in `gp/coat.ts`
 * reads it at each corner; one shape has one material.
 *
 * `gloss` is 0 dull to 1 polished, `fur` a length in metres, and `wear` means:
 */
export const MAT = {
  /** Soft plastic and painted wood. */
  plain: 0,
  /** `wear`: how far the hairs lie down, 0 on end to 1 flat. */
  fur: 1,
  /** Woven cloth. `wear`: 0 fine cotton, 0.5 denim, 1 canvas. */
  cloth: 2,
  /** Knitted wool, in rows along the shape's `uv`. */
  knit: 3,
  leather: 4,
  /** Car paint under a clear coat. `wear`: flakes. */
  paint: 5,
  /** `gloss` 1 is chrome. `wear`: burnt blue and straw by heat. */
  metal: 6,
  rubber: 7,
  /** Dark glass that mirrors what is around it. `wear`: light behind it. */
  glass: 8,
  /** Wet noses, tongues, beaks and horns. */
  skin: 9,
  /** An eyeball: its iris looks along -z of its own joint. */
  eye: 10,
  wood: 11,
  /** Flat feathers, with a shaft along the middle of their `uv`. */
  feather: 12,
  /** A picture from the sticker sheet. */
  decal: 13,
  /** Light of its own. */
  glow: 14,
  /** A dragon's hide. */
  scale: 15,
  /** Woven straw and cane. */
  straw: 16,
  /** A row of stitches along the shape. */
  stitch: 17,
  /** Balloons: thin, tight and full of light. */
  latex: 18,
  /**
   * Wrapping paper, printed in its second colour. `wear`: 0 stars and spots,
   * 0.33 candy stripes, 0.66 snowflakes, 1 fir trees.
   */
  paper: 19,
} as const
export type Mat = (typeof MAT)[keyof typeof MAT]
