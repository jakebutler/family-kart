import { gpSample } from '../gp/hash'
import {
  applyBoost,
  BOOST_MUSHROOM,
  DT,
  fwdX,
  fwdZ,
  HZ,
  popBubble,
  pushEvent,
  speedXZ,
  spinTicksFor,
  startSpin,
  wrapPi,
} from '../gp/physics'
import {
  GP_ITEMS,
  type GpItemId,
  type GpKart,
  type GpProjectile,
  type GpState,
} from '../gp/types'
import type { Race } from '../sim'
import { carry, floating, portalHit } from './drive'
import { flood, navOf, near, newFlood, pathTo, type Flood } from './nav'
import {
  floorAt,
  roofAt,
  sight,
  stand,
  touch,
  touching,
  type Space,
} from './space'
import type { BattleState, Cause } from './types'

/** A peel or shell that is held behind the kart as a shield. */
export const HELD = -1
const BACK = 1.55
const RADIUS = 0.45
const REACH = 1.55

const BOUNCER = { speed: 19, bounces: 9, life: 9 * HZ }
const SEEKER = { speed: 15.5, turn: 3.6, life: 8 * HZ, scrapes: 5 }
const PEEL_LIFE = 40 * HZ
const BUBBLE = 9 * HZ
export const HORN = 7

/** Chances with three balloons or more, two, one, and in the last part. */
const ROLL: readonly (readonly [GpItemId, ...number[]])[] = [
  ['peel', 18, 13, 8, 3],
  ['bouncer', 30, 26, 20, 22],
  ['seeker', 10, 14, 16, 14],
  ['mushroom', 24, 22, 20, 30],
  ['bubble', 9, 11, 14, 6],
  ['horn', 6, 8, 10, 11],
  ['star', 1, 4, 10, 14],
]

export function rollItem(race: Race, seat: number, pickups: number): GpItemId {
  const st = race.battle!
  const { balloons: left, pops } = st.drivers[seat]
  // On Family, whoever has not popped anything yet gets a hand.
  if (st.level === 'easy' && !pops && st.clock > 25 * HZ) {
    const luck = gpSample(race.seed, seat, 6007 + pickups * 61)
    if (luck < 0.8) return luck < 0.55 ? 'seeker' : 'star'
  }
  const col = st.sudden >= 0 ? 4 : left >= 3 ? 1 : left === 2 ? 2 : 3
  const sum = ROLL.reduce((n, row) => n + (row[col] as number), 0)
  let u = gpSample(race.seed, seat, 7001 + pickups * 61) * sum
  for (const row of ROLL) {
    u -= row[col] as number
    if (u < 0) return row[0]
  }
  return 'bouncer'
}

function take(gp: GpState): GpProjectile | null {
  let old: GpProjectile | null = null
  for (const p of gp.projectiles) {
    if (!p.live) {
      old = p
      break
    }
  }
  if (!old) return null
  Object.assign(old, {
    id: gp.nextProjId++,
    live: true,
    age: 0,
    bounce: 0,
    target: -1,
    vx: 0,
    vy: 0,
    vz: 0,
  })
  old.i = 0
  return old
}

export function heldBy(gp: GpState, seat: number) {
  return gp.projectiles.find(
    (p) => p.live && p.bounce === HELD && p.owner === seat,
  )
}

export function letGo(gp: GpState, k: GpKart) {
  const p = heldBy(gp, k.seat)
  if (p) p.live = false
  k.trail = false
}

function burst(gp: GpState, p: GpProjectile, tick: number) {
  p.live = false
  pushEvent(gp, tick, 'explode', p.owner, p.id)
}

const kindOf = (item: GpItemId | null) =>
  item === 'peel' || item === 'seeker' || item === 'bouncer' ? item : null

function behind(k: GpKart, p: GpProjectile) {
  p.x = k.x - fwdX(k.yaw) * BACK
  p.y = k.y + 0.28
  p.z = k.z - fwdZ(k.yaw) * BACK
  p.yaw = k.yaw
}

function throwOut(
  s: Space,
  race: Race,
  k: GpKart,
  kind: 'bouncer' | 'seeker',
  back: boolean,
) {
  const gp = race.gp!
  const st = race.battle!
  const p = take(gp)
  if (!p) return
  const yaw = back ? wrapPi(k.yaw + Math.PI) : k.yaw
  const speed = kind === 'bouncer' ? BOUNCER.speed : SEEKER.speed
  const room = st.drivers[k.seat].room
  p.kind = kind
  p.owner = k.seat
  p.x = k.x + fwdX(yaw) * 1.7
  p.z = k.z + fwdZ(yaw) * 1.7
  p.y = k.y + 0.4
  // Right at a wall it starts from the middle of the kart.
  if (touching(s, room, p.x, p.z, p.y, RADIUS)) {
    p.x = k.x
    p.z = k.z
  }
  const along = Math.max(0, k.vx * fwdX(yaw) + k.vz * fwdZ(yaw))
  const v = Math.max(speed, along + 6)
  p.vx = fwdX(yaw) * v
  p.vz = fwdZ(yaw) * v
  p.vy = Math.max(0, k.vy)
  p.yaw = yaw
  p.i = room
  p.target = kind === 'seeker' ? prey(race, k) : -1
}

/** Whom a seeker goes after: the nearest by road, rather in front. */
function prey(race: Race, k: GpKart) {
  const st = race.battle!
  let best = -1
  let gap = Infinity
  for (const o of race.gp!.karts) {
    const d = st.drivers[o.seat]
    if (o.seat === k.seat || d.balloons <= 0) continue
    const dx = o.x - k.x
    const dz = o.z - k.z
    const far = Math.hypot(dx, dz)
    const ahead = (dx * fwdX(k.yaw) + dz * fwdZ(k.yaw)) / (far || 1)
    const score =
      far * (1.35 - 0.5 * ahead) +
      (d.room === st.drivers[k.seat].room ? 0 : 60) +
      Math.abs(o.y - k.y) * 3
    if (score < gap) {
      gap = score
      best = o.seat
    }
  }
  return best
}

export type Pop = (seat: number, by: number, cause: Cause) => boolean

/** Uses what a driver holds. */
export function useNow(
  s: Space,
  race: Race,
  k: GpKart,
  back: boolean,
  pop: Pop,
) {
  const gp = race.gp!
  const st = race.battle!
  const tick = race.tick
  const item = k.item
  if (!item) return
  letGo(gp, k)
  k.item = null
  pushEvent(gp, tick, 'itemFire', k.seat, GP_ITEMS.indexOf(item))
  if (item === 'mushroom') {
    applyBoost(
      k,
      Math.round(gp.tune.mushroomSec * HZ),
      gp.tune.mushroomMul,
      BOOST_MUSHROOM,
    )
    // It bites at once: a ram has to be quick.
    const v = Math.max(speedXZ(k), k.stats.speed * 0.95)
    if (k.mode === 'ground') {
      k.vx = fwdX(k.yaw) * v
      k.vz = fwdZ(k.yaw) * v
    }
  } else if (item === 'bubble') k.bubbleTicks = BUBBLE
  else if (item === 'star') {
    k.starTicks = gp.tune.starTicks
    k.starWas = 1
    pushEvent(gp, tick, 'starOn', k.seat, k.starTicks)
  } else if (item === 'horn') blow(s, race, k, pop)
  else if (item === 'peel') {
    const p = take(gp)
    if (!p) return
    p.kind = 'peel'
    p.owner = k.seat
    behind(k, p)
    p.i = st.drivers[k.seat].room
    if (touching(s, p.i, p.x, p.z, p.y, 0.2)) {
      p.x = k.x
      p.z = k.z
    }
  } else throwOut(s, race, k, item === 'seeker' ? 'seeker' : 'bouncer', back)
}

/** A peel that makes a kart slip but pops nothing: from those who are out. */
export const PRANK = -2

/** Lets a peel fall where this kart will be in a moment. */
export function dropPeel(s: Space, race: Race, owner: number, k: GpKart) {
  const p = take(race.gp!)
  if (!p) return false
  const room = race.battle!.drivers[k.seat].room
  const v = speedXZ(k)
  const [dx, dz] = v > 2 ? [k.vx / v, k.vz / v] : [fwdX(k.yaw), fwdZ(k.yaw)]
  const y = k.y + 0.7
  let far = Math.max(5, Math.min(13, v * 1.05))
  const [x, z] = [k.x + dx * far, k.z + dz * far]
  far *= sight(s, room, k.x, y, k.z, x, y, z, 0.6, false)
  p.kind = 'peel'
  p.owner = owner
  p.target = PRANK
  p.i = room
  p.x = k.x + dx * far
  p.z = k.z + dz * far
  p.y = Math.min(k.y + 9, roofAt(s, room, p.x, p.z, k.y) - 0.6)
  p.yaw = k.yaw
  return true
}

/** Everyone near is blown away, and shells burst. Walls keep it off. */
function blow(s: Space, race: Race, k: GpKart, pop: Pop) {
  const gp = race.gp!
  const st = race.battle!
  const tick = race.tick
  const room = st.drivers[k.seat].room
  for (const p of gp.projectiles)
    if (
      p.live &&
      p.owner !== k.seat &&
      p.i === room &&
      Math.hypot(p.x - k.x, p.y - k.y, p.z - k.z) < HORN + 1
    )
      burst(gp, p, tick)
  for (const o of gp.karts) {
    const d = st.drivers[o.seat]
    if (o === k || d.balloons <= 0 || d.room !== room) continue
    const dx = o.x - k.x
    const dz = o.z - k.z
    const far = Math.hypot(dx, dz)
    if (far > HORN || Math.abs(o.y - k.y) > 3) continue
    const y = k.y + 0.8
    if (sight(s, room, k.x, y, k.z, o.x, o.y + 0.8, o.z, 0, false) < 1) continue
    const hit = pop(o.seat, k.seat, 'horn')
    const push = hit ? 13 : 8
    o.vx += (dx / (far || 1)) * push
    o.vz += (dz / (far || 1)) * push
    o.vy = 5
    if (o.mode === 'ground') o.mode = 'air'
  }
  st.cat.stir += 0.5
}

/** Reads the ITEM button: tap to use, hold to keep it behind as a shield. */
export function pressItem(
  s: Space,
  race: Race,
  k: GpKart,
  use: boolean,
  hold: boolean,
  back: boolean,
  pop: Pop,
) {
  const gp = race.gp!
  const edge = use && !k.prevUse
  k.prevUse = use ? 1 : 0
  k.prevHold = hold ? 1 : 0
  if (k.rouletteTicks > 0) {
    const gone = gp.tune.rouletteTicks - k.rouletteTicks
    if (edge && gone >= gp.tune.rouletteStopAfter) {
      k.rouletteTicks = 0
      pushEvent(
        gp,
        race.tick,
        'rouletteStop',
        k.seat,
        GP_ITEMS.indexOf(k.item ?? 'peel'),
      )
    }
    return
  }
  if (k.mode === 'spin') return
  const kind = kindOf(k.item)
  if (hold && kind) {
    let p = heldBy(gp, k.seat)
    if (!p) {
      p = take(gp) ?? undefined
      if (!p) return
      p.kind = kind
      p.owner = k.seat
      p.bounce = HELD
      p.target = k.seat
    }
    k.trail = true
    return
  }
  if (!hold && k.trail && kind) return useNow(s, race, k, back, pop)
  if (edge) useNow(s, race, k, back, pop)
}

/** A driver who is out or hit loses hold of what was behind the kart. */
export function carryHeld(race: Race) {
  const gp = race.gp!
  for (const p of gp.projectiles) {
    if (!p.live || p.bounce !== HELD) continue
    const k = gp.karts.find((o) => o.seat === p.owner)
    if (!k || !k.trail || !race.battle!.drivers[p.owner].balloons) {
      p.live = false
      continue
    }
    behind(k, p)
    p.i = race.battle!.drivers[p.owner].room
  }
}

const floods = new WeakMap<object, Flood>()
const way: number[] = []

/** Turns a seeker along the shortest way to its target. */
function home(s: Space, race: Race, p: GpProjectile) {
  const gp = race.gp!
  const st = race.battle!
  const t = gp.karts.find((o) => o.seat === p.target)
  if (!t || st.drivers[t.seat].balloons <= 0) return
  const room = p.i ?? 0
  let gx = t.x
  let gz = t.z
  const y = p.y + 0.3
  const direct =
    st.drivers[t.seat].room === room &&
    Math.abs(t.y - p.y) < 1.4 &&
    sight(s, room, p.x, y, p.z, t.x, t.y + 0.7, t.z, 0.35, false) >= 1
  if (!direct) {
    const nav = navOf(s.def)
    let f = floods.get(p)
    if (!f) floods.set(p, (f = newFlood(nav)))
    const from = near(nav, p.x, p.y, p.z, room, st.pattern)
    const d = st.drivers[t.seat]
    const to = near(nav, t.x, t.y, t.z, d.room, st.pattern)
    if (from < 0 || to < 0) return
    flood(nav, f, from, st.pattern)
    pathTo(f, to, way)
    if (!way.length) return
    // As far along the way as it can see.
    let aim = way[0]
    let i = 0
    for (; i < Math.min(way.length, 9); i++) {
      const j = way[i]
      if (f.via[j] >= 0) {
        const q = s.def.portals[f.via[j]]
        gx = q.x - Math.sin(q.yaw) * 2
        gz = q.z + Math.cos(q.yaw) * 2
        aim = -1
        break
      }
      if (
        i &&
        sight(
          s,
          room,
          p.x,
          y,
          p.z,
          nav.x[j],
          nav.y[j] + 0.5,
          nav.z[j],
          0.6,
          false,
        ) < 1
      )
        break
      aim = j
    }
    if (aim >= 0) {
      gx = nav.x[aim]
      gz = nav.z[aim]
    }
  }
  p.target = t.seat
  const want = Math.atan2(gx - p.x, -(gz - p.z))
  const most = SEEKER.turn * DT
  p.yaw = wrapPi(p.yaw + Math.max(-most, Math.min(most, wrapPi(want - p.yaw))))
}

export function stepShells(s: Space, race: Race, pop: Pop) {
  const gp = race.gp!
  const st = race.battle!
  const tick = race.tick
  const { portals } = s.def
  for (const p of gp.projectiles) {
    if (!p.live) continue
    p.age++
    const held = p.bounce === HELD
    const room = p.i ?? 0
    if (!held) {
      const px = p.x
      const pz = p.z
      if (p.kind === 'seeker') {
        home(s, race, p)
        p.vx = fwdX(p.yaw) * SEEKER.speed
        p.vz = fwdZ(p.yaw) * SEEKER.speed
      }
      p.x += p.vx * DT
      p.z += p.vz * DT
      p.vy -= gp.tune.gravity * (floating(st, room) ? 0.1 : 1) * DT
      p.y += p.vy * DT
      const ground = floorAt(s, room, p.x, p.z, p.y) + 0.28
      if (p.y < ground) {
        p.y = ground
        p.vy = stand.on >= 0 && s.blocks[stand.on].springy ? 8 : 0
      }
      const life =
        p.kind === 'peel'
          ? PEEL_LIFE
          : p.kind === 'seeker'
            ? SEEKER.life
            : BOUNCER.life
      if (p.age > life) {
        burst(gp, p, tick)
        continue
      }
      const i = p.kind === 'peel' ? -1 : portalHit(s, room, p, px, pz)
      if (i >= 0) {
        const to = portals[portals[i].to]
        carry(portals[i], to, p)
        p.i = to.room
      }
      if (
        p.kind !== 'peel' &&
        touching(s, p.i ?? 0, p.x, p.z, p.y - 0.28, RADIUS, 0.7, 0.3)
      ) {
        const { nx, nz, depth } = touch
        p.x += nx * depth
        p.z += nz * depth
        const into = p.vx * nx + p.vz * nz
        if (into < 0) {
          p.bounce++
          if (p.kind === 'bouncer') {
            p.vx -= 2 * into * nx
            p.vz -= 2 * into * nz
            p.yaw = Math.atan2(p.vx, -p.vz)
            pushEvent(gp, tick, 'ricochet', p.owner, p.id, p.bounce)
          } else p.age += 20
          const most =
            p.kind === 'bouncer' ? BOUNCER.bounces : SEEKER.scrapes * 9
          if (p.bounce > most) {
            burst(gp, p, tick)
            continue
          }
        }
      }
    }
    for (const o of gp.karts) {
      const d = st.drivers[o.seat]
      if (d.balloons <= 0 || d.room !== p.i) continue
      if (held && o.seat === p.owner) continue
      // Its own thrower gets a moment to drive clear.
      if (o.seat === p.owner && p.age < (p.kind === 'peel' ? 45 : 32)) continue
      if (Math.abs(p.y - 0.28 - o.y) > 1.3) continue
      if (Math.hypot(p.x - o.x, p.z - o.z) > REACH) continue
      if (o.invulnTicks > 0 && p.kind === 'peel') continue
      const kind = p.kind === 'jay' ? 'seeker' : p.kind
      if (held) {
        const k = gp.karts.find((q) => q.seat === p.owner)
        if (k) {
          k.item = null
          k.trail = false
        }
      }
      burst(gp, p, tick)
      // On Family one's own shell only makes one slip, too.
      const mild =
        (p.target === PRANK && p.kind === 'peel') ||
        (o.seat === p.owner && st.level === 'easy')
      if (mild) {
        if (o.starTicks > 0 || popBubble(gp, o, tick)) break
        startSpin(gp, o, spinTicksFor(gp), tick)
        o.invulnTicks = Math.max(o.invulnTicks, 1.5 * HZ)
        break
      }
      if (o.starTicks <= 0) pop(o.seat, p.owner, kind)
      break
    }
    if (!p.live || p.kind === 'peel') continue
    // Shells break on whatever is held behind a kart, and on each other.
    for (const q of gp.projectiles) {
      if (q === p || !q.live || q.i !== p.i) continue
      if (q.owner === p.owner && (p.age < 20 || q.age < 20)) continue
      if (held && q.bounce === HELD) continue
      if (Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) > 1) continue
      for (const h of [p, q])
        if (h.bounce === HELD) {
          const k = gp.karts.find((o) => o.seat === h.owner)
          if (k) {
            k.item = null
            k.trail = false
          }
        }
      burst(gp, p, tick)
      burst(gp, q, tick)
      break
    }
  }
}

export function takeBoxes(s: Space, race: Race) {
  const gp = race.gp!
  const st = race.battle!
  const spots = s.def.boxes
  for (const b of gp.boxes) if (b.cool > 0) b.cool--
  for (const k of gp.karts) {
    const d = st.drivers[k.seat]
    if (d.balloons <= 0) continue
    if (k.rouletteTicks > 0 && --k.rouletteTicks <= 0)
      pushEvent(
        gp,
        race.tick,
        'rouletteStop',
        k.seat,
        GP_ITEMS.indexOf(k.item ?? 'peel'),
      )
    if (k.starWas && k.starTicks <= 0) {
      k.starWas = 0
      pushEvent(gp, race.tick, 'starOff', k.seat)
    }
    for (let i = 0; i < spots.length; i++) {
      if (gp.boxes[i].cool > 0) continue
      const b = spots[i]
      const lift = floating(st, d.room) ? 3 : 1.7
      if (Math.abs(k.y - b.y) > lift) continue
      if (Math.hypot(k.x - b.x, k.z - b.z) > 1.9) continue
      gp.boxes[i].cool = gp.tune.boxRespawn
      pushEvent(gp, race.tick, 'box', k.seat, i)
      if (k.item || k.rouletteTicks > 0) continue
      k.pickups = (k.pickups ?? 0) + 1
      k.item = rollItem(race, k.seat, k.pickups)
      k.rouletteTicks = gp.tune.rouletteTicks
      pushEvent(gp, race.tick, 'roulette', k.seat, GP_ITEMS.indexOf(k.item))
    }
  }
}

export { popBubble }
