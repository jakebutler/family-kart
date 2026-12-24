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
/** Which stop of the road trip a course is, if any. */
export const stopAt = (course: string): Stop | null => {
  const id = stopOf(course)
  return destination(id) ? id : null
}
const record = z.object({
  seat: z.number().int().min(0).max(3),
  ms: z.number().int().min(1).max(1_000_000),
  /** Who drove, and in what. Older stamps only know the seat. */
  look: z.number().refine(isLook).optional(),
  boosts: z.number().int().nonnegative().max(10_000),
})
/** `old` is a stamp from the first engine. Its time cannot be compared. */
type Stamp = z.infer<typeof record> & { old?: boolean }
/** Seats and drivers were the same thing once. */
export const lookIn = (stamp: { seat: number; look?: number }) =>
  stamp.look ?? FIRST_CREW[stamp.seat]
const key = 'family-kart:road-trip:1'
const grandKey = 'family-kart:road-trip:2'
/** Snoqualmie has two courses with keys of their own. */
const stopOf = (id: string) => (id === 'falls' ? 'snoqualmie' : id)
export class Passport {
  readonly stamps = new Map<Stop, Stamp>()
  saved = true
  constructor(
    private store: Pick<Storage, 'getItem' | 'setItem'> | null,
    /** Are the stops Grand Prix courses? Their times are kept apart. */
    private grand = false,
  ) {
    this.read(key, grand)
    if (grand) this.read(grandKey, false)
  }
  private read(from: string, old: boolean) {
    try {
      const raw = JSON.parse(this.store?.getItem(from) ?? '{}')
      for (const id of itinerary) {
        const value = record.safeParse(raw?.[id])
        if (value.success)
          this.stamps.set(id, old ? { ...value.data, old } : value.data)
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
    const index = itinerary.findIndex((id) => id === stopOf(after))
    const order = itinerary
      .slice(index + 1)
      .concat(itinerary.slice(0, index + 1))
    return order.find((id) => !this.stamps.has(id)) ?? order[0]
  }
  finish(course: string, race: Race) {
    const id = stopOf(course)
    if (!destination(id) || !race.done || race.battle) return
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
    const better = !prev || prev.old || prev.ms > info.ms
    if (better) {
      this.stamps.set(id, info)
      try {
        this.saved = !!this.store
        this.store?.setItem(
          this.grand ? grandKey : key,
          JSON.stringify(
            Object.fromEntries([...this.stamps].filter(([, s]) => !s.old)),
          ),
        )
      } catch {
        this.saved = false
      }
    }
    return prev ? (better ? 'best' : 'return') : 'first'
  }
  line(id: Stop) {
    const record = this.stamps.get(id)
    return record?.old
      ? 'Visited · No time yet'
      : record
        ? drivers[driverOf(lookIn(record))].name + '  ·  ' + clock(record.ms)
        : 'Ready to race'
  }
}
