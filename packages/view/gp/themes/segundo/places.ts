import type { GpBlock, GpDeck } from '../../../../gp/types'
import type { Stage } from '../../stage'
import type { Act, Clearing } from '../../theme'
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { KIND, KINDS } from '../../mesh'
import { between } from './draw'
import { beachlife } from './beachlife'
import { airfield } from './airfield'
import { jumbo } from './jumbo'
import { bonfire, coast } from './coast'
import { sea } from './sea'
import { carousel, heaps, terminal } from './terminal'
import { island, town } from './town'

export const CLEARINGS: Clearing[] = []

export function deck(d: GpDeck) {
  if (d.s0 < 600)
    // Orange stairs, then the shag pile of the lounge.
    return {
      tones: ['#d9722f', '#c85a2b', '#e08a3c'],
      edge: '#fff3dc',
      kind: 4,
      bare: true,
    }
  return undefined
}

export function block(stage: Stage, b: GpBlock) {
  if (b.look === 'carousel') carousel(stage)
  if (b.look === 'island') island(stage)
  if (b.look === 'bonfire') bonfire(stage, b.s0, b.s1, (b.lat0 + b.lat1) / 2)
  return true
}

/**
 * Daylight does not reach what stands in the hall or in the jumbo, so all of
 * it is painted for a room, with a little light of its own.
 */
function* indoors(stage: Stage, least: number) {
  const { hall, tail, nose } = SEGUNDO
  const line = between(stage, 420).z
  const [x0, x1] = [between(stage, nose).x, between(stage, tail).x]
  const seen = new Set<object>()
  for (let s = hall[0]; s < nose + 4; s += 2)
    for (const b of stage.plot.at(s)) {
      if (seen.has(b)) continue
      seen.add(b)
      const [pos, fx] = [b.pos.raw, b.fx.raw]
      for (let i = 0, k = 0; i < b.pos.length; i += 3, k += 4) {
        if (i % 18000 === 17997) yield 'room paint'
        const now = fx[k + 3]
        if (now > 0.8) continue
        // The shell outside has a shine; glass looks after itself.
        const kind = Math.round(fx[k + 2] * KINDS)
        if (kind === KIND.gloss || kind === KIND.glass || kind === KIND.room)
          continue
        const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]]
        const aboard =
          x > x0 && x < x1 && y > 19 && y < 37 && Math.abs(z - line) < 12.7
        if (!aboard) {
          if (y > 17.6 || z > line + 20) continue
          const { p, d } = stage.land.nearest(x, z)
          if (p.s < hall[0] + 2 || p.s > hall[1] - 1 || d > -0.1) continue
        }
        fx[k + 2] = KIND.room / KINDS
        fx[k + 3] = Math.max(now, 0.5 + least / 2)
      }
      yield 'room paint'
    }
}

/** One after another, in steps, so that phones get their answers meanwhile. */
export const build: Act = [
  jumbo,
  terminal,
  heaps,
  (stage) => indoors(stage, 0.26),
  airfield,
  town,
  coast,
  beachlife,
  sea,
]
