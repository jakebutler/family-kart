import type { SignLook } from '../../signs'
import type { Site, Stage } from '../../stage'
import { CREAM, DUSK, GOLD, INK, RED } from './palette'

/** Whatever Japanese letters the computer has. All of these are bold and plain. */
export const JAPANESE =
  '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans CJK JP", "Noto Sans JP", IPAGothic, sans-serif'

export const KANJI: Record<'red' | 'ink' | 'cream' | 'gold', SignLook> = {
  red: { back: RED, edge: GOLD, ink: CREAM, font: JAPANESE },
  ink: { back: INK, edge: CREAM, ink: CREAM, font: JAPANESE },
  cream: { back: CREAM, edge: RED, ink: RED, font: JAPANESE },
  gold: { back: DUSK, edge: GOLD, ink: GOLD, font: JAPANESE },
}
/** Shop signs that shine at night. */
export const NEON: Record<'pink' | 'blue' | 'gold' | 'red', SignLook> = {
  pink: { back: '#2a1440', edge: '#ff5fb8', ink: '#ff8fd0', lit: true },
  blue: { back: '#141c46', edge: '#58d8ff', ink: '#9deaff', lit: true },
  gold: { back: '#38180f', edge: '#ffb52e', ink: '#ffd76a', lit: true },
  red: { back: '#3d0f14', edge: '#ff5a3c', ink: '#fff0d0', lit: true },
}
export const LIT: SignLook = {
  back: '#fff0cf',
  edge: RED,
  ink: '#a32a1c',
  lit: true,
}

/**
 * Letters one below another, as on a shop's hanging sign. `yaw` is the way
 * readers are heading.
 */
export function tall(
  stage: Stage,
  text: string,
  [back, edge, ink]: readonly [string, string, string],
  x: number,
  y: number,
  z: number,
  yaw: number,
  w: number,
  h: number,
  { back: both = true, lit = false } = {},
) {
  stage.signs.picture(
    `tall|${text}|${back}|${ink}`,
    // One or two letters are sharp enough in a small slot of the atlas.
    [...text].length > 2 ? 2 : 1,
    (ctx, cw, ch) => {
      // Drawn in centimetres. The slot itself is wide and low.
      ctx.scale(cw / (w * 100), ch / (h * 100))
      const [W, H] = [w * 100, h * 100]
      ctx.fillStyle = edge
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = back
      ctx.fillRect(9, 9, W - 18, H - 18)
      ctx.fillStyle = ink
      const n = [...text].length
      const size = Math.min(W * 0.78, ((H - 30) / n) * 0.92)
      ctx.font = `900 ${size}px ${JAPANESE}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ;[...text].forEach((c, i) =>
        ctx.fillText(c, W / 2, 15 + ((H - 30) * (i + 0.53)) / n),
      )
    },
    x,
    y,
    z,
    yaw,
    w,
    h,
    { back: both, lit },
  )
}

/** The same on a wall beside the road, facing it. */
export function wallLetters(
  stage: Stage,
  at: Site,
  text: string,
  colors: readonly [string, string, string],
  up: number,
  out: number,
  w: number,
  h: number,
  along = 0,
  lit = false,
) {
  const sin = Math.sin(at.yaw)
  const cos = Math.cos(at.yaw)
  tall(
    stage,
    text,
    colors,
    at.x - sin * out + cos * along,
    at.y + up,
    at.z + cos * out + sin * along,
    at.yaw,
    w,
    h,
    { back: false, lit },
  )
}
