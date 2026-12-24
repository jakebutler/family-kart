// Dust, juice, steam, frost and blossom.
import type { GpKart } from '../../../../gp/types'
import { inBall } from '../../../../gp/rides/ball'
import { sampleAt } from '../../course'
import { fountain } from '../../effects'
import { puff, STEAM } from '../../motes'
import { MOTE, type MoteSpec } from '../../particles'
import { SHELL } from '../../shells'
import type { FxKit, ThemeFx } from '../../theme'
import { pots } from './grove'
import { FORK, JUICER, PACKER, RUN } from './place'
import { whistles } from './packer'
import { inTune, NOTES, noteAt } from './play'
import { PRESS } from './squeezer'
import { pressOf, sinceDinner, watch } from './squash'
import { VENTS } from './throat'

const PETAL: MoteSpec = {
  kind: MOTE.petal,
  color: '#fff4f0',
  size: 0.06,
  life: 5,
  fall: 0.55,
  drag: 0.9,
}
/** Dry leaves that sail down between the rows. */
const FALLING = ['#8fae3a', '#d9a23a', '#6f9a35', '#c97b2e'].map(
  (color): MoteSpec => ({
    kind: MOTE.leaf,
    color,
    size: 0.1,
    life: 5,
    fall: 0.6,
    drag: 0.9,
  }),
)
const LEAVES = ['#5fae3e', '#86c94f', '#3f8a35'].map((color): MoteSpec => ({
  kind: MOTE.chip,
  color,
  size: 0.2,
  life: 1.8,
  fall: 4,
  drag: 1.8,
}))
const STICKERS = ['#ffffff', '#e5382f', '#2f86c9'].map((color): MoteSpec => ({
  kind: MOTE.chip,
  color,
  size: 0.16,
  life: 1.4,
  fall: 6,
  drag: 1.4,
}))
const DUST_LIGHT = {
  ...puff('#ffdf9e', 1.7, 3.2, 0.13),
  grow: 1.4,
  fall: -0.1,
  drag: 0.8,
}
const BREATH = { ...puff('#eaf4ff', 0.13, 0.7, 0.3), grow: 0.7, fall: -0.4 }
/** What flies up out of a heater. */
const SPARK: MoteSpec = {
  kind: MOTE.ember,
  color: '#ffb04a',
  size: 0.075,
  life: 1.1,
  fall: -0.8,
  drag: 0.6,
}
const BUBBLE: MoteSpec = {
  kind: MOTE.bubble,
  color: '#d9fff8',
  size: 0.1,
  life: 1.5,
  fall: -0.6,
  drag: 0.3,
  alpha: 0.9,
}
const SMUDGE = {
  ...puff('#8a7f96', 0.7, 3, 0.2),
  grow: 1.8,
  fall: -1.1,
  drag: 0.7,
}
const DROPS: MoteSpec = {
  kind: MOTE.drop,
  color: '#e8fbff',
  size: 0.13,
  life: 1,
  fall: 9,
  drag: 0.4,
  alpha: 0.9,
}
const GUST: MoteSpec = {
  kind: MOTE.spark,
  color: '#e6f4ff',
  size: 0.1,
  life: 0.7,
  fall: 0,
  drag: 0,
  alpha: 0.7,
}
/** What jumps off a bar of the xylophone. */
const TONE: MoteSpec = {
  kind: MOTE.star,
  color: '#ffffff',
  size: 0.34,
  life: 0.9,
  fall: 7,
  drag: 0.8,
}
const EARTH = {
  ...puff('#d9a765', 1.1, 1.1, 0.34),
  grow: 1.6,
  fall: 0.4,
  drag: 1.6,
}
const JUICE: MoteSpec = {
  kind: MOTE.drop,
  color: '#ffa62e',
  size: 0.2,
  life: 1.2,
  fall: 14,
  drag: 0.3,
  alpha: 0.95,
}
const PULP: MoteSpec = {
  kind: MOTE.chip,
  color: '#ffb23a',
  size: 0.24,
  life: 1.4,
  fall: 11,
  drag: 0.5,
}
const THUD: MoteSpec = { ...puff('#f0dcb4', 0.7, 0.8, 0.5), grow: 2.2 }

/** Zones that are drawn elsewhere: by the road, a machine or a patch. */
const DRAWN = new Set(['express', 'slow', 'puddle', 'ice', 'mud'])

export function fx(kit: FxKit): ThemeFx {
  const { track, caps, motes, shells, chance } = kit
  const rate = caps.phone ? 0.4 : 1
  const some = (k = 1) => (Math.random() - 0.5) * 2 * k
  const press = sampleAt(track, PRESS.s)
  const exit = sampleAt(track, JUICER + 6)
  const pipes = whistles(kit)
  const vents = VENTS.map(([q, lat, up]) => {
    const p = sampleAt(track, PACKER + q)
    const e = Math.sign(lat)
    return {
      x: p.x - p.nx * lat,
      y: p.y + up,
      z: p.z - p.nz * lat,
      dx: p.nx * e,
      dz: p.nz * e,
    }
  })
  const heaters = pots().map(({ s, lat }) => {
    const p = sampleAt(track, s)
    return { x: p.x - p.nx * lat, y: p.y - p.ny * lat, z: p.z - p.nz * lat }
  })
  const latOf = (k: GpKart) => {
    const p = sampleAt(track, k.wrapS)
    return -((k.x - p.x) * p.nx + (k.z - p.z) * p.nz)
  }
  const was: boolean[] = []
  const note: number[] = []

  /** WHUMP: steam, leaves and stickers as the halves shut round a kart. */
  const packed = (k: GpKart) => {
    motes.burst(THUD, 14 * rate, k.x, k.y + 0.6, k.z, 9, 2)
    for (const m of LEAVES) motes.burst(m, 5 * rate, k.x, k.y + 3.4, k.z, 6, 6)
    for (const m of STICKERS) motes.burst(m, 4 * rate, k.x, k.y + 3, k.z, 8, 6)
    shells.add(SHELL.ring, k.x, k.y + 0.4, k.z, 0, 4, 4, 4, '#ffd98a', 0.8)
    // Steam shoots out of the whistles on both sides.
    for (const { x, y, z } of pipes)
      for (let i = 0; i < 8 * rate; i++)
        motes.add(STEAM, x, y, z, some(1.2), 5 + Math.random() * 4, some(1.2))
  }

  return {
    hazard(p, f) {
      if (p.look === 'spray') {
        for (let i = 0; i < 3; i++)
          if (p.active && chance(46 * rate, f.dt)) {
            const a = f.t * 2.2 + (i * Math.PI * 2) / 3
            const v = 2.4 + Math.random() * 4
            motes.add(
              DROPS,
              p.x + Math.cos(a) * 0.5,
              p.y + 1.6,
              p.z + Math.sin(a) * 0.5,
              Math.cos(a) * v,
              4.8,
              Math.sin(a) * v,
            )
          }
        return true
      }
      if (p.look === 'fan') {
        // Wind that can be seen: streaks and leaves across the field.
        const q = sampleAt(track, p.s + some(p.halfLength))
        const way = Math.sign(p.vLat) || 1
        const many = p.active ? 110 : p.cue ? 20 : 0
        if (many && chance(many * rate, f.dt)) {
          const lat = way * -(4 + Math.random() * 22)
          const leaf = Math.random() < 0.25
          motes.add(
            leaf ? LEAVES[0] : GUST,
            q.x - q.nx * lat,
            q.y + 0.4 + Math.random() * 3,
            q.z - q.nz * lat,
            -q.nx * way * 19,
            leaf ? 2 : 0,
            -q.nz * way * 19,
            1.4,
          )
        }
        return true
      }
      if (p.look === 'bell') {
        // Rings of sound, and fruit that jumps for joy.
        const u = sinceDinner(f.t)
        if (u < 3 && chance(3, f.dt))
          shells.add(
            SHELL.ring,
            p.x,
            p.y + 2.2,
            p.z,
            p.yaw,
            7,
            7,
            7,
            '#ffd24a',
            0.8,
          )
        if (u < 2.5 && chance(50 * rate, f.dt))
          motes.add(
            { ...TONE, color: Math.random() < 0.5 ? '#ffd24a' : '#ff8a1e' },
            p.x + some(1),
            p.y + 2.4,
            p.z + some(1),
            some(7),
            7 + Math.random() * 5,
            some(7),
          )
        return true
      }
      if (p.look === 'olive' && p.active && p.y - p.ground < 0.5) {
        if (chance(40 * rate, f.dt))
          motes.add(
            EARTH,
            p.x + some(1),
            p.ground + 0.3,
            p.z + some(1),
            some(3),
            1.6,
            some(3),
          )
        return false
      }
      if (p.look === 'stamp' && p.active && p.y - p.ground < 0.3) {
        // A cloud of ink where it lands.
        if (chance(60 * rate, f.dt))
          motes.add(
            THUD,
            p.x + some(2),
            p.ground + 0.2,
            p.z + some(2),
            some(5),
            1,
            some(5),
          )
        return false
      }
      return DRAWN.has(p.look ?? '')
    },
    ambient(karts, f) {
      karts.forEach((k, i) => {
        const now = inBall(track, k)
        if (now && !was[i] && Math.abs(k.wrapS - RUN.s0) < 16) packed(k)
        was[i] = now
        // Every bar of the xylophone answers in its own colour.
        const n = inTune(k.wrapS) ? noteAt(k.wrapS) : -1
        if (n >= 0 && n !== note[i]) {
          const color = NOTES[n % NOTES.length]
          shells.add(
            SHELL.ring,
            k.x,
            k.y + 0.2,
            k.z,
            0,
            3.4,
            3.4,
            3.4,
            color,
            0.8,
          )
          for (let j = 0; j < 3 * rate; j++)
            motes.add(
              { ...TONE, color },
              k.x + some(2),
              k.y + 0.4,
              k.z + some(2),
              some(2),
              5 + Math.random() * 3,
              some(2),
            )
        }
        note[i] = n
      })
      // ---- Inside the Packer steam hisses out of the walls in turn
      if (karts.some((k) => k.wrapS > PACKER - 26 && k.wrapS < PACKER + 12))
        vents.forEach((v, i) => {
          if (Math.sin(f.t * 2.1 + i * 1.7) > 0.45 && chance(26 * rate, f.dt))
            motes.add(
              STEAM,
              v.x,
              v.y,
              v.z,
              v.dx * (2.4 + Math.random() * 1.6) + some(0.4),
              0.7 + Math.random() * 0.6,
              v.dz * (2.4 + Math.random() * 1.6) + some(0.4),
            )
        })
      // ---- The juicer
      const out = watch(track, karts, f.dt, f.t)
      const p = pressOf(track)
      for (const k of out) {
        motes.burst(JUICE, 34 * rate, k.x, k.y + 1.2, k.z, 9, 7)
        motes.burst(PULP, 12 * rate, k.x, k.y + 1.2, k.z, 7, 7)
        shells.add(SHELL.ring, k.x, k.y + 0.5, k.z, 0, 5, 5, 5, '#ffb23a', 0.9)
      }
      const near = karts.some((k) => Math.abs(k.wrapS - JUICER) < 170)
      if (near) {
        const pour = p.since < 1.1 ? 1 : 0.28
        fountain(
          kit,
          { x: press.x, y: press.y + PRESS.up + 5, z: press.z },
          { color: '#ff9a2a', tall: 5 + pour * 6, wide: 3.2, power: pour },
          f.dt,
        )
        if (p.since < 0.9)
          for (const e of [-1, 1])
            fountain(
              kit,
              {
                x: exit.x - exit.nx * e * 6.5,
                y: exit.y + 0.4,
                z: exit.z - exit.nz * e * 6.5,
              },
              { color: '#ffb23a', tall: 6.5, wide: 1.2, power: 1 },
              f.dt,
            )
      }
      for (const k of karts) {
        const x = k.x + k.vx * 0.9 + some(13)
        const z = k.z + k.vz * 0.9 + some(13)
        const inside = k.wrapS > 160 && k.wrapS < RUN.s0
        const field = k.wrapS > 830 && k.wrapS < 1110
        const wet = k.wrapS > FORK.s0 && k.wrapS < FORK.s1 - 3
        if (wet && Math.abs(latOf(k)) < 4 && chance(26 * rate, f.dt))
          motes.add(
            { ...BUBBLE, size: 0.05 + Math.random() * 0.11 },
            k.x + k.vx * 0.5 + some(2.6),
            k.y + 0.3 + Math.random(),
            k.z + k.vz * 0.5 + some(2.6),
            some(0.4),
            1.6 + Math.random(),
            some(0.4),
          )
        if (inside) {
          // Dust in the light of the windows.
          if (chance(5 * rate, f.dt))
            motes.add(
              DUST_LIGHT,
              x,
              k.y + 1 + Math.random() * 3,
              z,
              0.4,
              0,
              0.3,
            )
          continue
        }
        if (field && chance(9 * rate, f.dt))
          motes.add(
            FALLING[Math.floor(Math.random() * 4)],
            x,
            k.y + 2.6 + Math.random() * 3.4,
            z,
            0.7 + some(0.8),
            -0.2,
            some(0.9),
          )
        if (f.lap === 1 && chance((field ? 16 : 9) * rate, f.dt))
          motes.add(
            PETAL,
            x,
            k.y + 2 + Math.random() * 5,
            z,
            1.4 + some(0.5),
            -0.3,
            0.8 + some(0.5),
          )
        if (f.lap === 2 && chance(5 * rate, f.dt))
          motes.add(
            DUST_LIGHT,
            x,
            k.y + 0.6 + Math.random() * 3,
            z,
            1.2,
            0.1,
            0.5,
          )
        if (f.lap < 3) continue
        if (
          !inBall(track, k) &&
          Math.sin(f.t * 3.4 + k.seat) > 0.55 &&
          chance(16 * rate, f.dt)
        )
          motes.add(
            BREATH,
            k.x + Math.sin(k.yaw) * 0.5,
            k.y + 1.15,
            k.z - Math.cos(k.yaw) * 0.5,
            k.vx * 0.75,
            0.5,
            k.vz * 0.75,
          )
        if (field)
          for (const q of heaters)
            if (Math.hypot(q.x - k.x, q.z - k.z) < 34 && chance(5 * rate, f.dt))
              motes.add(
                SPARK,
                q.x + some(0.15),
                q.y + 2.2,
                q.z + some(0.15),
                some(0.5),
                1.6 + Math.random() * 1.6,
                some(0.5),
              )
        // Smoke of the heaters lies over the rows.
        if (field && chance(9 * rate, f.dt))
          motes.add(SMUDGE, x, k.y + 1.4, z, 0.6, 0.5, 0.3)
      }
    },
  }
}
