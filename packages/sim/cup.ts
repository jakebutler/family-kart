// Tournament arithmetic consumes completed race outcomes. It never changes
// a kart, rank, finishing time or inventory in the single-race reducer.
import type { Race } from './index'

export const HEATS = 3
export type CupCourse = {
  key: string
  hash: string
  difficulty: string
  hazards: boolean
}
export type CupRules = {
  id: string
  version: 1
  seats: number[]
  cpu: number[]
  seeds: number[]
  course: CupCourse
  steal: boolean
}
export type Transfer = { from: number; to: number }
export type CupHeat = {
  cupId: string
  index: number
  attempt: string
  seed: number
  // In fixed roster order. Null means DNF regardless of distance travelled.
  times: (number | null)[]
  transfers: Transfer[]
}
export type Standing = {
  seat: number
  place: number | null
  earned: number
  received: number
  sent: number
  total: number
}

function requireValid(condition: boolean) {
  if (!condition)
    throw Error(
      'Tournament ledger is inconsistent. Keep the export for review.',
    )
}

export function roster(
  seats: readonly number[],
  cpu: readonly number[],
  demo = false,
) {
  const sorted = [...seats].sort((a, b) => a - b)
  const bots = [...cpu].sort((a, b) => a - b)
  if (
    sorted.length < 2 ||
    sorted.length > 4 ||
    sorted.some(
      (s, i) => !Number.isInteger(s) || s < 0 || s > 3 || s === sorted[i - 1],
    ) ||
    bots.some((s, i) => !sorted.includes(s) || s === bots[i - 1]) ||
    (!demo && bots.length === sorted.length)
  )
    throw Error('Choose 2–4 drivers with at least one human.')
  return { seats: sorted, cpu: bots }
}

// Equal times share the number of strictly faster finishers plus one.
// A smaller roster still starts at three points.
export function score(times: readonly (number | null)[]) {
  return times.map((time) => {
    if (time === null) return { place: null, earned: 0 }
    requireValid(Number.isSafeInteger(time) && time >= 0)
    const place = 1 + times.filter((t) => t !== null && t < time).length
    return { place, earned: 4 - place }
  })
}

// Input order is simulation tick then acting seat. Each driver gets one
// claim on their first successful item theft, including an unfunded claim.
// Only balances committed BEFORE the heat may fund an outgoing reservation.
export function reserve(
  prior: readonly Standing[],
  claims: readonly Transfer[],
) {
  const available = new Map(prior.map((row) => [row.seat, row.total]))
  const tried = new Set<number>()
  const accepted: Transfer[] = []
  for (const { from, to } of claims) {
    requireValid(from !== to && available.has(from) && available.has(to))
    if (tried.has(to)) continue
    tried.add(to)
    const points = available.get(from)!
    if (points === 0) continue
    available.set(from, points - 1)
    accepted.push({ from, to })
  }
  return accepted
}

export function standings(
  rules: CupRules,
  heats: readonly CupHeat[],
): Standing[] {
  let table: Standing[] = rules.seats.map((seat) => ({
    seat,
    place: null,
    earned: 0,
    received: 0,
    sent: 0,
    total: 0,
  }))
  const attempts = new Set<string>()
  for (const [index, h] of heats.entries()) {
    requireValid(
      index < HEATS &&
        h.index === index &&
        h.cupId === rules.id &&
        h.seed === rules.seeds[index] &&
        h.times.length === table.length &&
        !attempts.has(h.attempt),
    )
    attempts.add(h.attempt)
    if (h.transfers.length) {
      requireValid(
        rules.steal &&
          index > 0 &&
          reserve(table, h.transfers).length === h.transfers.length,
      )
    }
    const places = score(h.times)
    table = table.map(({ seat, total }, i) => {
      const received = h.transfers.filter((t) => t.to === seat).length
      const sent = h.transfers.filter((t) => t.from === seat).length
      const points = total + places[i].earned + received - sent
      requireValid(points >= 0)
      return { seat, ...places[i], received, sent, total: points }
    })
  }
  return table
}

export function champions(rows: readonly Standing[]) {
  const high = Math.max(...rows.map((r) => r.total))
  return rows.filter((r) => r.total === high).map((r) => r.seat)
}

export function freezeHeat(
  rules: CupRules,
  saved: readonly CupHeat[],
  race: Race,
  attempt: string,
  claims: readonly Transfer[],
): CupHeat {
  const index = saved.length
  if (index >= HEATS || !attempt || saved.some((h) => h.attempt === attempt))
    throw Error('This heat has already been saved.')
  if (
    race.seed !== rules.seeds[index] ||
    race.karts.length !== rules.seats.length
  )
    throw Error('Heat seed or roster differs from this cup.')
  const times = rules.seats.map((seat) => {
    const k = race.karts.find((k) => k.seat === seat)
    if (!k || (k.finish === null && !k.retired && !race.done))
      throw Error('Every starter needs a result before saving.')
    return k.retired ? null : k.finish
  })
  const transfers =
    rules.steal && index > 0 ? reserve(standings(rules, saved), claims) : []
  const row = {
    cupId: rules.id,
    index,
    attempt,
    seed: race.seed,
    times,
    transfers,
  }
  standings(rules, [...saved, row])
  return row
}
