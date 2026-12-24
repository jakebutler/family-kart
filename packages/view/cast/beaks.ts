import { type Clay, limb, type Triple } from './clay'
import type { Figure } from './figure'

export type { Animal } from './breed'

const wave = Math.sin

/** The lower half of a beak. It chatters in joy and hangs open in a fright. */
export function jawOf(f: Figure, at: Triple, draw: (c: Clay) => void) {
  const g = limb(f.head, ...at, draw)
  g.userData.jaw = true
  f.moves.push((b) => {
    const { cue } = b
    const own = cue ? Math.max(cue.yawn, cue.whee, cue.awe * 0.6) : 0
    const words = (cue?.fist ?? 0) * (0.5 + 0.5 * wave(b.t * 17))
    const chat = b.joy * (0.5 + 0.5 * Math.abs(wave(b.t * 13)))
    g.rotation.x =
      -0.02 -
      0.42 * Math.max(chat, own, words, b.woe * 0.8, b.air * 0.4, b.gape ?? 0)
  })
  return g
}
