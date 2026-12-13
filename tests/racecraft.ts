// Optional long run from the source root after npm ci.
// ./node_modules/.bin/esbuild tests/racecraft.ts --bundle --platform=node | node
// Set HEATS=5 on the node command for a quick smoke test.
import { createRace, setRoute, step } from '../packages/sim'
import { Rival } from '../packages/sim/rivals'
import { initArena, stepArena, arenaBot } from '../packages/sim/arena'
import { compileProject } from '../packages/routes'
import { rosemary } from '../packages/routes/rosemary'
import { lindsay } from '../packages/routes/lindsay'
import { francisco } from '../packages/routes/francisco'
import { segundo } from '../packages/routes/segundo'
import { snoqualmie } from '../packages/routes/snoqualmie'
import { longbeach } from '../packages/routes/longbeach'
import type { Input } from '../packages/contracts'

const grid = [0, 1, 2, 3]
const skills = ['easy', 'normal', 'hard'] as const
const routes = [
  null,
  rosemary(),
  ...[segundo, snoqualmie, longbeach, lindsay, francisco].map(compileProject),
]
const heats = Number(process.env.HEATS ?? 100)
if (!Number.isSafeInteger(heats) || heats <= 0)
  throw Error('HEATS must be a positive integer')
const round = (n: number) => Math.round(n * 100) / 100
const share = (wins: number[]) => wins.map((n) => round((100 * n) / heats))
function credit(winners: number[], wins: number[]) {
  if (!winners.length) throw Error('No winner')
  for (const seat of winners) wins[seat] += 1 / winners.length
}
for (const skill of skills) {
  const wins = grid.map(() => 0)
  let ticks = 0,
    pops = 0,
    ties = 0,
    endedOnTime = 0,
    resets = 0
  for (let seed = 1; seed <= heats; seed++) {
    const r = initArena(createRace(grid, seed)),
      input = new Map<number, Input>()
    while (!r.done && r.tick < 7200) {
      for (const k of r.karts) input.set(k.seat, arenaBot(r, k, skill))
      stepArena(r, input)
    }
    credit(r.arena.winners, wins)
    ticks += r.tick
    ties += Number(r.arena.winners.length > 1)
    endedOnTime += Number(r.tick === 7200)
    for (const k of r.karts) {
      resets += k.resets
      pops += 3 - r.arena.drivers[k.seat].balloons
    }
  }
  console.log(
    JSON.stringify({
      mode: 'battle',
      skill,
      heats,
      winPercent: share(wins),
      meanSeconds: round(ticks / (60 * heats)),
      meanPops: round(pops / heats),
      ties,
      endedOnTime,
      resets,
    }),
  )
}
for (const route of routes) {
  setRoute(route, !!route)
  for (const skill of skills) {
    const wins = grid.map(() => 0)
    let ms = 0,
      resets = 0,
      ties = 0,
      overlaps = 0,
      samples = 0,
      swaps = 0,
      passes = 0
    for (let seed = 1; seed <= heats; seed++) {
      const r = createRace(grid, seed),
        input = new Map<number, Input>()
      r.difficulty = skill
      r.hazards = true
      const bots = grid.map(() => new Rival(skill))
      let previous = -1
      while (!r.done && r.tick < 25000) {
        for (const k of r.karts) input.set(k.seat, bots[k.seat].input(r, k))
        step(r, input, () => swaps++)
        if (r.tick % 20 !== 0 || r.karts.some((k) => k.finish !== null))
          continue
        const lead = r.karts.reduce((a, b) => (a.s > b.s ? a : b)).seat
        if (previous >= 0 && lead !== previous) passes++
        previous = lead
        // Approximate visual bunching, sampled three times per second until
        // the first finisher. This measures proximity, including glancing contacts.
        for (const k of r.karts) {
          samples++
          if (
            r.karts.some(
              (o) =>
                o !== k &&
                Math.abs(o.x - k.x) < 1.5 &&
                Math.abs(o.s - k.s) < 2.2,
            )
          )
            overlaps++
        }
      }
      for (const k of r.karts) {
        if (k.finish === null)
          throw Error(
            'DNF on ' + (route?.name ?? 'Snow Circuit') + ' at seed ' + seed,
          )
        ms += k.finish
        resets += k.resets
      }
      const best = Math.min(...r.karts.map((k) => k.finish!))
      const first = r.karts.filter((k) => k.finish === best).map((k) => k.seat)
      credit(first, wins)
      ties += Number(first.length > 1)
    }
    console.log(
      JSON.stringify({
        course: route?.name ?? 'Snow Circuit',
        skill,
        heats,
        winPercent: share(wins),
        meanSeconds: round(ms / (1000 * heats * 4)),
        meanSwaps: round(swaps / heats),
        meanLeadChanges: round(passes / heats),
        overlapPercent: round((100 * overlaps) / samples),
        ties,
        resets,
      }),
    )
  }
}
