import * as T from 'three'
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { at } from '../../../../gp/track'
import type { GpHazardPose } from '../../../../gp/types'
import {
  type Actor,
  actor,
  type Cast,
  castRoles,
  part,
  type Role,
} from '../../cast'
import { clamp, ease, hash } from '../../mesh'
import { joint } from '../../rig'
import type { Stage } from '../../stage'
import type { Steps } from '../../steps'
import type { Frame } from '../../theme'
import { butterfly, gull, swimmer, traveller, whale } from './critters'
import { across, between, C } from './draw'
import { FIELD } from './ground'
import { hangarLine } from './jumbo'
import {
  bannerPlane,
  beachBall,
  blockText,
  cases,
  coffeeTruck,
  locker,
  planeTyre,
  rocket,
  runaway,
  slats,
  sodaCan,
  stamp,
  surfers,
  train,
  trolley,
} from './movers'
import { FLEET, jet } from './planes'
import { life, type Show } from './life'
import { climb, flight, PAD, rising } from './story'
import { carouselHalf } from './terminal'
import { TAXI } from './town'

const HZ = 60
const TURN = Math.PI * 2

/**
 * The departures. While a jet can touch karts its place comes from the race.
 * Before that it rolls out of its hangar; afterwards it climbs into the haze.
 */
function* departures(stage: Stage, phone: boolean) {
  const { track } = stage
  const { seat } = hangarLine(stage)
  const defs = track.hazards.filter((h) => h.look?.startsWith('jet'))
  const waiting = (d: (typeof defs)[number], i: number) => {
    const a = actor(jet(FLEET[i % FLEET.length]), phone, 24)
    a.rig.shine.value = 0.55
    return { a, d, run: 0, last: new T.Vector3(), yaw: 0 }
  }
  const planes = new Map<number, ReturnType<typeof waiting>>()
  for (const [i, d] of defs.entries()) {
    planes.set(d.id, waiting(d, i))
    yield 'jet'
  }
  const pose = (p: GpHazardPose, f: Frame) => {
    const one = planes.get(p.id)
    if (!one) return
    const { a, d } = one
    const root = a.rig.root
    const side = (d.sway?.[0][1] ?? 1) < 0 ? -1 : 1
    const period = d.periodTicks
    const phase =
      (((f.tick - Math.round((d.delay ?? 0) * HZ)) % period) + period) % period
    // A gentler class has slower jets. The first sight of one tells which.
    const usual = Math.round(((d.s1! - d.s) / d.speed!) * HZ)
    if (p.active && phase < period - usual - 2)
      one.run = Math.round(usual / 0.8)
    const start = period - (one.run || usual)
    root.rotation.order = 'YXZ'
    let pitch = 0
    let roll = 0
    let wheels = 1
    a.live = true
    if (p.active) {
      const turn = ease(d.s, d.s + 40, p.s)
      root.position.set(p.x, p.y, p.z)
      root.rotation.y = -(p.yaw - side * 0.42 * (1 - turn))
      pitch =
        0.2 * ease(596, 636, p.s) -
        0.1 * ease(680, 740, p.s) +
        0.08 * ease(770, 800, p.s)
      // It leans into the bend with the karts below it.
      roll = 0.3 * ease(664, 700, p.s) * (1 - ease(776, 806, p.s))
      wheels = 1 - ease(668, 700, p.s)
      one.last.copy(root.position)
      one.yaw = p.yaw
    } else if (phase >= start - 1.9 * HZ) {
      const v = clamp((start - phase) / (1.9 * HZ), 0, 1)
      const q = seat(d.s - 5 * v, side * (40 + 40 * v), FIELD + 0.2 - 25)
      root.position.set(q.x, q.y, q.z)
      root.rotation.y = -(q.yaw - side * (0.42 + 1.1 * ease(0, 0.8, v)))
    } else if (phase < 2.5 * HZ && one.last.lengthSq()) {
      const t = phase / HZ
      const far = 25 * t + 16 * t * t
      root.position.set(
        one.last.x + Math.sin(one.yaw + 0.16 * t) * far,
        one.last.y + 8 * t + 7 * t * t,
        one.last.z - Math.cos(one.yaw + 0.16 * t) * far,
      )
      root.rotation.y = -(one.yaw + 0.2 * t)
      pitch = 0.28
      roll = -0.2 * t
      wheels = 0
    } else {
      a.live = false
      return
    }
    root.rotation.x = 0
    root.rotation.z = 0
    part(root, 'body').rotation.set(pitch, 0, roll)
    fly(root, f.t, p.id, wheels)
    a.at.copy(root.position)
    a.at.y += 7
  }
  return { actors: [...planes.values()].map((o) => o.a), pose, ids: planes }
}

/** Wheels, propellers and the light on the roof of any jet. */
function fly(root: T.Object3D, t: number, id: number, wheels: number) {
  const gear = part(root, 'gear')
  gear.visible = wheels > 0.02
  gear.scale.set(1, Math.max(0.02, wheels), 1)
  gear.position.y = 5.6 * (1 - wheels)
  for (let i = 0; i < 4; i++) {
    const prop = root.getObjectByName(`prop${i}`)
    if (prop) prop.rotation.z = t * (22 + i)
  }
  part(root, 'beacon').visible = (t * 1.3 + id * 0.37) % 1 < 0.45
}

// ---- Hazards ----------------------------------------------------------------

const rolling =
  (name: string): Role['play'] =>
  (o, p) => {
    part(o, name).rotation.x = -p.turn
  }

const roles: Record<string, Role> = {
  gull: {
    make: gull,
    radius: 6,
    reach: 140,
    always: true,
    play(o, p, f) {
      const dive = p.active ? ease(3, 8, p.y - p.ground) : 1
      // He glides at the bottom of his dive and works hard the rest of the time.
      const beat = Math.sin(f.t * (p.cue ? 22 : 12)) * (0.16 + 0.5 * dive)
      for (const [s, arm, tip] of [
        [-1, 'armL', 'tipL'],
        [1, 'armR', 'tipR'],
      ] as const) {
        part(o, arm).rotation.z = s * (beat + 0.12)
        part(o, tip).rotation.z = s * (beat * 0.7 - 0.2)
      }
      const body = part(o, 'body')
      body.rotation.x = p.active ? (p.u < 0.5 ? -0.5 : 0.4) * dive : 0
      body.position.y = 0.6 + Math.sin(f.t * 2) * 0.2
    },
  },
  suitcase: {
    make: runaway,
    radius: 3,
    reach: 110,
    play: (o, p) => {
      const box = part(o, 'case')
      box.rotation.x = -p.turn
      box.rotation.z = Math.sin(p.turn * 0.5) * 0.24
    },
  },
  stamp: {
    make: stamp,
    radius: 11,
    reach: 130,
    always: true,
    play(o, p, f, m) {
      const high = 5
      const up = p.y - p.ground
      // It goes down with the race and comes up in its own time.
      if (p.active) m.a = up
      else {
        m.a += (high - m.a) * (1 - Math.exp(-6 * f.dt))
        o.position.y = p.ground + m.a
      }
      if (p.cue) o.position.y += Math.sin(p.warn * 40) * 0.16 + p.warn * 0.7
    },
  },
  /** The lid drops first, then everything that was behind it. */
  locker: {
    make: locker,
    radius: 5,
    always: true,
    reach: 90,
    play(o, p, f) {
      const high = p.ground + 6.4
      const box = part(o, 'case')
      const shut = p.cue ? p.warn : p.active ? 1 : 0
      o.position.y = high
      part(o, 'lid').rotation.x = -1.9 * ease(0, 0.4, shut)
      box.visible = p.cue || p.active
      box.position.y = p.active ? p.y - high : 0.5
      box.rotation.set(
        p.active ? (high - p.y) * 0.5 : Math.sin(f.t * 40) * 0.06 * shut,
        0.5,
        p.active ? (high - p.y) * 0.12 : 0,
      )
    },
  },
  surfers: {
    make: surfers,
    radius: 7,
    reach: 170,
    play(o, _p, f) {
      for (let i = 0; i < 4; i++) {
        const s = part(o, `s${i}`)
        s.position.y = Math.abs(Math.sin(f.t * 8 + i * 0.8)) * 0.3
        s.rotation.x = Math.sin(f.t * 8 + i * 0.8) * 0.05
      }
    },
  },
  /** It comes in over the sea behind the karts and passes low overhead. */
  lowjet: {
    make: jet(FLEET[6]),
    radius: 40,
    always: true,
    play(o, p, f) {
      const fly_ = p.cue || p.active
      o.visible = fly_
      if (!fly_) return
      const u = p.cue ? -(1 - p.warn) * 1.6 : p.u * 2.2
      const ahead = -30 + u * 74
      const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)]
      o.position.set(
        p.x + sin * ahead - cos * 3,
        p.ground + 17 + Math.max(0, ahead) * 0.12 + Math.max(0, -ahead) * 0.06,
        p.z - cos * ahead - sin * 3,
      )
      o.rotation.order = 'YXZ'
      o.scale.setScalar(1.15)
      part(o, 'body').rotation.set(0.1, 0, Math.sin(f.t * 1.7) * 0.06)
      fly(o, f.t, 2, 1)
    },
  },
  train: {
    make: train,
    radius: 8,
    reach: 200,
    play(o, _p, f) {
      part(o, 'lamp').rotation.y = f.t * 7
      part(o, 'tug').position.y = Math.abs(Math.sin(f.t * 9)) * 0.06
      for (let i = 0; i < 3; i++) {
        const cart = part(o, `cart${i}`)
        cart.rotation.y = Math.sin(f.t * 3.4 - i * 0.9) * 0.09
        cart.rotation.z = Math.sin(f.t * 8 + i * 2) * 0.03
        cart.position.x = Math.sin(f.t * 3.4 - i * 0.9) * 0.24
      }
    },
  },
  truck: {
    make: coffeeTruck,
    radius: 5,
    reach: 180,
    play(o, _p, f) {
      part(o, 'body').position.y = Math.abs(Math.sin(f.t * 8)) * 0.07
      const cup = part(o, 'cup')
      cup.rotation.z = Math.sin(f.t * 5) * 0.12
      cup.rotation.x = Math.cos(f.t * 4) * 0.08
    },
  },
  tire: { make: planeTyre, radius: 3, reach: 150, play: rolling('wheel') },
  can: { make: sodaCan, radius: 2.4, reach: 150, play: rolling('can') },
  ball: { make: beachBall, radius: 3, reach: 200, play: rolling('ball') },
  trolley: {
    make: trolley,
    radius: 3,
    reach: 120,
    play(o, p, f) {
      part(o, 'cart').rotation.z = p.vLat * -0.035
      const crew = part(o, 'crew')
      crew.rotation.z = p.vLat * 0.05
      crew.position.y = Math.abs(Math.sin(f.t * 9)) * 0.08
      crew.position.x = p.vLat * -0.04
    },
  },
  lion: {
    make: swimmer,
    radius: 4,
    reach: 160,
    play(o, p, f) {
      const w = f.t * 6 + p.id
      const front = part(o, 'front')
      front.rotation.x = Math.sin(w) * 0.16
      // One lazy barrel roll in the middle of the road.
      front.rotation.z = ease(0.35, 0.65, p.u) * TURN
      part(o, 'rear').rotation.x = Math.sin(w - 1) * 0.34
      part(o, 'feet').rotation.x = Math.sin(w - 1.8) * 0.5
      part(o, 'finL').rotation.z = 0.5 + Math.sin(w * 0.7) * 0.4
      part(o, 'finR').rotation.z = -0.5 - Math.sin(w * 0.7) * 0.4
    },
  },
  whale: {
    make: whale,
    radius: 12,
    reach: 220,
    play(o, p, f) {
      const w = f.t * 2.4
      const front = part(o, 'front')
      front.position.y = 2.7 + Math.sin(w) * 0.3
      front.rotation.x = Math.sin(w + 0.6) * 0.07
      part(o, 'rear').rotation.x = Math.sin(w - 0.7) * 0.22
      part(o, 'fluke').rotation.x = Math.sin(w - 1.6) * 0.42
      part(o, 'finL').rotation.z = 0.2 + Math.sin(w) * 0.24
      part(o, 'finR').rotation.z = -0.2 - Math.sin(w) * 0.24
      void p
    },
  },
  pillow: {
    make: traveller,
    radius: 5,
    reach: 140,
    play(o, _p, f, m) {
      const w = m.far * 1.7
      const body = part(o, 'body')
      body.position.y = Math.abs(Math.sin(w)) * 0.34
      body.rotation.z = Math.sin(w) * 0.09
      body.rotation.x = -0.08
      part(o, 'finL').rotation.z = Math.sin(w) * 0.5
      part(o, 'finR').rotation.z = Math.sin(w) * 0.5
      part(o, 'case').rotation.z = Math.sin(f.t * 9) * 0.04
    },
  },
}

// ---- What moves by itself ---------------------------------------------------

const CASES = 13

/** Cases go round the carousel, against the bend on the far side. */
function carousel(stage: Stage, phone: boolean) {
  const a = actor((far) => cases(far, CASES), phone, 40)
  const [s0, s1] = [166, 220]
  const mid = between(stage, 193)
  a.at.set(mid.x, mid.y + 2, mid.z)
  const long = s1 - s0
  return {
    a,
    play(f: Frame) {
      a.live = true
      for (let i = 0; i < CASES; i++) {
        const o = part(a.rig.root, `c${i}`)
        const d = (f.t * 3.2 + (i * long * 2) / CASES) % (long * 2)
        const out = d < long
        const s = out ? s0 + d : s1 - (d - long)
        // It swings round each end in the last two metres.
        const end = Math.min(1, (s - s0) / 3, (s1 - s) / 3)
        const lat = carouselHalf(s) * 0.72 * (out ? -1 : 1) * Math.max(0.2, end)
        const p = between(stage, s)
        o.position.set(p.x - p.nx * lat, p.y + 1.3, p.z - p.nz * lat)
        o.rotation.set(0, -p.yaw + (out ? 0 : Math.PI) + hash(i) * 0.6, 0)
      }
    },
  }
}

const SLATS = 11

/** Marks on the rubber floor. They run a little faster than karts do. */
function belt(stage: Stage, phone: boolean) {
  const a = actor(() => slats(SLATS), phone, 40)
  const [s0, s1] = [161, 225]
  const mid = between(stage, 193)
  a.at.set(mid.x, mid.y, mid.z)
  return {
    a,
    play(f: Frame) {
      a.live = true
      for (let i = 0; i < SLATS; i++) {
        const o = part(a.rig.root, `s${i}`)
        const d = (f.t * 9 + (i * (s1 - s0)) / SLATS) % (s1 - s0)
        const p = at(stage.track, s0 + d, -9.4)
        const q = at(stage.track, s0 + d + 2, -9.4)
        o.position.set(p.x, p.y, p.z)
        o.rotation.order = 'YXZ'
        o.rotation.y = -p.yaw
        o.rotation.x = Math.atan2(q.y - p.y, 2)
        o.rotation.z = -(between(stage, s0 + d).bank ?? 0)
        o.scale.setScalar(Math.min(1, d / 3, (s1 - s0 - d) / 3) + 0.001)
      }
    },
  }
}

/** A jet that crosses the bridge, for ever looking for its gate. */
function taxi(stage: Stage, phone: boolean) {
  const a = actor(jet(FLEET[4]), phone, 24)
  a.rig.shine.value = 0.55
  const { root } = a.rig
  const reach = TAXI.reach + 12
  return {
    a,
    play(f: Frame) {
      const t = f.t % 44
      const back = t >= 22
      const u = clamp((t % 22) / 17, 0, 1)
      if (u >= 1) return
      a.live = true
      const x = (back ? 1 : -1) * (reach - 2 * reach * u)
      const p = across(stage, SEGUNDO.bridge, x)
      root.position.set(p.x, TAXI.y + 0.1, p.z)
      root.rotation.y = -(p.yaw + (back ? -1 : 1) * (Math.PI / 2))
      root.scale.setScalar(0.92)
      part(root, 'body').rotation.set(0, 0, Math.sin(f.t * 3) * 0.01)
      fly(root, f.t, 6, 1)
      a.at.copy(root.position)
      a.at.y += 6
    },
  }
}

function banner(phone: boolean) {
  const a = actor(bannerPlane, phone, 36)
  const { root } = a.rig
  return {
    a,
    play(f: Frame) {
      a.live = true
      const w = f.t * 0.13
      const r = 78
      root.position.set(
        -232 + Math.cos(w) * r * 1.2,
        40 + Math.sin(w * 2) * 4,
        26 + Math.sin(w) * r,
      )
      root.rotation.order = 'YXZ'
      root.rotation.y = -Math.atan2(-Math.sin(w) * 1.2, -Math.cos(w))
      part(root, 'body').rotation.z = -0.24
      part(root, 'prop').rotation.z = f.t * 30
      const tail = part(root, 'banner')
      tail.rotation.y = 0.1 + Math.sin(f.t * 1.6) * 0.05
      tail.rotation.z = Math.sin(f.t * 2.2) * 0.07
      a.at.copy(root.position)
    },
  }
}

const SWARM = 34

/** Blue butterflies over the old streets. Karts fly right through them. */
function butterflies(stage: Stage, phone: boolean) {
  const count = phone ? 16 : SWARM
  const make = () => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < count; i++) butterfly(root, i).name = `b${i}`
    return root
  }
  const a = actor(make, true, 62)
  void phone
  const mid = between(stage, 716)
  a.at.set(mid.x, 14, mid.z)
  const homes = Array.from({ length: count }, (_, i) => {
    const s = 676 + hash(i * 3.1) * 96
    const p = across(stage, s, (hash(i * 5.7) - 0.5) * 34)
    const top = 27 - (s - 676) * 0.13
    return { x: p.x, y: 9 + hash(i * 7.3) * (top - 6), z: p.z }
  })
  return {
    a,
    play(f: Frame) {
      a.live = true
      homes.forEach((h, i) => {
        const g = part(a.rig.root, `b${i}`)
        const t = f.t * (0.5 + hash(i) * 0.4) + i * 2.4
        const x = h.x + Math.sin(t) * 4 + Math.sin(t * 2.7) * 1.4
        const z = h.z + Math.cos(t * 0.8) * 4 + Math.sin(t * 2.1) * 1.4
        g.position.set(x, h.y + Math.sin(t * 3.1) * 0.9, z)
        g.rotation.order = 'YXZ'
        g.rotation.y = Math.atan2(-Math.cos(t), Math.sin(t * 0.8))
        g.rotation.x = 0.35
        g.scale.setScalar(1.3 + hash(i * 1.9) * 0.9)
        const flap = 0.5 + Math.sin(f.t * 15 + i * 1.3) * 0.75
        g.getObjectByName('l')!.rotation.z = -flap
        g.getObjectByName('r')!.rotation.z = flap
      })
    },
  }
}

/** Bright fish round the sunken seaplane, all going to the same school. */
function fishes(stage: Stage, phone: boolean) {
  const count = phone ? 14 : 30
  const tones = ['#ff8b3d', '#ffd24a', '#ff6f91', '#7ad0ff', '#fffaf0']
  const a = actor(
    () => {
      const root = joint(null, 0, 0, 0)
      for (let i = 0; i < count; i++) {
        const c = tones[Math.floor(i / 6) % 5]
        joint(root, 0, 0, 0, (b) => {
          b.lump(c, 0, 0, 0, 0.16, 0.34, 0.6, i)
          b.box(c, 0, 0, 0.72, 0.06, 0.5, 0.34)
          b.box('#14181f', 0, 0.08, -0.36, 0.34, 0.1, 0.1)
        }).name = `f${i}`
      }
      return root
    },
    true,
    46,
  )
  const mid = across(stage, 900, 0)
  a.at.set(mid.x, -4, mid.z)
  return {
    a,
    play(f: Frame) {
      a.live = true
      for (let i = 0; i < count; i++) {
        const o = part(a.rig.root, `f${i}`)
        const school = Math.floor(i / 6)
        const w = f.t * (0.3 + school * 0.05) + school * 1.3 - (i % 6) * 0.09
        const s = 896 + Math.sin(w) * 34
        const lat = Math.cos(w * 1.3 + school) * 13 + ((i % 3) - 1) * 0.9
        const p = across(stage, s, lat)
        const y = -3.6 + Math.sin(w * 2 + school) * 1.6 + ((i % 2) - 0.5) * 0.9
        const [dx, dy, dz] = [
          p.x - o.position.x,
          y - o.position.y,
          p.z - o.position.z,
        ]
        const v = Math.hypot(dx, dz)
        if (v > 1e-4) {
          o.rotation.order = 'YXZ'
          o.rotation.y = -Math.atan2(dx, -dz) + Math.sin(f.t * 12 + i) * 0.24
          o.rotation.x = Math.atan2(dy, v)
        }
        o.position.set(p.x, y, p.z)
        o.scale.setScalar(1 + (school % 3) * 0.3)
      }
    },
  }
}

/** The rocket, its flame and the clock beside it. */
function launch(phone: boolean) {
  const a = actor(rocket, phone, 40)
  const { root } = a.rig
  const clock = actor(
    () => {
      const g = joint(null, 0, 0, 0)
      ;['5', '4', '3', '2', '1', 'GO'].forEach((n, i) => {
        joint(g, 0, 0, 0, (b) => {
          b.glow = 1
          digits(b, n)
          b.glow = 0
        }).name = `n${i}`
      })
      return g
    },
    true,
    12,
  )
  clock.at.set(PAD.x - 13, PAD.y + 16, PAD.z - 2)
  clock.rig.root.position.copy(clock.at)
  // It faces the karts that come along the beach.
  clock.rig.root.rotation.y = -Math.PI / 2 + 0.5
  return {
    all: [a, clock],
    play(f: Frame) {
      const t = flight(f.tick)
      if (t !== null && t > 13) return
      a.live = true
      const p = climb(t ?? -9)
      const shake = t !== null && t > -1.6 && t < 1.4 ? 0.09 : 0
      root.position.set(
        p.x + Math.sin(f.t * 61) * shake,
        p.y - 40 * (1 - rising(f.tick)),
        p.z + Math.sin(f.t * 53) * shake,
      )
      root.rotation.x = -p.lean
      // Sparks first, then all of it at once.
      const hot = t === null ? 0 : ease(-1.4, 0.3, t)
      for (let i = 0; i < 3; i++) {
        const o = part(root, `flame${i}`)
        o.visible = hot > 0.02
        const lick = 1 + 0.16 * Math.sin(f.t * (31 + i * 9) + i * 2)
        o.scale.set(
          0.5 + 0.5 * hot,
          Math.max(0.02, hot * lick),
          0.5 + 0.5 * hot,
        )
      }
      a.at.set(p.x, p.y + 17, p.z)
      if (t === null || t > 2.4) return
      clock.live = true
      const show = t >= 0 ? 5 : clamp(Math.floor(t + 5), 0, 4)
      for (let i = 0; i < 6; i++) {
        const o = part(clock.rig.root, `n${i}`)
        o.visible = i === show
        o.scale.setScalar(1 + 0.4 * Math.max(0, 1 - ((t + 5) % 1) * 4))
      }
    },
  }
}

const DIGITS: Record<string, string> = {
  '1': '010110010010111',
  '2': '111001111100111',
  '3': '111001111001111',
  '4': '101101111001001',
  '5': '111100111001111',
}

function digits(b: Parameters<typeof blockText>[0], n: string) {
  if (n === 'GO') {
    blockText(b, n, '#5dff9a', 1.5, 0)
    return
  }
  const bits = DIGITS[n]
  for (let i = 0; i < 15; i++)
    if (bits[i] === '1')
      b.box(
        C.orange,
        ((i % 3) - 1) * 2,
        (2 - Math.floor(i / 3)) * 2,
        0,
        2,
        2,
        0.5,
      )
}

/** Built in steps, as phones wait for an answer meanwhile. */
export function* cast(stage: Stage, phone: boolean): Steps<Cast> {
  const jets = yield* departures(stage, phone)
  /** Small things far off are a call for nothing: nobody can see them. */
  const within = (reach: number, o: Show) => {
    o.a.reach = reach
    return o
  }
  const solo: Show[] = [
    within(80, carousel(stage, phone)),
    within(80, belt(stage, phone)),
    taxi(stage, phone),
  ]
  yield 'belts'
  solo.push(
    banner(phone),
    within(140, butterflies(stage, phone)),
    within(80, fishes(stage, phone)),
  )
  yield 'butterflies'
  solo.push(...(yield* life(stage, phone)))
  const finale = launch(phone)
  yield 'rocket'
  const idle: Actor[] = [...jets.actors, ...solo.map((o) => o.a), ...finale.all]
  const base = castRoles(stage.track, phone, roles, {
    actors: idle,
    play(f) {
      for (const o of solo) o.play(f)
      finale.play(f)
    },
  })
  return {
    ...base,
    pose(p, n, f) {
      if (jets.ids.has(p.id)) jets.pose(p, f)
      else base.pose(p, n, f)
    },
  }
}
