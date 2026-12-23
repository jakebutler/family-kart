import { SEA0, SEA1, LIP } from '../../../../gp/courses/longbeach'
import type { GpHazardPose, GpKart } from '../../../../gp/types'
import {
  BUBBLE,
  GLINT,
  MIST,
  PARTY,
  puff,
  SPARKS,
  SPRAY,
  STAR,
  STEAM,
} from '../../motes'
import type { FxKit, Frame, ThemeFx } from '../../theme'
import { off } from './kit'
import { watchOf } from './watch'
import { W0 } from './wave'

const SMOKE = {
  ...puff('#5c6270', 1.5, 4.2, 0.5),
  grow: 1.4,
  fall: -1.4,
  drag: 0.4,
}
// Small enough that it never cuts into the road.
const HAZE = { ...MIST, size: 0.8, grow: 0.7, life: 1.4, alpha: 0.24 }
// Steam across the deck: one sees the danger, and still one's own kart.
const JET = { ...STEAM, size: 0.5, life: 0.9, alpha: 0.34 }
const FOAM = { ...SPRAY, size: 0.2, life: 0.9, alpha: 0.75 }
const BIG = { ...BUBBLE, size: 0.24, life: 1.6 }

/** The sea shines at night where somebody touches it. */
const SHINE = {
  ...puff('#2fd8ff', 0.3, 0.9, 0.3),
  grow: 0.7,
  fall: -0.15,
  drag: 1.6,
}
const SPARKLE = { ...GLINT, color: '#a8fbff', size: 0.3, life: 0.9, fall: 0 }

const FLASH = { ...GLINT, color: '#ffffff', size: 3.4, life: 0.22, fall: 0 }

/** Metres east of the three funnels, and how high they end. */
const FUNNELS = [61, 83, 105]
const TOP = 39

export function fx({ track, caps, motes, chance }: FxKit): ThemeFx {
  const less = caps.phone ? 0.4 : 1
  const r = (w = 1) => (Math.random() - 0.5) * 2 * w
  const at = (s: number) =>
    track.samples[Math.round(s / 2) % track.samples.length]
  const watch = watchOf(track)
  let rocket = 0
  /** Fireworks over whatever a driver has in front of him. */
  const party = (karts: readonly GpKart[], t: number) => {
    if (t < rocket) return
    rocket = t + 0.34 + Math.random() * 0.5
    const sees = karts.filter((k) => k.wrapS < SEA0 || k.wrapS > LIP - 30)
    const k = sees[Math.floor(Math.random() * sees.length)]
    if (!k) return
    const a = k.yaw + r(0.62)
    const d = 70 + Math.random() * 35
    const x = k.x + Math.sin(a) * d
    const y = Math.max(k.y, 4) + 24 + Math.random() * 16
    const z = k.z - Math.cos(a) * d
    const hue = Math.floor(Math.random() * STAR.length)
    // A ball of stars that hangs for a moment, then sinks.
    const ring = (
      i: number,
      n: number,
      size: number,
      v: number,
      life: number,
    ) => {
      const spec = {
        ...STAR[(hue + i) % STAR.length],
        size,
        life,
        fall: 5,
        drag: 0.9,
      }
      for (let k = 0; k < n * less; k++) {
        const up = r()
        const w = Math.sqrt(1 - up * up)
        const b = Math.random() * 6.283
        const q = v * (0.86 + Math.random() * 0.2)
        motes.add(
          spec,
          x,
          y,
          z,
          Math.cos(b) * w * q,
          up * q,
          Math.sin(b) * w * q,
        )
      }
    }
    ring(0, 26, 4.4, 27, 1.9)
    ring(2, 14, 3, 13, 1.6)
    motes.add({ ...puff(PARTY[hue], 5, 0.5, 0.5), grow: 14 }, x, y, z, 0, 0, 0)
  }
  const near = (karts: readonly GpKart[], a: number, b: number) =>
    karts.some((k) => k.wrapS > a && k.wrapS < b)
  return {
    hazard(p: GpHazardPose, f: Frame) {
      if (p.look === 'steam') {
        // The third funnel lets off steam across the deck.
        const q = at(731)
        if (p.cue && chance(20 * less, f.dt))
          motes.add(STEAM, ...off(q, 0.6, 12), r(0.6), 3, r(0.6))
        if (p.active && chance(60 * less, f.dt)) {
          const way = Math.sign(p.vLat || 1)
          const from = at(724 + Math.random() * 14)
          motes.add(
            JET,
            ...off(from, 0.6 - way * 2, 0.8 + Math.random() * 1.6),
            -from.nx * way * 11,
            0.8,
            -from.nz * way * 11,
          )
        }
        return true
      }
      if (p.look === 'seal' && chance(5 * less, f.dt))
        motes.add(
          BUBBLE,
          p.x + r(0.8),
          p.y + 0.2,
          p.z + r(0.8),
          r(0.5),
          1,
          r(0.5),
        )
      if (p.look === 'arm' && p.active && chance(24 * less, f.dt))
        motes.add(BIG, p.x + r(), p.y + r(), p.z + r(), r(), 1, r())
      if (p.look === 'jelly' && chance(4 * less, f.dt))
        motes.add(GLINT, p.x + r(1.6), p.y + r(1.4), p.z + r(1.6), 0, 0.4, 0)
      if (p.look === 'pelican' && p.active && chance(34 * less, f.dt))
        motes.add(FOAM, p.x + r(0.6), p.y + 0.3, p.z + r(0.6), r(2), 3.4, r(2))
      if (p.look === 'lowrider' && p.cue && chance(16 * less, f.dt))
        motes.add(
          SPARKS[2],
          p.x + r(1.4),
          p.y + 0.2,
          p.z + r(0.8),
          r(2),
          2,
          r(2),
        )
      if (p.look === 'pinball' && p.active && chance(26 * less, f.dt))
        motes.add(
          STAR[Math.floor(Math.random() * STAR.length)],
          p.x + r(),
          p.y + 0.6,
          p.z + r(),
          r(2),
          2,
          r(2),
        )
      if (p.look === 'bowling' && p.active && chance(12 * less, f.dt))
        motes.add(SPARKS[1], p.x + r(), p.y + 0.2, p.z + r(), r(3), 1, r(3))
      return false
    },
    ambient(karts, f) {
      const { dt } = f
      const last = f.lap >= 3
      // What the coaster train and the surfers wait for.
      watch.climb = 0
      for (const k of karts) {
        if (k.wrapS > 90 && k.wrapS < 264)
          watch.climb = Math.max(watch.climb, k.wrapS)
        if (k.wrapS > W0 + 12 && k.wrapS < LIP && f.t - watch.seen > 0.05) {
          watch.surf = k.wrapS
          watch.seen = f.t
        }
      }
      if (last) party(karts, f.t)
      if (near(karts, 560, 790) || near(karts, 960, 1120)) {
        // Three funnels: a wisp on the first two laps, a head of steam later.
        for (const [i, x] of FUNNELS.entries())
          if (chance((last ? 7 : 1.6) * less, dt))
            motes.add(
              last ? SMOKE : STEAM,
              x + r(0.8),
              TOP,
              -93.4 + r(0.8),
              last ? -5 : -1.2,
              2.6 + i * 0.2,
              r(0.6),
            )
      }
      // Her horn salutes whoever leaps off the bow.
      if (near(karts, 733, 762))
        for (const x of FUNNELS)
          if (chance(26 * less, dt))
            motes.add(STEAM, x + 3.4, TOP - 5.6, -93.4, 1.5, 6 + r(), r(0.8))
      if (last && near(karts, 640, 800) && chance(40 * less, dt)) {
        const side = Math.random() < 0.5 ? -1 : 1
        const u = Math.random()
        motes.add(
          FOAM,
          142 - u * 16,
          0.6,
          -96.6 + side * (1.6 + u * 8),
          2,
          5 - u * 2,
          side * 5,
        )
      }
      if (last)
        for (const k of karts) {
          const wet = k.wrapS > SEA0 && k.wrapS < LIP && k.mode !== 'air'
          if (!wet || !chance(34 * less, dt)) continue
          motes.add(
            SHINE,
            k.x - Math.sin(k.yaw) * 1.7 + r(0.9),
            k.y + 0.2,
            k.z + Math.cos(k.yaw) * 1.7 + r(0.9),
            r(),
            0.3,
            r(),
          )
          if (Math.random() < 0.5)
            motes.add(
              SPARKLE,
              k.x + r(1.8),
              k.y + r(0.8) + 0.6,
              k.z + r(1.8),
              r(1.5),
              r(1),
              r(1.5),
            )
        }
      // Where karts dive in.
      if (near(karts, SEA0 - 40, SEA0 + 20) && chance(18 * less, dt))
        motes.add(
          MIST,
          ...off(at(768 + Math.random() * 8), r(12), 0.4),
          0,
          2,
          0,
        )
      if (near(karts, SEA0, SEA1 - 10)) {
        // Air from the wreck, the policeman's whistle and the propeller.
        if (chance(9 * less, dt))
          motes.add(BIG, ...off(at(836), r(1.4), 4.8), r(0.3), 1.4, r(0.3))
        if (chance(11 * less, dt))
          motes.add(BUBBLE, ...off(at(812), 14.2, 2.6), r(0.6), 1.2, r(0.6))
        if (chance(22 * less, dt)) {
          const a = Math.random() * 6.3
          const q = at(806)
          motes.add(
            BIG,
            ...off(q, -8 + Math.cos(a) * 4.6, -5 - q.y + Math.sin(a) * 4.6),
            Math.sin(q.yaw) * 7,
            0.6,
            -Math.cos(q.yaw) * 7,
          )
        }
      }
      if (near(karts, 860, LIP + 30)) {
        // The wave breaks for ever: spray from its lip, and at its mouth.
        const s = 912 + Math.random() * (LIP - 912)
        const p = at(s)
        if (chance(46 * less, dt))
          motes.add(
            FOAM,
            ...off(p, 5 + r(2.4), 9.6 + r(0.6)),
            r(2) - p.nx * 2,
            -2.5,
            r(2) - p.nz * 2,
          )
        if (chance(10 * less, dt))
          motes.add(HAZE, ...off(p, 11.6 + r(1.4), 4.6), r(), 1.6, r())
        if (chance(24 * less, dt))
          motes.add(
            FOAM,
            ...off(at(LIP), r(9), 0.6),
            r(2),
            5 + Math.random() * 3,
            r(2),
          )
      }
      if (near(karts, LIP - 10, 1070)) {
        // Thar she blows.
        const beat = f.t % 4
        const q = at(1012)
        if (beat < 1.8 && chance(80 * less, dt))
          motes.add(
            FOAM,
            ...off(q, -6 + r(0.4), 5.4 - q.y),
            r(1.6),
            13 + r(2),
            r(1.6),
          )
      }
      // The camera on the hill goes off for everybody.
      for (const k of karts)
        if (k.wrapS > 219 && k.wrapS < 224 && chance(20, dt))
          motes.add(FLASH, ...off(at(238), 11.6, 5.2), 0, 0, 0)
      // Sparks below a train on the drop, and dust in the bowl.
      if (near(karts, 266, 312))
        for (const k of karts)
          if (k.wrapS > 266 && k.wrapS < 312 && chance(20 * less, dt))
            motes.add(SPARKS[1], k.x + r(), k.y + 0.2, k.z + r(), r(2), 3, r(2))
    },
  }
}
