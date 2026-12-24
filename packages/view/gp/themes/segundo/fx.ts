// Fire, steam, clouds and sparks.
import type * as T from 'three'
import { CABLES, SEGUNDO as S } from '../../../../gp/courses/segundo'
import { onLine } from '../../cables'
import { flightPlace } from '../../../../gp/rides/cannon'
import type { GpCannon } from '../../../../gp/rides/types'
import type { GpAtPose } from '../../../../gp/track'
import type { GpKart } from '../../../../gp/types'
import { floaters, plasma, plume, times } from '../../effects'
import { ease, hash } from '../../mesh'
import { EMBER, FIRE, puff, SMOKE, SPRAY, STEAM } from '../../motes'
import { buildBank, MOTE, type MoteSpec } from '../../particles'
import { SHELL } from '../../shells'
import type { Frame, FxKit, Theme } from '../../theme'
import { fires } from './beach'
import { wear } from './gear'
import { juices } from './larder'
import { flame } from './launch'
import { crowdedLip, pillars } from './liftoff'
import { jets } from './rescue'
import { DECK } from './sky'
import { alarmed, falling } from './story'

const TAU = Math.PI * 2
/** Height from which the banks of cloud are out of sight. */
const CLEAR = 300
const some = (size: number) => (Math.random() - 0.5) * 2 * size
const place = (): GpAtPose => ({
  x: 0,
  y: 0,
  z: 0,
  tx: 0,
  ty: 0,
  tz: -1,
  yaw: 0,
  pitch: 0,
  bank: 0,
  leftW: 8,
  rightW: 8,
  i: 0,
  level: 0,
})

/**
 * Heaps of cloud on both sides of a flight, from one share of its way to
 * another. None hangs in the way: rockets, rings and the lens stay clear.
 */
function heaps(kit: FxKit, ride: GpCannon, u0: number, u1: number, n: number) {
  const p = place()
  return Array.from({ length: n }, (_, i) => {
    const u = u0 + (u1 - u0) * hash(i * 3.17)
    const size = 7 + hash(i * 5.3) * 12
    const side = (i % 2 ? 1 : -1) * (18 + size * 1.5 + hash(i * 1.9) * 44)
    flightPlace(kit.track, ride, u, side, p)
    return { x: p.x, y: p.y + 4 - hash(i * 7.31) * 30, z: p.z, size }
    // In the deck itself they would show as flat discs.
  }).filter((o) => Math.abs(o.y - DECK) > 24 + o.size)
}

/** Three flames inside each other: colour, half width and height. */
const BLAZE = [
  ['#ff4a12', 0.78, 2.5],
  ['#ff8420', 0.56, 2.1],
  ['#ffc040', 0.34, 1.5],
] as const

const VENT: MoteSpec = {
  ...puff('#f4f6f8', 0.9, 2.2, 0.55),
  grow: 2.6,
  drag: 1.1,
  fall: -0.7,
}
const ROLL: MoteSpec = {
  ...puff('#efe6da', 2.2, 3.4, 0.62),
  grow: 3,
  drag: 1.3,
  fall: -0.3,
}
const HAZE: MoteSpec = { ...STEAM, size: 0.6, life: 1.6 }
const WET: MoteSpec = {
  kind: MOTE.bubble,
  color: '#e8f8ff',
  size: 0.12,
  life: 1,
  fall: 0,
  drag: 1.4,
}

/** Juice where there is hardly any down: it stays in round drops. */
const DROP: MoteSpec = {
  kind: MOTE.bubble,
  color: '#ffffff',
  size: 0.17,
  life: 1.5,
  fall: 0.4,
  drag: 0.9,
}

/** Water from a hose: it holds together, then falls apart. */
const HOSE: MoteSpec = {
  ...puff('#e9f7ff', 0.34, 2.3, 0.7),
  grow: 1.5,
  drag: 0.12,
  fall: 13,
}

export const fx: NonNullable<Theme['fx']> = (kit) => {
  const { track, motes, caps } = kit
  const rides = track.rides ?? []
  const flights = rides.filter((r): r is GpCannon => r.kind === 'cannon')
  const [launch, landing] = flights.map((r) => rides.indexOf(r))
  const rich = caps.particles > 500 ? 1 : 0.4
  const many = Math.round(84 * rich)
  const banks = [
    buildBank(heaps(kit, flights[0], 0.16, 0.36, many), '#ffffff', 0.92),
    buildBank(heaps(kit, flights[1], 0.34, 0.56, many), '#ffffff', 0.92),
  ]
  // Seen from above they lie in full sun, however dark the sky there is.
  for (const [b, much] of [
    [banks[0], 1.15],
    [banks[1], 1.6],
  ] as const) {
    const hue = b.geometry.getAttribute('hue') as T.BufferAttribute
    for (let i = 0; i < hue.count; i++)
      hue.setXYZ(i, 0.94 * much, 0.98 * much, 1.06 * much)
  }
  // Whoever is in orbit sees the clouds that the sky paints on the globe.
  for (const b of banks)
    b.onBeforeRender = (_gl, _scene, cam) =>
      b.geometry.setDrawRange(0, cam.position.y < CLEAR ? Infinity : 0)
  /** Where the cables of the last lap are torn. */
  const torn = CABLES.lines.flatMap((line) =>
    [CABLES.s0, ...(line.gaps ?? []).flat()].map((s) => onLine(track, line, s)),
  )
  let hung = false
  /** Air shimmers over fire, but never so much that a face melts. */
  const warm: FxKit = {
    ...kit,
    heat: (x, y, z, r, power) => kit.heat(x, y, z, r * 0.8, power * 0.22),
  }
  /** Up there is none. */
  const airless: FxKit = { ...kit, heat() {} }
  const vents = [-1, 1].flatMap((side) =>
    [0, 1, 2].map((i) => {
      const p = place()
      flightPlace(track, { ...flights[0], up: 0 }, 0, side * 12.4, p)
      return {
        x: p.x - p.tx * i * 5,
        y: p.y - 1 - i * 1.6,
        z: p.z - p.tz * i * 5,
        // Across the road, to its middle.
        vx: p.tz * side * 3,
        vz: -p.tx * side * 3,
      }
    }),
  )
  const at = { x: 0, y: 0, z: 0 }
  const way = { x: 0, y: 0, z: 0 }

  /** Which way a kart flies, and a place `back` metres behind its middle. */
  const tail = (k: GpKart, back: number, side = 0, up = 0.5) => {
    const v = Math.hypot(k.vx, k.vy, k.vz) || 1
    way.x = k.vx / v
    way.y = k.vy / v
    way.z = k.vz / v
    at.x = k.x - way.x * back + Math.cos(k.yaw) * side
    at.y = k.y - way.y * back + up
    at.z = k.z - way.z * back + Math.sin(k.yaw) * side
    return v
  }

  /** The way up: two boosters each, and wet air in the clouds. */
  const rise = (k: GpKart, u: number, dt: number) => {
    const vacuum = u > 0.36
    for (const side of [-0.62, 0.62]) {
      const v = tail(k, 1.3, side)
      const size = vacuum ? 0.8 : 0.95
      plume(vacuum ? airless : warm, at, way, u > 0.9 ? 0.4 : 1, dt, {
        size,
        vacuum,
        v,
      })
    }
    kit.flare(at.x, at.y, at.z, vacuum ? '#8ab4ff' : '#ff9a3a', 13, 0.8)
    if (u < 0.2 || u > 0.44) return
    for (let i = times(14 * rich, dt); i > 0; i--)
      motes.add(
        HAZE,
        k.x + k.vx * 0.14 + some(7),
        k.y + k.vy * 0.14 - 3 - Math.random() * 5,
        k.z + k.vz * 0.14 + some(7),
        0,
        0,
        0,
        0.7 + Math.random(),
      )
  }

  /** The way down: the air burns until the parachute opens. */
  const fall = (k: GpKart, u: number, dt: number) => {
    const hot = ease(0.04, 0.16, u) * (1 - ease(0.62, 0.76, u))
    if (hot <= 0) return
    const v = tail(k, -1.5, 0, 0.7)
    plasma(warm, at, way, hot, dt, { v, size: 1.1 })
    kit.flare(at.x, at.y, at.z, '#ff7a4a', 16, hot)
  }

  return {
    ambient(karts: readonly GpKart[], f: Frame) {
      if (!hung && motes.mesh.parent) {
        for (const b of banks) motes.mesh.parent.add(b)
        hung = true
      }
      const { dt } = f
      wear(karts, launch, landing, f.t)
      // Sparks and smoke from fires that somebody drives past.
      // A new race starts its clock again.
      if (f.t < falling.since) falling.since = -Infinity
      const inCloud = (k: GpKart) =>
        k.ride === landing && (k.rideU ?? 0) > 0.4 && (k.rideU ?? 0) < 0.46
      if (f.t > falling.since + 4 && karts.some(inCloud)) falling.since = f.t
      const late = karts.some(
        (k) => k.wrapS > S.lip - 62 && k.wrapS < S.lip + 26,
      )
      crowdedLip.near = late ? 1 : 0
      for (const o of late ? [...fires, ...pillars] : fires) {
        const near = karts.some((k) => Math.hypot(k.x - o.x, k.z - o.z) < 95)
        if (!near) continue
        // Against a blue sky red light looks pink, so tall ones do without it.
        const tall = o.size > 2.5
        for (const [i, [color, wide, high]] of BLAZE.entries()) {
          if (tall && !i) continue
          const w = f.t * (2.1 + i * 0.7) + o.x
          kit.shells.add(
            SHELL.jet,
            o.x + Math.sin(w) * 0.12 * o.size,
            o.y + 0.1,
            o.z + Math.cos(w * 1.3) * 0.12 * o.size,
            i * 1.9,
            wide * o.size,
            wide * o.size * 1.15,
            high * o.size * (1 + 0.12 * Math.sin(w * 2.7)),
            color,
            0.95,
            -Math.PI / 2,
          )
        }
        kit.flare(o.x, o.y + o.size, o.z, '#ff8a34', 12 * o.size, 0.7)
        for (let i = times(9 * o.size * rich, dt); i > 0; i--)
          motes.add(
            EMBER,
            o.x + some(o.size),
            o.y + 1 + o.size,
            o.z + some(o.size),
            some(1),
            3 + Math.random() * 3,
            some(1),
            1,
          )
        for (let i = times((tall ? 22 : 7) * o.size * rich, dt); i > 0; i--)
          motes.add(
            FIRE,
            o.x + some(o.size * 0.5),
            o.y + 0.6,
            o.z + some(o.size * 0.5),
            some(0.4),
            2.6 + o.size * (tall ? 2.6 : 1),
            some(0.4),
            o.size,
          )
        for (let i = times(2.5 * rich, dt); i > 0; i--)
          motes.add(
            SMOKE,
            o.x,
            o.y + 2 + o.size * 1.6,
            o.z,
            0.8 + some(0.4),
            1.6,
            some(0.4),
            1 + o.size,
          )
      }
      // The torn ends of the cables spit sparks.
      if (alarmed(f.lap))
        for (const e of torn) {
          if (!karts.some((k) => Math.hypot(k.x - e.x, k.z - e.z) < 90))
            continue
          if (Math.sin(f.t * 7 + e.x) < 0.2) continue
          kit.flare(e.x, e.y, e.z, '#9adfff', 9, 0.9)
          for (let i = times(40 * rich, dt); i > 0; i--)
            motes.add(EMBER, e.x, e.y, e.z, some(9), some(9), some(9), 0.8)
        }
      // Steam from the clamps while somebody comes.
      if (karts.some((k) => k.wrapS > S.nose + 40 && k.wrapS < S.lip + 40))
        for (const v of vents)
          for (let i = times(9 * rich, dt); i > 0; i--)
            motes.add(
              VENT,
              v.x + some(0.4),
              v.y,
              v.z + some(0.4),
              v.vx + some(1),
              1 + Math.random() * 2,
              v.vz + some(1),
              1 + Math.random(),
            )
      // The fire brigade's arch of water, for whoever takes off.
      if (karts.some((k) => k.wrapS > S.cabin[0] && k.wrapS < S.nose + 62))
        for (const j of jets) {
          const sway = Math.sin(f.t * 1.3 + j.x) * 0.5
          for (let i = times(34 * rich, dt); i > 0; i--)
            motes.add(
              HOSE,
              j.x + some(0.12),
              j.y,
              j.z + some(0.12),
              j.dx * (15.4 + sway) + some(0.35),
              14.6 + sway + some(0.35),
              j.dz * (15.4 + sway) + some(0.35),
              0.8 + Math.random() * 0.5,
            )
          // What is left of it drifts down on the road.
          for (let i = times(16 * rich, dt); i > 0; i--) {
            const u = 8 + Math.random() * 18
            motes.add(
              SPRAY,
              j.x + j.dx * u,
              j.y + 6 + some(2),
              j.z + j.dz * u,
              j.dx * 4 + some(2),
              some(1),
              j.dz * 4 + some(2),
              0.8,
            )
          }
        }
      if (flame.on > 0) {
        const vacuum = flame.stage === 2
        const size = vacuum ? 3.4 : 5.6
        plume(vacuum ? airless : kit, flame.at, flame.way, flame.on, dt, {
          size,
          vacuum,
          v: 40,
        })
        const { x, y, z } = flame.at
        kit.flare(x, y, z, vacuum ? '#9ac0ff' : '#ffa04a', 40, 1)
        // On the ground it rolls out to all sides.
        for (let i = times(60 * flame.lift * rich, dt); i > 0; i--) {
          const a = Math.random() * TAU
          const [c, s] = [Math.cos(a), Math.sin(a)]
          const big = 0.8 + Math.random() * 0.9
          motes.add(ROLL, x + c * 3, 14.4, z + s * 3, c * 15, 1.5, s * 15, big)
        }
      }
      // Juice that somebody drives through is all over the place.
      for (const j of juices) {
        if (f.t - j.hit < 1.4) continue
        const by = karts.find(
          (k) =>
            Math.hypot(k.x - j.x, k.z - j.z) < 2.6 && Math.abs(k.y - j.y) < 4,
        )
        if (!by) continue
        j.hit = f.t
        const spec: MoteSpec = { ...DROP, color: j.color }
        for (let i = Math.round(46 * rich); i > 0; i--)
          motes.add(
            spec,
            j.x + some(0.8),
            j.y + some(0.7),
            j.z + some(0.8),
            by.vx * 0.5 + some(6),
            1 + some(5),
            by.vz * 0.5 + some(6),
            0.6 + Math.random() * 1.6,
          )
      }
      for (const k of karts) {
        const u = k.rideU ?? 0
        const s = k.wrapS
        // Red light sweeps over everybody while the alarm is on.
        if (alarmed(f.lap) && s > S.up + 10 && s < S.fall[0]) {
          const turn = Math.sin(f.t * 5 + s * 0.05)
          if (turn > 0)
            kit.flare(
              k.x + Math.cos(f.t * 5) * 6,
              k.y + 5,
              k.z + Math.sin(f.t * 5) * 6,
              '#ff2a1a',
              22,
              turn * 1.1,
            )
        }
        if (k.ride === launch) rise(k, u, dt)
        else if (k.ride === landing) fall(k, u, dt)
        else if (s > S.solar && s < S.lab) {
          at.x = k.x + k.vx * 0.5
          at.y = k.y + 2.4
          at.z = k.z + k.vz * 0.5
          const colors = ['#bfeaff', '#9fe08a', '#ffd23a', '#ffffff']
          floaters(kit, at, 6, dt, { colors, rate: 8 * rich })
        } else if (
          s > S.launch[1] &&
          s < S.fall[0] &&
          k.airTicks > 12 &&
          kit.chance(14, dt)
        ) {
          // Small jets that keep it upright.
          const side = Math.random() < 0.5 ? -1 : 1
          tail(k, 0.4, side)
          const [c, n] = [
            Math.cos(k.yaw) * side * 5,
            Math.sin(k.yaw) * side * 5,
          ]
          motes.add(HAZE, at.x, at.y, at.z, c, 0, n, 0.4)
        }
      }
    },
    hazard(p, f) {
      if (p.look === 'sneeze' && p.active) {
        const [s, c] = [Math.sin(p.yaw), Math.cos(p.yaw)]
        for (let i = times(60 * p.power * rich, f.dt); i > 0; i--)
          motes.add(
            WET,
            p.x + some(4) - s * p.halfLength,
            p.y + 1 + Math.random() * 3,
            p.z + some(4) + c * p.halfLength,
            s * 22,
            some(1),
            -c * 22,
            0.7 + Math.random(),
          )
        return true
      }
      if (p.look === 'meteor' && p.active && p.y - p.ground > 0.4) {
        at.x = p.x
        at.y = p.y + 1.6
        at.z = p.z
        plume(kit, at, { x: 0, y: -1, z: 0 }, 1, f.dt, { size: 1.6 })
      }
      return false
    },
  }
}
