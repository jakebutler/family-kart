import { afterEach, describe, expect, it } from 'vitest'
import { createRace, setRoute, step, trace, type Race } from '../packages/sim'
import { Rival } from '../packages/sim/rivals'
import { arenaBot, initArena, stepArena } from '../packages/sim/arena'
import { compileProject, type RaceRoute } from '../packages/routes'
import { rosemary } from '../packages/routes/rosemary'
import { lindsay } from '../packages/routes/lindsay'
import { francisco } from '../packages/routes/francisco'
import { segundo } from '../packages/routes/segundo'
import { snoqualmie } from '../packages/routes/snoqualmie'
import { longbeach } from '../packages/routes/longbeach'
import type { Input } from '../packages/contracts'

const TICKS = 900
const SEATS = [0, 1, 2, 3]
const FNV_OFFSET = 2166136261
const FNV_PRIME = 16777619

const routes: Record<string, () => RaceRoute | null> = {
  snow: () => null,
  rosemary: () => rosemary(),
  lindsay: () => compileProject(lindsay),
  francisco: () => compileProject(francisco),
  segundo: () => compileProject(segundo),
  snoqualmie: () => compileProject(snoqualmie),
  longbeach: () => compileProject(longbeach),
}

const GOLDEN: Record<string, string> = {
  snow: 'fced18bf',
  'snow:classic': 'db6f05ac',
  rosemary: 'b9e5b296',
  'rosemary:classic': 'eb7f3f8c',
  lindsay: 'e5148a25',
  'lindsay:classic': 'c807c324',
  francisco: '3746f2ad',
  'francisco:classic': 'a95b5463',
  segundo: '71fefe0d',
  'segundo:classic': 'd8abaf29',
  snoqualmie: 'b3dc4b67',
  'snoqualmie:classic': 'f2692b1a',
  longbeach: '969da7af',
  'longbeach:classic': '45afbfe7',
  battle: 'd6d7f72a',
  'battle:classic': 'd6d7f72a',
}

afterEach(() => setRoute(null))

function mix(h: number, n: number) {
  return Math.imul((h ^ (n | 0)) >>> 0, FNV_PRIME) >>> 0
}

function q(v: number) {
  return Math.round(v * 1000)
}

function hex(h: number) {
  return (h >>> 0).toString(16).padStart(8, '0')
}

function hashTick(h: number, r: Race) {
  h = mix(h, q(r.tick))
  const karts = [...r.karts].sort((a, b) => a.seat - b.seat)
  for (const k of karts) {
    h = mix(h, q(k.s))
    h = mix(h, q(k.x))
    h = mix(h, q(k.v))
    h = mix(h, q(k.turn))
    h = mix(h, q(k.next))
    h = mix(h, k.finish === null ? -1 : q(k.finish))
    h = mix(h, k.retired ? 1 : 0)
    h = mix(h, q(k.resets))
  }
  if (r.arena) {
    for (const k of karts) {
      const d = r.arena.drivers[k.seat]
      h = mix(h, q(d.x))
      h = mix(h, q(d.z))
      h = mix(h, q(d.yaw))
      h = mix(h, q(d.balloons))
    }
  }
  return h
}

function configured(classic: boolean) {
  const r = createRace(SEATS, 1)
  if (!classic) r.difficulty = 'normal'
  r.hazards = true
  r.cpu = [1, 2, 3]
  return r
}

function runRoad(key: string, classic: boolean) {
  setRoute(routes[key](), true)
  const race = configured(classic)
  const rivals = new Map(
    SEATS.slice(1).map((seat) => [seat, new Rival('normal')]),
  )
  let h = FNV_OFFSET
  h = hashTick(h, race)
  for (let i = 0; i < TICKS; i++) {
    const inputs = new Map<number, Input>()
    inputs.set(0, trace(race.tick, 0))
    for (const k of race.karts) {
      const ai = rivals.get(k.seat)
      if (ai) inputs.set(k.seat, ai.input(race, k))
    }
    step(race, inputs)
    h = hashTick(h, race)
  }
  return hex(h)
}

function runBattle(classic: boolean) {
  setRoute(null)
  const race = initArena(configured(classic))
  let h = FNV_OFFSET
  h = hashTick(h, race)
  for (let i = 0; i < TICKS; i++) {
    const inputs = new Map<number, Input>()
    for (const k of race.karts) inputs.set(k.seat, arenaBot(race, k, 'normal'))
    stepArena(race, inputs)
    h = hashTick(h, race)
  }
  return hex(h)
}

describe('Legacy golden hashes', () => {
  for (const key of Object.keys(routes)) {
    it(key + ' normal matches the stored hash', () => {
      expect(runRoad(key, false)).toBe(GOLDEN[key])
    })
    it(key + ' classic matches the stored hash', () => {
      expect(runRoad(key, true)).toBe(GOLDEN[key + ':classic'])
    })
    it(key + ' is deterministic across two runs', () => {
      expect(runRoad(key, false)).toBe(runRoad(key, false))
      expect(runRoad(key, true)).toBe(runRoad(key, true))
    })
  }
  it('battle normal matches the stored hash', () => {
    expect(runBattle(false)).toBe(GOLDEN.battle)
  })
  it('battle classic matches the stored hash', () => {
    expect(runBattle(true)).toBe(GOLDEN['battle:classic'])
  })
  it('battle is deterministic across two runs', () => {
    expect(runBattle(false)).toBe(runBattle(false))
    expect(runBattle(true)).toBe(runBattle(true))
  })
})
