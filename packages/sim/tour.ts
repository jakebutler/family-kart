// The Grand Prix Cup: one race on each of several courses. It only reads
// finished races. Four karts always start, so a driver can join or leave
// between races and the computer keeps the seat warm.
import type { Race } from './index'

export const CUPS = {
  country: {
    name: 'Country Cup',
    keys: ['lindsay', 'falls', 'rosemary'],
  },
  coast: {
    name: 'Coast Cup',
    keys: ['longbeach', 'francisco', 'segundo'],
  },
  tour: {
    name: 'Grand Tour',
    keys: ['falls', 'lindsay', 'francisco', 'longbeach', 'segundo', 'rosemary'],
  },
} as const
export type CupId = keyof typeof CUPS
export const isCup = (id: unknown): id is CupId =>
  typeof id === 'string' && Object.hasOwn(CUPS, id)
export const MOST_RACES = CUPS.tour.keys.length

/** Everyone who finishes scores, and even a kart that ran out of time. */
export const POINTS = [10, 7, 5, 3]
export const TIMED_OUT = 1

/** What one driver got up to in a race. Only the awards read it. */
export type Deeds = {
  coins: number
  hits: number
  knocks: number
  rings: number
  boosts: number
  air: number
  swim: number
  rescues: number
  lead: number
  climb: number
  corners: number
  goals: number
  crates: number
  bumpers: number
  /** Knocks against karts, walls and whatever stands in the way. */
  bonks: number
  /** Ticks on a cable or a rail. */
  rails: number
  /** Ticks as small as a toy. */
  tiny: number
  honks: number
}
export const noDeeds = (): Deeds => ({
  coins: 0,
  hits: 0,
  knocks: 0,
  rings: 0,
  boosts: 0,
  air: 0,
  swim: 0,
  rescues: 0,
  lead: 0,
  climb: 0,
  corners: 0,
  goals: 0,
  crates: 0,
  bumpers: 0,
  bonks: 0,
  rails: 0,
  tiny: 0,
  honks: 0,
})

export type TourRules = {
  version: 1
  id: string
  cup: CupId
  keys: string[]
  seeds: number[]
  difficulty: 'easy' | 'normal' | 'hard'
  hazards: boolean
}
export type TourRace = {
  cupId: string
  index: number
  attempt: string
  seed: number
  key: string
  /** By seat. Null means the kart did not finish in time. */
  times: (number | null)[]
  humans: number[]
  deeds: Deeds[]
}
export type TourStanding = {
  seat: number
  /** Place in the last race, or null for a kart that ran out of time. */
  finish: number | null
  time: number | null
  earned: number
  total: number
  /** Place in the cup now. */
  place: number
  /** Places won or lost in the last race. The first one cannot move anyone. */
  moved: number
  wins: number
}

/** Mixes the courses. `random` returns 0 to 1. */
export function shuffle<T>(list: readonly T[], random = Math.random) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Places and points of one race. Equal times share both. */
export function tourScore(times: readonly (number | null)[]) {
  return times.map((time) => {
    if (time === null) return { finish: null, earned: TIMED_OUT }
    const finish = 1 + times.filter((t) => t !== null && t < time).length
    return { finish, earned: POINTS[finish - 1] ?? TIMED_OUT }
  })
}

function require(ok: boolean) {
  if (!ok) throw Error('This saved cup does not add up.')
}

/** The cup table after these races, leader first. */
export function tourStandings(
  rules: TourRules,
  races: readonly TourRace[],
): TourStanding[] {
  const seats = [0, 1, 2, 3].map((seat) => ({
    seat,
    finish: null as number | null,
    time: null as number | null,
    earned: 0,
    total: 0,
    place: 1,
    moved: 0,
    // How often this driver came first, second and so on.
    tally: [0, 0, 0, 0],
  }))
  // More points, then more wins, more seconds, and the better last race.
  const above = (a: (typeof seats)[number], b: (typeof seats)[number]) =>
    b.total - a.total ||
    b.tally[0] - a.tally[0] ||
    b.tally[1] - a.tally[1] ||
    b.tally[2] - a.tally[2] ||
    (a.finish ?? 9) - (b.finish ?? 9)
  const attempts = new Set<string>()
  for (const [index, race] of races.entries()) {
    require(
      index < rules.keys.length &&
        race.index === index &&
        race.cupId === rules.id &&
        race.seed === rules.seeds[index] &&
        race.key === rules.keys[index] &&
        race.times.length === 4 &&
        !attempts.has(race.attempt),
    )
    attempts.add(race.attempt)
    tourScore(race.times).forEach((row, i) => {
      const s = seats[i]
      s.finish = row.finish
      s.time = race.times[i]
      s.earned = row.earned
      s.total += row.earned
      if (row.finish) s.tally[row.finish - 1]++
    })
    for (const s of seats) {
      const place = 1 + seats.filter((o) => above(o, s) < 0).length
      s.moved = index ? s.place - place : 0
      s.place = place
    }
  }
  return seats
    .sort((a, b) => above(a, b) || a.seat - b.seat)
    .map(({ tally, ...row }) => ({ ...row, wins: tally[0] }))
}

/** Freezes the outcome of a finished race. */
export function freezeRace(
  rules: TourRules,
  index: number,
  attempt: string,
  race: Race,
  humans: readonly number[],
  deeds: readonly Deeds[],
): TourRace {
  if (race.seed !== rules.seeds[index] || !race.done)
    throw Error('This race does not belong to the cup.')
  return {
    cupId: rules.id,
    index,
    attempt,
    seed: race.seed,
    key: rules.keys[index],
    times: [0, 1, 2, 3].map((seat) => {
      const k = race.karts.find((k) => k.seat === seat)
      return !k || k.retired ? null : k.finish
    }),
    humans: [...humans].sort((a, b) => a - b),
    deeds: [0, 1, 2, 3].map((seat) => ({ ...(deeds[seat] ?? noDeeds()) })),
  }
}

export type TourAward = { seat: number; title: string; detail: string }

const many = (n: number, one: string, more = one + 's') =>
  n + ' ' + (n === 1 ? one : more)
const seconds = (ticks: number) => Math.round(ticks / 60) + ' seconds'

type Prize = {
  title: string
  of: (d: Deeds) => number
  least: number
  say: (n: number) => string
}
const prizes: Prize[] = [
  {
    title: 'The great comeback',
    of: (d) => d.climb,
    least: 2,
    say: (n) => 'Overtook ' + many(n, 'driver') + ' and never looked back',
  },
  {
    title: 'Golden boot',
    of: (d) => d.goals,
    least: 1,
    say: (n) => 'Scored ' + many(n, 'goal') + ' with a kart',
  },
  {
    title: 'Pinball wizard',
    of: (d) => d.bumpers,
    least: 6,
    say: (n) => 'Bounced off ' + many(n, 'bumper'),
  },
  {
    title: 'Tidy your room!',
    of: (d) => d.crates,
    least: 6,
    say: (n) => 'Smashed ' + many(n, 'crate'),
  },
  {
    title: 'Tightrope walker',
    of: (d) => d.rails,
    least: 180,
    say: (n) => seconds(n) + ' on a cable, no net',
  },
  {
    title: 'Allergic to roads',
    of: (d) => d.air,
    least: 240,
    say: (n) => seconds(n) + ' up in the air',
  },
  {
    title: 'Pocket money',
    of: (d) => d.coins,
    least: 10,
    say: (n) => 'Picked up ' + many(n, 'coin'),
  },
  {
    title: 'Part-time fish',
    of: (d) => d.swim,
    least: 240,
    say: (n) => seconds(n) + ' in the water',
  },
  {
    title: 'Not sorry at all',
    of: (d) => d.hits,
    least: 2,
    say: (n) => 'Hit somebody ' + many(n, 'time'),
  },
  {
    title: 'Lord of the rings',
    of: (d) => d.rings,
    least: 4,
    say: (n) => 'Flew through ' + many(n, 'ring'),
  },
  {
    title: 'Honk if you love Christmas',
    of: (d) => d.honks,
    least: 2,
    say: (n) => many(n, 'honk') + '. The neighbours know',
  },
  {
    title: 'Small but mighty',
    of: (d) => d.tiny,
    least: 300,
    say: (n) => seconds(n) + ' as big as a mouse',
  },
  {
    title: 'Smooth as gravy',
    of: (d) => d.corners,
    least: 3,
    say: (n) => many(n, 'clean corner'),
  },
  {
    title: 'Catch me if you can',
    of: (d) => d.lead,
    least: 1200,
    say: (n) => 'In front for ' + seconds(n),
  },
  {
    title: 'Too much hot cocoa',
    of: (d) => d.boosts,
    least: 6,
    say: (n) => many(n, 'boost'),
  },
  {
    title: 'Bonk champion',
    of: (d) => d.bonks,
    least: 12,
    say: (n) => many(n, 'bonk') + ', and still in one piece',
  },
  {
    title: 'Everybody’s target',
    of: (d) => d.knocks,
    least: 2,
    say: (n) => 'Got up again after ' + many(n, 'knock'),
  },
  {
    title: 'Eagle’s best friend',
    of: (d) => d.rescues,
    least: 2,
    say: (n) => many(n, 'flight') + ' back to the road',
  },
]

/**
 * One kind award for every driver, for what they did best next to the rest.
 * People choose first, so that no computer takes a prize from them.
 */
export function tourAwards(
  races: readonly Pick<TourRace, 'deeds' | 'humans'>[],
): TourAward[] {
  const all = [0, 1, 2, 3]
  const total = all.map((seat) => {
    const sum = noDeeds()
    for (const race of races)
      for (const key of Object.keys(sum) as (keyof Deeds)[])
        if (key === 'climb')
          sum.climb = Math.max(sum.climb, race.deeds[seat].climb)
        else sum[key] += race.deeds[seat][key] ?? 0
    return sum
  })
  const people = new Set(races.flatMap((r) => r.humans))
  const given = new Map<number, TourAward>()
  const used = new Set<Prize>()
  for (const human of [true, false]) {
    const seats = all.filter((s) => people.has(s) === human)
    const claims = seats.flatMap((seat) =>
      prizes.map((prize) => {
        const n = prize.of(total[seat])
        const most = Math.max(...total.map(prize.of))
        return { seat, prize, n, share: n / (most || 1) }
      }),
    )
    // Sorting keeps the order of the list above between equal claims.
    claims.sort((a, b) => b.share - a.share)
    for (const { seat, prize, n } of claims) {
      if (given.has(seat) || used.has(prize) || n < prize.least) continue
      used.add(prize)
      given.set(seat, { seat, title: prize.title, detail: prize.say(n) })
    }
    for (const seat of seats)
      if (!given.has(seat))
        given.set(seat, {
          seat,
          title: 'Best smile',
          detail: 'Smiled at every single tree',
        })
  }
  return all.map((seat) => given.get(seat)!)
}
