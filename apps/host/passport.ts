import type { Race } from '../../packages/sim'
import { clock } from '../../packages/sim'
import { driverOf, FIRST_CREW, isLook } from '../../packages/contracts/crew'
import { drivers } from '../../packages/contracts/drivers'
import { z } from 'zod'

export const stops = {
  rosemary: 'Murrieta',
  longbeach: 'Long Beach',
  segundo: 'El Segundo',
  lindsay: 'Lindsay',
  francisco: 'San Francisco',
  snoqualmie: 'Snoqualmie',
} as const
export type Stop = keyof typeof stops
export const itinerary = Object.keys(stops) as Stop[]
export const destination = (key: string): key is Stop =>
  Object.hasOwn(stops, key)
const record = z.object({
  seat: z.number().int().min(0).max(3),
  ms: z.number().int().min(1).max(1_000_000),
  /** Who drove, and in what. Older stamps only know the seat. */
  look: z.number().refine(isLook).optional(),
  boosts: z.number().int().nonnegative().max(10_000),
})
type Stamp = z.infer<typeof record>
/** Seats and drivers were the same thing once. */
export const lookIn = (stamp: { seat: number; look?: number }) =>
  stamp.look ?? FIRST_CREW[stamp.seat]
const key = 'family-kart:road-trip:1'
export class Passport {
  readonly stamps = new Map<Stop, Stamp>()
  saved = true
  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null) {
    try {
      const raw = JSON.parse(store?.getItem(key) ?? '{}')
      for (const id of itinerary) {
        const value = record.safeParse(raw?.[id])
        if (value.success) this.stamps.set(id, value.data)
      }
    } catch {
      /* Older or corrupt data must never strand a family in the lobby. */
    }
  }
  get count() {
    return this.stamps.size
  }
  get complete() {
    return this.count === itinerary.length
  }
  next(after: string) {
    const index = itinerary.findIndex((id) => id === after)
    const order = itinerary
      .slice(index + 1)
      .concat(itinerary.slice(0, index + 1))
    return order.find((id) => !this.stamps.has(id)) ?? order[0]
  }
  finish(id: string, race: Race) {
    if (!destination(id) || !race.done || race.arena) return
    const finishers = race.karts.filter(
      (k) => !race.cpu?.includes(k.seat) && !k.retired && k.finish !== null,
    )
    if (!finishers.length) return
    const first = finishers.reduce((a, b) => (a.finish! <= b.finish! ? a : b))
    const prev = this.stamps.get(id)
    const info = {
      seat: first.seat,
      ms: first.finish!,
      look: race.looks?.[first.seat],
      boosts: finishers.reduce((s, k) => s + (k.drift?.chains ?? 0), 0),
    }
    if (!prev || prev.ms > info.ms) {
      this.stamps.set(id, info)
      try {
        this.saved = !!this.store
        this.store?.setItem(
          key,
          JSON.stringify(Object.fromEntries(this.stamps)),
        )
      } catch {
        this.saved = false
      }
    }
    return prev ? (prev.ms > info.ms ? 'best' : 'return') : 'first'
  }
  line(id: Stop) {
    const record = this.stamps.get(id)
    return record
      ? drivers[driverOf(lookIn(record))].name + '  ·  ' + clock(record.ms)
      : 'Ready to race'
  }
}
