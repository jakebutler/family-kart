import type { GpBlock, GpDeck } from '../../../../gp/types'
import type { Stage } from '../../stage'
import type { Clearing } from '../../theme'
import { airfield } from './airfield'
import { jumbo } from './jumbo'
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
  return true
}

export function build(stage: Stage) {
  jumbo(stage)
  terminal(stage)
  heaps(stage)
  airfield(stage)
  town(stage)
}
