import { z } from 'zod'
import { randomId } from '../../packages/contracts'
import type { Race } from '../../packages/sim'
import {
  CUPS,
  freezeRace,
  isCup,
  MOST_RACES,
  shuffle,
  tourAwards,
  tourStandings,
  type CupId,
  type Deeds,
  type TourRace,
  type TourRules,
} from '../../packages/sim/tour'
import { cupStore, forgetCup } from './cup-storage'
import { isGpKey, type GpKey } from './gp-courses'

const DATABASE = 'family-kart-grand-prix'

export type TourHeader = TourRules & {
  next: number
  attempt: string | null
  /** The seat of whoever plays on the keyboard, if nobody has a phone. */
  driver: number | null
}
const id = z.string().regex(/^[a-f0-9]{32}$/)
const count = z.number().int().nonnegative()
const seat = z.number().int().min(0).max(3)
const headerSchema = z.object({
  version: z.literal(1),
  id,
  cup: z.string().refine(isCup),
  keys: z.array(z.string().refine(isGpKey)).min(1).max(MOST_RACES),
  seeds: z.array(count.max(0xffffffff)).min(1).max(MOST_RACES),
  difficulty: z.enum(['easy', 'normal', 'hard']),
  hazards: z.boolean(),
  next: count.max(MOST_RACES),
  attempt: id.nullable(),
  driver: seat.nullable(),
})
const deeds = z.object({
  coins: count,
  hits: count,
  knocks: count,
  rings: count,
  boosts: count,
  air: count,
  swim: count,
  rescues: count,
  lead: count,
  climb: count,
  corners: count,
  // Cups saved before these were counted have none.
  goals: count.default(0),
  crates: count.default(0),
  bumpers: count.default(0),
  bonks: count.default(0),
  rails: count.default(0),
  tiny: count.default(0),
  honks: count.default(0),
})
const rowSchema = z.object({
  cupId: id,
  index: count,
  attempt: id,
  seed: count,
  key: z.string(),
  times: z.array(count.nullable()).length(4),
  humans: z.array(seat).max(4),
  deeds: z.array(deeds).length(4),
})

/** Checks a saved cup. Throws unless its races fit its rules. */
export function readTour(saved: unknown, list: unknown[]) {
  const header = headerSchema.parse(saved) as TourHeader
  const rows = z.array(rowSchema).parse(list) as TourRace[]
  if (
    rows.length !== header.next ||
    header.seeds.length !== header.keys.length ||
    header.next > header.keys.length
  )
    throw Error('Saved cup is incomplete.')
  tourStandings(header, rows)
  return { header, rows }
}

const store = cupStore<TourHeader, TourRace>(DATABASE, MOST_RACES, readTour)
type Access = typeof store

/** The courses of a cup in the order they will be raced. */
export const tourRoute = (cup: CupId, mixed: boolean) =>
  (mixed ? shuffle(CUPS[cup].keys) : [...CUPS[cup].keys]) as GpKey[]

/**
 * The Grand Prix Cup being played. Every change is saved, but a browser that
 * cannot save must never end the fun: the cup then lives in this window.
 */
export class TourHost {
  private saved: { header: TourHeader; rows: TourRace[] } | null = null
  private running = false
  /** False when this cup only lives in memory. */
  kept = true

  constructor(private readonly access: Access = store) {}

  get active() {
    return !!this.saved
  }
  get rules() {
    return this.saved?.header ?? null
  }
  get races() {
    return this.saved?.rows ?? []
  }
  get count() {
    return this.saved?.header.keys.length ?? 0
  }
  get completed() {
    return this.saved?.rows.length ?? 0
  }
  get finished() {
    return this.active && this.completed === this.count
  }
  get keys() {
    return (this.saved?.header.keys.slice() ?? []) as GpKey[]
  }
  /** The course of the race to come, or of the last one when all are done. */
  get key(): GpKey | null {
    const { keys } = this
    return keys[Math.min(this.completed, keys.length - 1)] ?? null
  }
  get name() {
    return this.saved ? CUPS[this.saved.header.cup].name : 'Grand Prix Cup'
  }
  get label() {
    return this.finished
      ? 'To the podium'
      : 'Race ' + (this.completed + 1) + ' of ' + this.count
  }
  get table() {
    return this.saved ? tourStandings(this.saved.header, this.saved.rows) : []
  }
  get awards() {
    return tourAwards(this.races)
  }

  /** Saves if it can, and carries on in memory if not. */
  private async write(change: Parameters<Access>[0]) {
    if (!this.kept) return
    try {
      await this.access(change)
    } catch {
      this.kept = false
    }
  }

  async load() {
    try {
      this.saved = await this.access()
    } catch {
      // A cup from another version of the game. Clear it, so that the next
      // cup can be saved.
      if (typeof indexedDB !== 'undefined') await forgetCup(DATABASE)
      this.saved = null
    }
    return this.active
  }

  async start(
    cup: CupId,
    keys: readonly GpKey[],
    difficulty: TourRules['difficulty'],
    hazards: boolean,
    driver: number | null,
  ) {
    if (this.active) throw Error('End the saved cup first.')
    const header: TourHeader = {
      version: 1,
      id: randomId(),
      cup,
      keys: [...keys],
      seeds: Array.from(crypto.getRandomValues(new Uint32Array(keys.length))),
      difficulty,
      hazards,
      driver,
      next: 0,
      attempt: null,
    }
    this.kept = true
    await this.write({ previous: null, next: header })
    this.saved = { header, rows: [] }
  }

  /** Opens the next race and returns its seed. */
  async begin(driver: number | null) {
    if (!this.saved || this.finished) throw Error('This cup is over.')
    const { header: previous, rows } = this.saved
    const next = { ...previous, attempt: randomId(), driver }
    await this.write({ previous, next })
    this.saved = { header: next, rows }
    this.running = true
    return next.seeds[rows.length]
  }

  async commit(race: Race, humans: readonly number[], deeds: readonly Deeds[]) {
    if (!this.saved?.header.attempt || !this.running)
      throw Error('This race is not part of the cup.')
    const { header, rows } = this.saved
    const result = freezeRace(
      header,
      rows.length,
      header.attempt!,
      race,
      humans,
      deeds,
    )
    const next = { ...header, next: header.next + 1, attempt: null }
    this.running = false
    this.saved = { header: next, rows: [...rows, result] }
    await this.write({ previous: header, next, result })
  }

  /** Someone left in the middle of a race. It starts over next time. */
  interrupt() {
    this.running = false
  }

  async end() {
    const { saved } = this
    this.saved = null
    this.running = false
    if (saved) await this.write({ previous: saved.header, next: null })
  }
}
