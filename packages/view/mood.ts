import type { Race } from '../sim'

/** The winner jumps for joy. Everyone who gets home is happy. */
export function cheerOf(race: Race, seat: number) {
  const own = race.karts.find((k) => k.seat === seat)
  if (!own || own.finish === null) return 0
  const first = race.karts.every((k) => (k.finish ?? Infinity) >= own.finish!)
  return first ? 1 : 0.55
}
