// Heat, smoke, spray and sparks.
import { at } from '../../../../gp/track'
import type { GpKart } from '../../../../gp/types'
import { DECAL } from '../../decals'
import { clamp, ease } from '../../mesh'
import {
  BUBBLE,
  FIRE,
  puff,
  SMOKE,
  SPARKS,
  SPRAY,
  STAR,
  STEAM,
  VAPOR,
  WIND,
} from '../../motes'
import type { Frame, FxKit, Theme, ThemeFx } from '../../theme'
import { SHELL } from '../../shells'
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { climb, dolphin, flight, heavyAt, PAD, PODS, watch } from './story'

const HAZE = puff('#ffe2c4', 1.1, 0.5, 0.3)
const EXHAUST = { ...puff('#fff1df', 3.4, 2.6, 0.75), grow: 2.4 }
/** A thin white line from a wing tip. */
const TIP = { ...VAPOR, size: 0.34, life: 1.1, alpha: 0.32, grow: 0.7 }
const EMBER = { ...SPARKS[2], size: 0.16, life: 1.2, fall: -2.4 }

/** Engines of a jet from the middle: across and along its length. */
const POD: readonly (readonly [number, number])[] = [
  [-6.6, 3],
  [6.6, 3],
]

export const fx: NonNullable<Theme['fx']> = (kit: FxKit): ThemeFx => {
  const { track, caps, motes, decals, shells, chance } = kit
  const busy = caps.phone ? 0.4 : 1
  const near = (karts: readonly GpKart[], x: number, z: number, far: number) =>
    karts.some((k) => Math.hypot(k.x - x, k.z - z) < far)
  const place = (s: number, lat: number) => at(track, s, lat)
  let burst = 0
  const leaps: number[] = []

  function rocket(karts: readonly GpKart[], f: Frame) {
    watch(karts, f.tick, f.lap)
    const t = flight(f.tick)
    if (t === null) {
      // It breathes while it waits.
      if (near(karts, PAD.x, PAD.z, 190) && chance(4 * busy, f.dt))
        motes.add(
          STEAM,
          PAD.x + (Math.random() - 0.5) * 8,
          PAD.y + 1,
          PAD.z - 4,
          -1.6,
          0.6,
          -1,
          3,
        )
      return
    }
    if (t > 26) return
    const p = climb(t)
    if (t > -1.6 && t < 13) {
      const hot = ease(-1.6, 0.2, t)
      const lean = p.lean
      const y = p.y + 1.4
      shells.add(
        SHELL.column,
        p.x,
        y - 15 * hot,
        p.z + lean * 6,
        f.t,
        2.2,
        15 * hot,
        2.2,
        '#ff8a1e',
        1,
      )
      shells.add(
        SHELL.column,
        p.x,
        y - 9 * hot,
        p.z + lean * 3,
        -f.t,
        1.4,
        9 * hot,
        1.4,
        '#ffe79a',
        1,
      )
      shells.add(
        SHELL.bubble,
        p.x,
        y - 1,
        p.z,
        0,
        3.4,
        3.4,
        3.4,
        '#ffb04a',
        0.9,
      )
      if (chance(26 * busy, f.dt))
        motes.add(
          FIRE,
          p.x + (Math.random() - 0.5) * 2,
          y - 3,
          p.z,
          (Math.random() - 0.5) * 6,
          -12,
          (Math.random() - 0.5) * 6,
          3.4,
        )
      if (chance(20 * busy, f.dt))
        motes.add(
          EXHAUST,
          p.x + (Math.random() - 0.5) * 3,
          y - 8,
          p.z + lean * 5,
          (Math.random() - 0.5) * 4,
          -3,
          (Math.random() - 0.5) * 4,
        )
      // Smoke rolls off the platform over the water.
      if (t < 3 && chance(34 * busy, f.dt)) {
        const a = Math.random() * 7
        motes.add(
          EXHAUST,
          PAD.x,
          PAD.y + 1,
          PAD.z,
          Math.cos(a) * 17,
          1.4,
          Math.sin(a) * 17,
        )
      }
    }
    // Then fireworks over the town, until the race is over.
    if (t > 5.5 && f.t > burst) {
      burst = f.t + 0.42 + Math.random() * 0.4
      const side = Math.random() < 0.5 ? -1 : 1
      const x = side * (24 + Math.random() * 40)
      const z = -100 + Math.random() * 130
      const y = 44 + Math.random() * 20
      const hue = Math.floor(Math.random() * 5)
      motes.burst(
        { ...STAR[hue], size: 1.7, life: 1.5, fall: 7 },
        caps.phone ? 7 : 16,
        x,
        y,
        z,
        15,
        9,
      )
      motes.burst(
        { ...STAR[(hue + 2) % 5], size: 1.1, life: 1.2, fall: 7 },
        caps.phone ? 4 : 9,
        x,
        y,
        z,
        7,
        5,
      )
    }
  }

  return {
    hazard(p, { dt }) {
      if (p.kind === 'drop') {
        if (!p.cue && !(p.active && p.y > p.ground + 0.4)) return true
        const q = place(p.s, p.lateral)
        decals.add(
          DECAL.target,
          q.x,
          p.ground + 0.07,
          q.z,
          q.yaw,
          1.9,
          1.9,
          0,
          0,
          0.95,
          p.cue ? p.warn * 0.8 : 1,
        )
        return true
      }
      if (p.kind === 'wind') {
        if (!p.cue && !p.active) return true
        const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)]
        const force = p.active ? Math.max(0.3, p.power) : 0.3
        if (chance(60 * busy * force, dt)) {
          const u = (Math.random() - 0.5) * 2 * p.halfLength
          const v = (Math.random() - 0.5) * 22
          motes.add(
            WIND,
            p.x + sin * u + cos * v,
            p.y + 0.5 + Math.random() * 2.4,
            p.z - cos * u + sin * v,
            sin * 34,
            0,
            -cos * 34,
            1.6,
          )
        }
        if (p.active && chance(18 * busy, dt)) {
          const v = (Math.random() - 0.5) * 22
          motes.add(
            HAZE,
            p.x - sin * p.halfLength + cos * v,
            p.y + 0.6,
            p.z + cos * p.halfLength + sin * v,
            sin * 20,
            0.6,
            -cos * 20,
          )
        }
        return true
      }
      if (p.kind === 'zone') return true
      if (p.look === 'surfers' || p.look === 'locker') return true
      if (p.look?.startsWith('jet')) {
        if (!p.active) return true
        const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)]
        // Heat behind the engines, and a white line from each wing tip.
        for (const [x, z] of POD)
          shells.add(
            SHELL.jet,
            p.x + cos * x - sin * z,
            p.y + 4.1,
            p.z + sin * x + cos * z,
            p.yaw,
            0.8,
            0.8,
            5.4,
            '#ffb070',
            0.5,
          )
        if (p.s > 640 && chance(20 * busy, dt))
          for (const x of [-17, 17])
            motes.add(
              TIP,
              p.x + cos * x - sin * 4,
              p.y + 6.6,
              p.z + sin * x + cos * 4,
              0,
              0,
              0,
              1.2,
            )
        // Tyres smoke as they let go of the ground.
        if (p.s > 600 && p.s < 640 && chance(10 * busy, dt))
          motes.add(SMOKE, p.x - sin * 4, p.y + 0.4, p.z + cos * 4, 0, 1, 0, 2)
        return true
      }
      if (p.look === 'whale') {
        const [sin, cos] = [Math.sin(p.yaw), Math.cos(p.yaw)]
        if (p.cue && chance(24, dt))
          motes.add(
            BUBBLE,
            p.x + (Math.random() - 0.5) * 5,
            p.y - 1,
            p.z + (Math.random() - 0.5) * 5,
            0,
            4,
            0,
            2,
          )
        if (!p.active) return true
        // It breathes out where everybody can see it.
        if (p.u % 0.34 < 0.12) {
          const [x, z] = [p.x + sin * 3.4, p.z - cos * 3.4]
          shells.add(SHELL.column, x, 0, z, 0, 0.9, 7, 0.9, '#e6fbff', 1)
          if (chance(40 * busy, dt)) motes.burst(SPRAY, 2, x, 5, z, 2.6, 4)
        }
        if (chance(16 * busy, dt))
          motes.add(
            BUBBLE,
            p.x - sin * 8,
            p.y + 2 + Math.random(),
            p.z + cos * 8,
            0,
            1,
            0,
            1.4,
          )
        return true
      }
      if (p.look === 'lion' && p.active) {
        if (chance(14 * busy, dt))
          motes.add(BUBBLE, p.x, p.y + 1.4, p.z, 0, 1.4, 0)
        return true
      }
      if (p.look === 'truck' && p.active && chance(9, dt))
        motes.add(STEAM, p.x, p.y + 4.6, p.z, 0, 1.6, 0, 1.3)
      if (p.look === 'can' && p.active && chance(30 * busy, dt)) {
        // Shaken, not stirred.
        motes.add(
          SPRAY,
          p.x,
          p.y + 1,
          p.z,
          (Math.random() - 0.5) * 6,
          3,
          (Math.random() - 0.5) * 6,
        )
      }
      return true
    },
    ambient(karts, f) {
      rocket(karts, f)
      // The shadow of the heavy jet runs over the runway, and dust flies up.
      const big = heavyAt(f.t)
      if (big && big.x < 78 && big.x > -300) {
        const s = 460 - big.x
        const p = place(s, 0)
        decals.add(
          DECAL.shadow,
          p.x,
          p.y + 0.08,
          p.z,
          p.yaw,
          26,
          3.4,
          0,
          0,
          0.5,
        )
        decals.add(
          DECAL.shadow,
          p.x,
          p.y + 0.08,
          p.z,
          p.yaw,
          3.4,
          26,
          0,
          0,
          0.5,
        )
        if (s > SEGUNDO.runway && s < SEGUNDO.lip && chance(50 * busy, f.dt)) {
          const q = place(s - 6, (Math.random() - 0.5) * 24)
          motes.add(HAZE, q.x, q.y + 0.4, q.z, 9, 0.8, 0, 2)
        }
      }
      // The wind over the edge of the runway takes hold of every wing.
      for (const k of karts) {
        const s = k.wrapS
        if (s < 596 || s > 700 || !chance(26 * busy, f.dt)) continue
        const q = place(s + 14, (Math.random() - 0.5) * 24)
        motes.add(WIND, q.x, k.y + Math.random() * 6 - 1, q.z, 46, 2, 0, 1.5)
      }
      // Dolphins throw up water as they come out and as they go back in.
      for (let i = 0; i < PODS * 3; i++) {
        const d = dolphin(i, f.t)
        const first = leaps[i] === undefined
        if (d.leap === leaps[i]) continue
        leaps[i] = d.leap
        const p = place(d.s, d.lat)
        if (first || !near(karts, p.x, p.z, 80)) continue
        motes.burst(SPRAY, caps.phone ? 5 : 11, p.x, 0.2, p.z, 3, 5)
      }
      // Sparks over the beach fires.
      for (const [s, lat] of [
        [1083.5, -5],
        [1103.5, 0],
        [1093, -19],
      ]) {
        const p = place(s, lat)
        if (!near(karts, p.x, p.z, 90)) continue
        if (chance(13 * busy, f.dt))
          motes.add(
            EMBER,
            p.x + (Math.random() - 0.5) * 2.4,
            p.y + 2.4,
            p.z + (Math.random() - 0.5) * 2.4,
            (Math.random() - 0.5) * 1.6,
            4,
            (Math.random() - 0.5) * 1.6,
          )
        if (chance(3 * busy, f.dt))
          motes.add(SMOKE, p.x, p.y + 5, p.z, 1, 2.4, 0.4, 2.4)
      }
      for (const k of karts) {
        // The scanner turns green light on whoever drives through it.
        const d = Math.abs(k.wrapS - 236)
        if (d < 5 && k.mode === 'ground')
          for (const y of [0.5, 1.4])
            shells.add(
              SHELL.ring,
              k.x,
              k.y + y + Math.sin(f.t * 24) * 0.7,
              k.z,
              0,
              2.1,
              0.24,
              2.1,
              '#5dff9a',
              clamp(1.2 - d / 5, 0, 1),
            )
        // Sand flies where they land from the ramp.
        if (k.groundedTicks === 1 && k.wrapS > 1052 && k.wrapS < 1100)
          motes.burst(
            puff('#ecd9ab', 0.8, 0.7, 0.8),
            8,
            k.x,
            k.y + 0.1,
            k.z,
            4,
            2.4,
            k.vx * 0.4,
            k.vz * 0.4,
          )
      }
      // Searchlights on the last lap, over the terminal and the hangars.
      if (f.lap >= 3)
        for (let i = 0; i < 4; i++) {
          const x = [-8, 40, -58, 14][i]
          const z = [-108, -150, -160, 60][i]
          const w = f.t * 0.4 + i * 1.7
          for (let j = 0; j < 3; j++) {
            // Three short pieces make one leaning beam.
            const y = 24 + j * 22
            shells.add(
              SHELL.beam,
              x + Math.sin(w) * j * 7,
              y,
              z + Math.cos(w * 0.7) * j * 7,
              0,
              1.4 + j * 1.2,
              22,
              1.4 + j * 1.2,
              i % 2 ? '#bcd6ff' : '#ffe2b0',
              0.3 - j * 0.09,
            )
          }
        }
    },
  }
}
