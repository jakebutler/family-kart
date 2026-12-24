import { ARENAS } from './arenas'
import { spaceOf, type Space } from './space'
import type { ArenaDef, ArenaKey } from './types'

export function arenaOf(key: string | null | undefined): ArenaDef {
  return ARENAS[key as ArenaKey] ?? ARENAS.park
}

let current: ArenaDef | null = null

/** The arena that the next picture shows, or null on a race course. */
export function setArena(key: ArenaKey | null) {
  current = key ? arenaOf(key) : null
}

export function arena(): ArenaDef | null {
  return current
}

export function spaceFor(key: string): Space {
  return spaceOf(arenaOf(key))
}
