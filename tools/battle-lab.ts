import { createRace, type Race } from '../packages/sim'
import {
  ARENA_KEYS,
  arenaOf,
  battleBot,
  battleOrder,
  initBattle,
  standing,
  stepBattle,
  type ArenaKey,
} from '../packages/battle'
import { sight, spaceOf } from '../packages/battle/space'
import type { BattleSkill } from '../packages/battle/bots'

/**
 * Plays many battles between computer drivers and counts what happens.
 * `npx vite-node tools/battle-lab.ts [arena] [battles] [skills]`, where skills
 * is a word for each seat, such as `easy,easy,hard,hard`.
 */
const [, , which, many = '40', skills = 'normal,normal,normal,normal'] =
  process.argv
const levels = skills.split(',') as BattleSkill[]

export function play(
  arena: ArenaKey,
  seed: number,
  who: BattleSkill[],
  each?: (race: Race) => void,
) {
  const race = createRace(
    who.map((_, i) => i),
    seed,
  )
  race.cpu = who.map((_, i) => i)
  initBattle(race, {
    arena,
    klass: 'rally',
    assists: [false, false, false, false],
    autoGas: [false, false, false, false],
    level: who.includes('hard') ? 'hard' : 'normal',
  })
  while (!race.done && race.tick < 60 * 400) {
    const inputs = new Map(
      race.karts.map((k) => [k.seat, battleBot(race, k.seat, who[k.seat])]),
    )
    stepBattle(race, inputs)
    each?.(race)
  }
  return race
}

const median = (list: number[]) =>
  list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)]

for (const arena of ARENA_KEYS) {
  if (which && which !== 'all' && which !== arena) continue
  const s = spaceOf(arenaOf(arena))
  const n = Number(many)
  const length: number[] = []
  const first: number[] = []
  const wins = [0, 0, 0, 0]
  const causes: Record<string, number> = {}
  const events: Record<string, number> = {}
  let pops = 0
  let trips = 0
  let meets = 0
  let seconds = 0
  let still = 0
  let kartSeconds = 0
  let speed = 0
  let rescues = 0
  let ms = 0
  for (let i = 0; i < n; i++) {
    const seen = new Map<string, number>()
    const stop = [0, 0, 0, 0]
    const t0 = performance.now()
    const race = play(arena, i + 1, levels, (r) => {
      for (const e of r.gp!.events) events[e.kind] = (events[e.kind] ?? 0) + 1
      if (r.gp!.flow !== 'race' || r.tick % 6) return
      const ks = r.gp!.karts.filter((k) => standing(r, k.seat))
      for (const k of ks) {
        const v = Math.hypot(k.vx, k.vz)
        kartSeconds += 0.1
        speed += v * 0.1
        if (v < 1.5 && k.mode === 'ground') {
          stop[k.seat] += 0.1
          still += 0.1
        }
      }
      // Two who meet: near, in sight now, and out of sight a moment ago.
      for (const a of ks)
        for (const b of ks) {
          if (a.seat >= b.seat) continue
          const room = r.battle!.drivers[a.seat].room
          const near =
            room === r.battle!.drivers[b.seat].room &&
            Math.hypot(a.x - b.x, a.z - b.z) < 16 &&
            Math.abs(a.y - b.y) < 2 &&
            sight(s, room, a.x, a.y + 0.8, a.z, b.x, b.y + 0.8, b.z) >= 1
          const key = a.seat + '-' + b.seat
          if (!near) continue
          if (r.tick - (seen.get(key) ?? -999) > 90) meets++
          seen.set(key, r.tick)
        }
    })
    ms += performance.now() - t0
    const st = race.battle!
    length.push(race.tick / 60 - 3)
    if (st.hits.length) first.push(st.hits[0].tick / 60 - 3)
    pops += st.hits.length
    for (const h of st.hits) causes[h.cause] = (causes[h.cause] ?? 0) + 1
    for (const w of st.winners) wins[w] += 1 / st.winners.length
    trips += st.drivers.reduce((a, d) => a + d.trips, 0)
    seconds += race.tick / 60 - 3
    rescues += race.karts.reduce((a, k) => a + k.resets, 0)
    void battleOrder
  }
  const minutes = seconds / 60
  console.log(arena, {
    battles: n,
    length: median(length).toFixed(0) + ' s',
    range: [Math.min(...length), Math.max(...length)].map(Math.round).join('-'),
    firstPop: median(first).toFixed(0) + ' s',
    popsPerMinute: +(pops / minutes).toFixed(1),
    meetsPerMinute: +(meets / minutes).toFixed(1),
    tripsPerMinute: +(trips / minutes).toFixed(1),
    wins: wins.map((w) => +w.toFixed(1)).join(' '),
    meanSpeed: +(speed / kartSeconds).toFixed(1),
    standing: ((100 * still) / kartSeconds).toFixed(1) + '%',
    rescues,
    msPerTick: +(ms / (seconds * 60)).toFixed(3),
    causes,
    events: Object.fromEntries(
      Object.entries(events).map(([k, v]) => [k, +(v / minutes).toFixed(1)]),
    ),
  })
}
