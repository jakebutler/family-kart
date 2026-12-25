import type { Race } from '../sim'
import type { RadarView } from './radar'
import { ARENA_KEYS, type BattleDriver, type BattleState } from './types'

const MOODS = ['sleep', 'stir', 'awake'] as const

/** A battle as a phone needs it that draws its own picture. */
export type BattleView = {
  /** Index of the arena, clock, sudden, ring, slide, pattern. */
  n: [number, number, number, number, number, number, number?]
  /**
   * Balloons, pops, tick when out, has left, room, grudge, whom it has in its
   * sights, and for how long: below 0 with nothing to throw. Shells left. For
   * each seat.
   */
  d: [
    number,
    number,
    number,
    number,
    number,
    number,
    number?,
    number?,
    number?,
  ][]
  /** Sliding walls that are not where they began: index and how far. */
  o?: [number, number][]
  /** Flaps that swing: index, ticks since the push, direction. */
  f?: [number, number, number][]
  /** The cat: mood, index of the swat, its ticks. */
  c?: [number, number, number]
  /** The globe that is shaken, and its ticks. */
  s?: [number, number]
  /** Rooms that go dark. */
  k?: number[]
  w?: number[]
  /** The item box under the spare balloon. */
  b?: number
}

/** What a radar shows of a battle. */
export function radarOf(race: Race): RadarView | null {
  const st = race.battle
  if (!st || !race.gp) return null
  const tenth = (n: number) => Math.round(n * 10) / 10
  return {
    arena: st.arena,
    tick: race.tick,
    karts: race.gp.karts.map((k) => {
      const d = st.drivers[k.seat]
      return [
        k.seat,
        tenth(k.x),
        tenth(k.z),
        Math.round(k.yaw * 100) / 100,
        d.balloons,
        d.room,
      ]
    }),
    slides: Object.fromEntries(Object.entries(st.out).filter(([, u]) => u)),
    ring: st.sudden >= 0 ? tenth(st.ring) : 0,
    dark: st.dark.flatMap((n, i) => (n > 0 ? [i] : [])),
    foes: st.drivers.map((d) => d.grudge),
    ...(st.spare.at >= 0 ? { spare: st.spare.at } : {}),
  }
}

const LEVELS = ['easy', 'normal', 'hard'] as const
/** A flap has stopped swinging after this. */
const SWING = 240

export function packBattle(st: BattleState, tick: number): BattleView {
  const v: BattleView = {
    n: [
      ARENA_KEYS.indexOf(st.arena),
      st.clock,
      st.sudden,
      Math.round(st.ring * 100) / 100,
      st.slide,
      st.pattern,
      LEVELS.indexOf(st.level),
    ],
    d: st.drivers.map((d) => [
      d.balloons,
      d.pops,
      d.out,
      d.gone ? 1 : 0,
      d.room,
      d.grudge,
      d.aim,
      // Below 0 without anything to throw.
      (Math.min(999, d.aimT) + 1) * (d.locked ? 1 : -1),
      d.shots,
    ]),
  }
  const out = Object.entries(st.out).filter(([, u]) => u)
  if (out.length)
    v.o = out.map(([i, u]) => [Number(i), Math.round(u * 1000) / 1000])
  const f = st.flapTick.flatMap((t, i): [number, number, number][] =>
    tick - t < SWING ? [[i, tick - t, st.flapDir[i]]] : [],
  )
  if (f.length) v.f = f
  if (st.cat.mood !== 'sleep' || st.cat.swat >= 0)
    v.c = [MOODS.indexOf(st.cat.mood), st.cat.swat, st.cat.t]
  if (st.shake.room >= 0) v.s = [st.shake.room, st.shake.t]
  if (st.dark.some((n) => n)) v.k = st.dark
  if (st.winners.length) v.w = st.winners
  if (st.spare.at >= 0) v.b = st.spare.at
  return v
}

function blank(seat: number): BattleDriver {
  return {
    seat,
    balloons: 0,
    pops: 0,
    steals: 0,
    out: -1,
    gone: true,
    room: 0,
    trips: 0,
    portalCool: 0,
    lastFoe: -1,
    grudge: -1,
    prank: 0,
    safeX: 0,
    safeY: 0,
    safeZ: 0,
    safeYaw: 0,
    dread: 0,
    stuck: 0,
    fromX: 0,
    fromZ: 0,
    thud: 0,
    on: -1,
    aim: -1,
    aimT: 0,
    locked: false,
    shots: 0,
    glance: 0,
    glanceT: 0,
  }
}

export function openBattle(
  v: BattleView,
  tick: number,
  slides: number[] = [],
): BattleState {
  const [arena, clock, sudden, ring, slide, pattern, level] = v.n
  const out: Record<number, number> = {}
  for (const i of slides) out[i] = 0
  for (const [i, u] of v.o ?? []) out[i] = u
  const flapTick: number[] = []
  const flapDir: number[] = []
  for (const [i, age, dir] of v.f ?? []) {
    flapTick[i] = tick - age
    flapDir[i] = dir
  }
  for (let i = 0; i < 40; i++) {
    flapTick[i] ??= -9999
    flapDir[i] ??= 1
  }
  return {
    arena: ARENA_KEYS[arena] ?? 'park',
    drivers: v.d.map((d, seat) => {
      const [
        balloons,
        pops,
        out,
        gone,
        room,
        grudge,
        aim = -1,
        aimT = 0,
        shots = 0,
      ] = d
      return {
        ...blank(seat),
        balloons,
        pops,
        out,
        gone: !!gone,
        room,
        grudge,
        aim,
        aimT: Math.abs(aimT),
        locked: aimT > 0,
        shots,
      }
    }),
    clock,
    pattern,
    slide,
    out,
    flapTick,
    flapDir,
    cat: {
      mood: MOODS[v.c?.[0] ?? 0],
      stir: 0,
      swat: v.c?.[1] ?? -1,
      t: v.c?.[2] ?? 0,
      next: 0,
    },
    shake: { room: v.s?.[0] ?? -1, t: v.s?.[1] ?? 0, next: 0 },
    spare: { at: v.b ?? -1, next: 0 },
    sudden,
    dark: v.k ?? [0, 0, 0, 0],
    ring,
    winners: v.w ?? [],
    hits: [],
    level: LEVELS[level ?? 1] ?? 'normal',
  }
}

/** A battle as it is now, to be shown later. Nothing that moves is shared. */
export function copyBattle(race: Race): Race {
  const { gp, battle: st } = race
  if (!gp || !st) return race
  return {
    ...race,
    karts: race.karts.map((k) => ({ ...k })),
    gp: {
      ...gp,
      karts: gp.karts.map((k) => ({ ...k })),
      projectiles: gp.projectiles.map((p) => ({ ...p })),
      boxes: gp.boxes.map((b) => ({ ...b })),
      events: gp.events.slice(),
      recent: gp.recent?.slice(),
    },
    battle: {
      ...st,
      drivers: st.drivers.map((d) => ({ ...d })),
      out: { ...st.out },
      flapTick: st.flapTick.slice(),
      flapDir: st.flapDir.slice(),
      cat: { ...st.cat },
      shake: { ...st.shake },
      spare: { ...st.spare },
      dark: st.dark.slice(),
      winners: st.winners.slice(),
      hits: st.hits.slice(),
    },
  }
}

/**
 * The moment between two others, for slow motion, replays and phones. Nobody
 * is dragged through what they jumped over by a portal.
 */
export function blendBattle(a: Race, b: Race, u: number): Race {
  if (u <= 0 || !a.gp || !b.gp || !a.battle || !b.battle) return a
  if (u >= 1) return b
  const mix = (p: number, q: number) => p + (q - p) * u
  const turn = (p: number, q: number) => {
    const d = q - p
    return p + Math.atan2(Math.sin(d), Math.cos(d)) * u
  }
  const far = (p: { x: number; z: number }, q: { x: number; z: number }) =>
    Math.abs(p.x - q.x) + Math.abs(p.z - q.z) > 5
  const { battle } = a
  const next = b.battle
  return {
    ...a,
    tick: mix(a.tick, b.tick),
    gp: {
      ...a.gp,
      karts: a.gp.karts.map((k, i) => {
        const q = b.gp!.karts[i]
        if (!q || q.seat !== k.seat || far(k, q)) return k
        return {
          ...k,
          x: mix(k.x, q.x),
          y: mix(k.y, q.y),
          z: mix(k.z, q.z),
          yaw: turn(k.yaw, q.yaw),
          pitch: turn(k.pitch, q.pitch),
          roll: turn(k.roll, q.roll),
        }
      }),
      projectiles: a.gp.projectiles.map((p) => {
        if (!p.live) return p
        const q = b.gp!.projectiles.find((o) => o.id === p.id)
        if (!q?.live || far(p, q)) return p
        return { ...p, x: mix(p.x, q.x), y: mix(p.y, q.y), z: mix(p.z, q.z) }
      }),
    },
    battle: {
      ...battle,
      out: Object.fromEntries(
        Object.entries(battle.out).map(([i, p]) => [
          i,
          mix(p, next.out[Number(i)] ?? p),
        ]),
      ),
      cat:
        battle.cat.swat === next.cat.swat
          ? { ...battle.cat, t: mix(battle.cat.t, next.cat.t) }
          : battle.cat,
      shake:
        battle.shake.room === next.shake.room
          ? { ...battle.shake, t: mix(battle.shake.t, next.shake.t) }
          : battle.shake,
    },
  }
}
