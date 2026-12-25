// How a battle feels to people who rarely play. The drivers in here see only
// what is in their pane, react late, steer in steps and know no ways.
//
//   ./node_modules/.bin/esbuild tools/battle-feel.ts --bundle \
//     --platform=node | node - park [battles] [mode,mode] [blind]
//
// Modes: people (four of them), solo (one against three computer drivers on
// Standard), kids (two children and two computer drivers on Family).
import {
  ARENA_KEYS,
  arenaOf,
  battleBot,
  initBattle,
  standing,
  stepBattle,
  type ArenaKey,
} from '../packages/battle'
import type { BattleSkill } from '../packages/battle/bots'
import { rimGap, sight, spaceOf, type Space } from '../packages/battle/space'
import type { Input } from '../packages/contracts'
import { gpSample } from '../packages/gp/hash'
import type { GpKart } from '../packages/gp/types'
import { createRace, type Race } from '../packages/sim'

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** Half the width of the picture, from this far behind the kart. */
const HALF = 0.8
const BEHIND = 5.5

/** Do they follow the arrows that lead to the others? */
const ARROWS = process.argv[5] !== 'blind'

type Eye = { off: number; far: number }
/** Is a place in somebody's picture, with nothing in front of it? */
function sees(
  s: Space,
  room: number,
  k: GpKart,
  x: number,
  y: number,
  z: number,
  most = 55,
): Eye | null {
  const [fx, fz] = [Math.sin(k.yaw), -Math.cos(k.yaw)]
  const [cx, cz] = [k.x - fx * BEHIND, k.z - fz * BEHIND]
  const far = Math.hypot(x - k.x, z - k.z)
  if (far > most) return null
  if (Math.abs(wrap(Math.atan2(x - cx, -(z - cz)) - k.yaw)) > HALF) return null
  if (sight(s, room, k.x, k.y + 1.7, k.z, x, y + 1, z, 0, true) < 1) return null
  return { off: wrap(Math.atan2(x - k.x, -(z - k.z)) - k.yaw), far }
}

type Person = {
  late: Input[]
  steer: number
  until: number
  lost: number
  way: number
  got: number
  item: string | null
}
const person = (): Person => ({
  late: [],
  steer: 0,
  until: 0,
  lost: 0,
  way: 1,
  got: 0,
  item: null,
})

/** What somebody would do about what is in the picture right now. */
function drive(
  s: Space,
  race: Race,
  k: GpKart,
  p: Person,
  delay: number,
): Input {
  const st = race.battle!
  const me = st.drivers[k.seat]
  const { room } = me
  const armed = !!k.item && k.rouletteTicks <= 0
  if (k.item !== p.item) {
    p.item = k.item
    p.got = race.tick
  }
  let foe: Eye | null = null
  let near = Infinity
  for (const o of race.gp!.karts) {
    if (o === k || !standing(race, o.seat)) continue
    if (st.drivers[o.seat].room !== room) continue
    const e = sees(s, room, k, o.x, o.y, o.z)
    if (!e) continue
    near = Math.min(near, e.far)
    if (!foe || e.far + Math.abs(e.off) * 20 < foe.far + Math.abs(foe.off) * 20)
      foe = e
  }
  let box: Eye | null = null
  if (!k.item)
    s.def.boxes.forEach((b, i) => {
      if (race.gp!.boxes[i].cool > 0 || Math.abs(b.y - k.y) > 2.5) return
      const e = sees(s, room, k, b.x, b.y, b.z, 40)
      if (e && (!box || e.far + Math.abs(e.off) * 16 < box.far)) box = e
    })
  let goal = (k.item ? foe : (box ?? foe)) as Eye | null
  if (!goal && ARROWS) {
    // An arrow at the rim of the pane says where the nearest of them is.
    for (const o of race.gp!.karts) {
      if (o === k || !standing(race, o.seat)) continue
      if (st.drivers[o.seat].room !== room) continue
      const far = Math.hypot(o.x - k.x, o.z - k.z)
      const off = wrap(Math.atan2(o.x - k.x, -(o.z - k.z)) - k.yaw)
      if (!goal || far < (goal as Eye).far) goal = { off, far }
    }
  }
  // How far it is free, that way.
  const v = Math.hypot(k.vx, k.vz)
  const reach = 7 + v * 0.7
  const free = (a: number) => {
    const yaw = k.yaw + a
    const [x, z] = [k.x + Math.sin(yaw) * reach, k.z - Math.cos(yaw) * reach]
    const y = k.y + 0.7
    const t = sight(s, room, k.x, y, k.z, x, y, z, 0.6, false)
    const rim = rimGap(s.def.rooms[room], x, z)
    return Math.min(t, 1 + Math.min(0, rim - 1) / reach)
  }
  let want = 0
  if (goal && (ARROWS || Math.abs(goal.off) < 1.2)) {
    want = goal.off
    p.lost = 0
  } else {
    p.lost++
    // Nobody there: turn round after a while, always the same way.
    if (p.lost % 300 === 299) p.way = -p.way
    if (p.lost > 90) want = 0.5 * p.way
  }
  const ahead = free(Math.max(-0.5, Math.min(0.5, want)))
  if (ahead < 0.97 && !(goal && goal.far < ahead * reach + 1)) {
    const [l, r] = [free(-0.6), free(0.6)]
    const side = Math.abs(l - r) < 0.05 ? p.way : r > l ? 1 : -1
    want = side * (ahead < 0.6 ? 1.2 : 0.5)
  }
  if (race.tick >= p.until) {
    // The stick is pushed a bit too far or not far enough, in steps.
    const off = (gpSample(race.seed, k.seat, race.tick) - 0.5) * 0.16
    const e = want + off
    const steer = Math.abs(e) < 0.1 ? 0 : Math.abs(e) < 0.32 ? 0.5 : 1
    p.steer = steer * Math.sign(e)
    p.until = race.tick + 8
  }
  let use = false
  const held = race.tick - p.got
  if (armed) {
    const { item } = k
    if (item === 'bouncer' || item === 'seeker')
      use = me.locked || (!!foe && Math.abs(foe.off) < 0.14 && foe.far < 26)
    else if (item === 'mushroom')
      use = (!!foe && Math.abs(foe.off) < 0.2 && foe.far < 14) || held > 360
    else if (item === 'horn') use = near < 6 || held > 700
    else use = held > 110
  }
  p.late.push({ steer: p.steer, brake: false, gas: true, use })
  return p.late.length > delay ? p.late.shift()! : { steer: 0, brake: false }
}

type Sum = Record<string, number>
const MODES = {
  people: { level: 'normal', bots: 0, late: 15, help: false },
  solo: { level: 'normal', bots: 3, late: 15, help: false },
  kids: { level: 'easy', bots: 2, late: 24, help: true },
} as const

function measure(arena: ArenaKey, mode: keyof typeof MODES, battles: number) {
  const { level, bots, late, help } = MODES[mode]
  const s = spaceOf(arenaOf(arena))
  const sum: Sum = {}
  const add = (k: string, n = 1) => (sum[k] = (sum[k] ?? 0) + n)
  const waits: number[] = []
  for (let n = 0; n < battles; n++) {
    const race = createRace([0, 1, 2, 3], 11 + n * 17)
    const people = [0, 1, 2, 3].filter((seat) => (seat + n) % 4 >= bots)
    race.cpu = [0, 1, 2, 3].filter((seat) => !people.includes(seat))
    const all = [0, 1, 2, 3]
    initBattle(race, {
      arena,
      klass: level === 'easy' ? 'picnic' : 'rally',
      assists: all.map((seat) => help && people.includes(seat)),
      autoGas: all.map(() => false),
      wallSoft: all.map((seat) => help && people.includes(seat)),
      level,
    })
    const who = all.map(person)
    const thrown = all.map(() => false)
    const gone = all.map(() => 0)
    while (!race.done && race.tick < 60 * 400) {
      const st = race.battle!
      const inputs = new Map<number, Input>()
      for (const k of race.gp!.karts)
        inputs.set(
          k.seat,
          people.includes(k.seat)
            ? standing(race, k.seat)
              ? drive(s, race, k, who[k.seat], late)
              : { steer: 0, brake: false }
            : battleBot(race, k.seat, level as BattleSkill),
        )
      const held = race.gp!.karts.map((k) => k.item)
      stepBattle(race, inputs)
      for (const e of race.gp!.events) {
        if (e.kind === 'balloon' && people.includes(e.a) && e.a !== e.seat)
          add('pops')
        if (e.kind === 'balloon' && people.includes(e.seat)) add('lost')
        if (!people.includes(e.seat)) continue
        if (e.kind === 'wall') add('wall')
        if (e.kind === 'scrape') add('scrape')
        if (e.kind === 'rescue') add('rescue')
        if (e.kind === 'lock') add('locks')
        if (e.kind === 'portal') add('portals')
        if (e.kind === 'roulette') add('items')
        if (e.kind === 'itemFire') {
          const i = race.gp!.karts.findIndex((k) => k.seat === e.seat)
          thrown[e.seat] = held[i] === 'bouncer' || held[i] === 'seeker'
          if (thrown[e.seat]) add('throws')
        }
      }
      for (const h of st.hits)
        if (
          h.tick === race.tick - 1 &&
          people.includes(h.by) &&
          h.by !== h.seat
        )
          if (h.cause === 'bouncer' || h.cause === 'seeker') add('hits')
      if (race.gp!.flow !== 'race' || race.tick % 6) continue
      for (const k of race.gp!.karts) {
        if (!people.includes(k.seat) || !standing(race, k.seat)) continue
        add('time', 0.1)
        add('speed', Math.hypot(k.vx, k.vz) * 0.1)
        const { room } = st.drivers[k.seat]
        let seen = false
        let near = Infinity
        for (const o of race.gp!.karts) {
          if (o === k || !standing(race, o.seat)) continue
          if (st.drivers[o.seat].room !== room) continue
          near = Math.min(near, Math.hypot(o.x - k.x, o.z - k.z))
          if (sees(s, room, k, o.x, o.y, o.z)) seen = true
        }
        if (seen) {
          add('seen', 0.1)
          if (gone[k.seat] > 0.5) waits.push(gone[k.seat])
          gone[k.seat] = 0
        } else gone[k.seat] += 0.1
        if (near < 25) add('near', 0.1)
      }
    }
    const { winners } = race.battle!
    add('wins', winners.filter((w) => people.includes(w)).length)
    add('won', winners.length)
    add('seats', people.length)
    add('length', race.battle!.clock / 60)
  }
  waits.sort((a, b) => a - b)
  const per = (k: string, by: string) => (sum[k] ?? 0) / (sum[by] || 1)
  const r = (x: number, d = 1) => x.toFixed(d).padStart(5)
  return (
    `${arena.padEnd(7)}${mode.padEnd(7)}` +
    `walls/min ${r(per('wall', 'time') * 60)} scrapes/min ${r(per('scrape', 'time') * 60)}` +
    ` | seen ${r(per('seen', 'time') * 100, 0)}% near ${r(per('near', 'time') * 100, 0)}%` +
    ` wait p90 ${r(waits[Math.floor(waits.length * 0.9)] ?? 0)}s max ${r(waits.at(-1) ?? 0, 0)}s` +
    ` | throws ${r(per('throws', 'seats'))} hit ${r(per('hits', 'throws') * 100, 0)}%` +
    ` | pops ${r(per('pops', 'seats'))} lost ${r(per('lost', 'seats'))}` +
    ` wins ${r(per('wins', 'won') * 100, 0)}% (fair ${r((4 - bots) * 25, 0)}%)` +
    ` | ${r(sum.length / battles, 0)}s v ${r(per('speed', 'time'))} rescue ${sum.rescue ?? 0}`
  )
}

const [, , which = 'all', many = '12', modes = 'people,solo,kids'] =
  process.argv
for (const arena of ARENA_KEYS)
  if (which === 'all' || which === arena)
    for (const mode of modes.split(',') as (keyof typeof MODES)[])
      console.log(measure(arena, mode, Number(many)))
