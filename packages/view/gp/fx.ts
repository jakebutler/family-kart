import * as T from 'three'
import { BALL_R, inBall } from '../../gp/rides/ball'
import { paceOf } from '../../gp/rides/mag'
import { ceilingAt } from '../../gp/track'
import type {
  GpEvent,
  GpHazardPose,
  GpKart,
  GpProjectile,
  GpTrack,
} from '../../gp/types'
import { GP_ITEMS, type GpItemId } from '../../gp/types'
import { type Decals, DECAL } from './decals'
import { poolAt, reach } from './land'
import { lean, type Leaning } from './lean'
import { Particles } from './particles'
import { pipes } from './pipes'
import type { GpCaps } from './quality'
import { SHELL, type Shells } from './shells'
import { ballHeart } from './toys'
import { TRAIL, Trails } from './trails'
import { Weather } from './weather'
import {
  BUBBLE,
  CHIPS,
  DUSTS,
  EMBER,
  FEATHER,
  FIRE,
  FLASH,
  FROTH,
  GLINT,
  JUICE,
  NIBBLE,
  PAPER,
  PARTY,
  puff,
  SMOKE,
  SPARKS,
  SPRAY,
  STAR,
  STEAM,
  STREAMER,
  VAPOR,
  WIND,
} from './motes'
import type { Frame, FxKit, Theme } from './theme'
import { grind } from './effects'
import { lit } from './light'

const HIT: { [K in GpItemId]?: string } = {
  seeker: '#ff5a3a',
  peel: '#ffe14a',
  jay: '#4d9aff',
  horn: '#fff27a',
}

type Wave = {
  x: number
  y: number
  z: number
  life: number
  span: number
  wide: number
  tall: number
  color: string
  kind: number
  tilt: Leaning | null
  /** The seat whose kart set it off, or -1. */
  by: number
}
/** Air that shimmers this frame: place, metres round it, and how much. */
export type Heat = { x: number; y: number; z: number; size: number; k: number }

type Flare = {
  x: number
  y: number
  z: number
  color: string
  reach: number
  k: number
}

/** What tyres leave on each kind of ground: kind, colour and strength. */
const TRACK: Record<string, [number, string, number]> = {
  road: [TRAIL.rubber, '#121214', 0.85],
  boost: [TRAIL.rubber, '#121214', 0.6],
  dirt: [TRAIL.rut, '#3d2a18', 0.6],
  grass: [TRAIL.rut, '#33381c', 0.5],
  ice: [TRAIL.rut, '#9fb4c8', 0.4],
}

const CLOD = { ...CHIPS, color: '#6d4a2a', size: 0.06, life: 0.9, fall: 13 }
const BLADE = { ...CHIPS, color: '#5f8a35', size: 0.05, life: 0.9, fall: 9 }
const FROST = { ...CHIPS, color: '#f4faff', size: 0.05, life: 0.8, fall: 11 }

/** Radius of a shield round a kart in a ball: just outside its skin. */
const AROUND_BALL = BALL_R + 0.12
const heart = new T.Vector3()

const chance = (rate: number, dt: number) => Math.random() < rate * dt

export function buildFx(
  track: GpTrack,
  caps: GpCaps,
  theme: Theme,
  decals: Decals,
  shells: Shells,
  /** How strongly flashes light up what is round them. Snow needs less. */
  glare = 1,
) {
  const motes = new Particles(caps.particles, caps.more ?? 1)
  const weather = new Weather(caps.drops ?? 0)
  const trails = new Trails(caps.trails ?? 0)
  const heats: Heat[] = []
  const heat = (x: number, y: number, z: number, size: number, k: number) => {
    if (k > 0) heats.push({ x, y, z, size, k: Math.min(1, k) })
  }
  const flares: Flare[] = []
  const flare: FxKit['flare'] = (x, y, z, color, reach, k) => {
    if (k > 0) flares.push({ x, y, z, color, reach, k })
  }
  /** Flashes that die down by themselves. */
  const flashes: (Flare & { life: number; span: number })[] = []
  const flash = (
    x: number,
    y: number,
    z: number,
    color: string,
    reach: number,
    k: number,
    span = 0.35,
  ) => flashes.push({ x, y, z, color, reach, k: k * glare, span, life: span })
  const waves: Wave[] = []
  let lastTick = -1
  /** How the road lies under what is being drawn, if it is not level. */
  let tilt: Leaning | null = null
  const fxKit: FxKit = {
    track,
    caps,
    motes,
    decals,
    shells,
    trails,
    heat,
    flare,
    chance,
  }
  const own = theme.fx?.(fxKit)

  /** Whose event is being shown. */
  let maker = -1
  const wave = (
    x: number,
    y: number,
    z: number,
    wide: number,
    tall: number,
    color: string,
    span = 0.5,
    kind: number = SHELL.ring,
  ) => {
    waves.push({
      x,
      y,
      z,
      life: span,
      span,
      wide,
      tall,
      color,
      kind,
      tilt,
      by: maker,
    })
    if (waves.length > 14) waves.shift()
  }

  /**
   * On a mag road the effects of a kart are made as if it drove on level ground,
   * and turned with it afterwards.
   */
  const upright = (k: GpKart): GpKart => {
    if (!k.flat) {
      tilt = null
      lean(null)
      return k
    }
    const { x, y, z, yaw, pitch, roll } = k
    tilt = { x, y, z, yaw, pitch, roll }
    lean(tilt)
    const v = paceOf(k)
    return {
      ...k,
      vx: Math.sin(yaw) * v,
      vy: 0,
      vz: -Math.cos(yaw) * v,
      pitch: 0,
      roll: 0,
    }
  }

  function onEvent(e: GpEvent, k: GpKart) {
    const { x, y, z, vx, vz } = k
    switch (e.kind) {
      case 'coin':
        motes.burst(GLINT, 4, x, y + 1, z, 1.6, 2.4, vx * 0.8, vz * 0.8)
        break
      case 'box':
        for (let i = 0; i < 5; i++)
          motes.burst(PAPER[i], 3, x, y + 1.1, z, 3.4, 4.5, vx * 0.5, vz * 0.5)
        wave(x, y + 1, z, 2.2, 0.7, '#fff1b0', 0.35)
        break
      case 'ring':
        motes.burst(GLINT, 7, x, y + 0.7, z, 3, 2, vx, vz)
        wave(x, y + 0.8, z, 3.4, 1.4, '#ffe14a', 0.45, SHELL.bubble)
        break
      case 'glideOn':
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2
          motes.add(
            { ...WIND, life: 0.6, size: 0.12 },
            x + Math.cos(a) * 1.6,
            y + 1 + Math.sin(a) * 1.4,
            z,
            vx * 0.5,
            1.5,
            vz * 0.5,
          )
        }
        break
      case 'waterIn':
      case 'waterOut':
      case 'breach':
        motes.burst(SPRAY, 30, x, 0.1, z, 3.6, 8.5, vx * 0.35, vz * 0.35)
        motes.burst(SPRAY, 16, x, 0.1, z, 1.6, 12, vx * 0.3, vz * 0.3)
        motes.burst(FROTH, 14, x, 0.2, z, 3, 5, vx * 0.35, vz * 0.35)
        motes.burst(VAPOR, 4, x, 0.4, z, 2.2, 2, vx * 0.3, vz * 0.3)
        wave(x, 0.05, z, 4.6, 0.9, '#f2ffff', 0.7)
        if (e.kind === 'waterIn')
          motes.burst(BUBBLE, 12, x, -0.8, z, 1.6, -2, vx * 0.5, vz * 0.5)
        break
      case 'explode':
        motes.add(FLASH, x, y + 0.8, z, 0, 0, 0, 2.4)
        flash(x, y + 1.2, z, '#ff9a4a', 15, 3.4, 0.5)
        motes.burst(FIRE, 14, x, y + 0.6, z, 4, 3)
        motes.burst(SMOKE, 9, x, y + 0.8, z, 3, 3)
        motes.burst(EMBER, 24, x, y + 0.6, z, 6, 6)
        motes.burst(SPARKS[2], 14, x, y + 0.6, z, 9, 6)
        wave(x, y + 0.5, z, 5, 2.4, '#ffb04a', 0.4, SHELL.bubble)
        break
      case 'horn':
        wave(x, y + 0.6, z, 8, 1.8, '#fff27a', 0.45)
        wave(x, y + 0.6, z, 6, 4, '#ffe14a', 0.4, SHELL.bubble)
        break
      case 'pop':
        motes.burst(BUBBLE, 12, x, y + 0.8, z, 4.4, 2)
        wave(x, y + 0.8, z, 2.6, 2.6, '#c8ffff', 0.25, SHELL.bubble)
        break
      case 'crash':
      case 'spin':
        motes.burst(STAR[1], 6, x, y + 1.3, z, 2.6, 3)
        motes.burst(SMOKE, 4, x, y + 0.4, z, 2.4, 1.4)
        break
      case 'struck': {
        // Each weapon marks its victim in its own colour.
        const item = GP_ITEMS[e.b]
        const color = HIT[item] ?? '#ffb04a'
        for (let i = 0; i < 5; i++)
          motes.burst(STAR[i], 4, x, y + 1.1, z, 5, 5, vx * 0.4, vz * 0.4)
        wave(x, y + 0.6, z, 4.6, 2.6, color, 0.42, SHELL.bubble)
        wave(x, y + 0.2, z, 6.5, 0.8, color, 0.5)
        motes.add(FLASH, x, y + 0.9, z, vx * 0.5, 0, vz * 0.5, 1.8)
        flash(x, y + 1.2, z, color, 12, 2.4)
        motes.burst(SMOKE, 6, x, y + 0.5, z, 3, 2, vx * 0.4, vz * 0.4)
        if (item !== 'horn' && item !== 'peel') {
          motes.burst(FIRE, 12, x, y + 0.7, z, 4, 4)
          motes.burst(EMBER, 26, x, y + 0.7, z, 6, 7, vx * 0.4, vz * 0.4)
        }
        break
      }
      case 'itemFire': {
        const item = GP_ITEMS[e.a]
        if (item === 'seeker' || item === 'jay') {
          motes.burst(SMOKE, 6, x, y + 0.6, z, 3, 1.6, vx * 0.7, vz * 0.7)
          wave(x, y + 0.7, z, 2.4, 1.2, HIT[item]!, 0.25)
        } else if (item === 'mushroom') {
          motes.burst(FIRE, 10, x, y + 0.4, z, 2.6, 2, vx * 0.4, vz * 0.4)
          motes.burst(EMBER, 16, x, y + 0.4, z, 3, 4, vx * 0.5, vz * 0.5)
          motes.add(FLASH, x, y + 0.6, z, vx, 0, vz)
          flash(x, y + 0.8, z, '#ff8a3a', 9, 2, 0.3)
          wave(x, y + 0.4, z, 3, 1.1, '#ff8a3a', 0.3)
        } else if (item === 'bubble') {
          motes.burst(BUBBLE, 10, x, y + 0.8, z, 3, 2, vx, vz)
          wave(x, y + 0.8, z, 2.6, 2.4, '#8fe9ff', 0.35, SHELL.bubble)
        } else if (item === 'salmon') {
          motes.burst(SPRAY, 14, x, y + 0.2, z, 3.6, 6, vx * 0.6, vz * 0.6)
          wave(x, y + 0.1, z, 3.4, 1, '#ff9a6a', 0.4)
        } else if (item === 'star')
          for (let i = 0; i < 5; i++)
            motes.burst(STAR[i], 4, x, y + 1, z, 4, 4, vx * 0.7, vz * 0.7)
        break
      }
      case 'wide':
        motes.burst(SMOKE, 9, x, y + 0.2, z, 3, 1.4, vx * 0.5, vz * 0.5)
        break
      case 'snatch':
        motes.burst(FEATHER, 10, x, y + 1.6, z, 3, 2.6, vx * 0.6, vz * 0.6)
        motes.burst(GLINT, 3, x, y + 1.2, z, 2, 3)
        break
      case 'clank':
        motes.burst(SPARKS[2], 14, x, y + 0.2, z, 5, 3.5, vx * 0.7, vz * 0.7)
        wave(x, y + 0.2, z, 2.6, 0.7, '#fff1b0', 0.28)
        break
      case 'swap':
        for (let i = 0; i < 6; i++)
          motes.add(
            { ...WIND, life: 0.4, size: 0.1 },
            x + (Math.random() - 0.5) * 1.4,
            y + 0.3 + Math.random(),
            z + (Math.random() - 0.5) * 1.4,
            vx * 0.5,
            0.4,
            vz * 0.5,
          )
        break
      case 'enter':
        // Cables, balls and cannons have sparks of their own.
        if (e.a) break
        motes.burst(GLINT, 6, x, y + 0.5, z, 3, 3, vx * 0.8, vz * 0.8)
        wave(x, y + 0.3, z, 3.6, 1, '#8ff2ff', 0.35)
        break
      case 'clear':
        motes.burst(STAR[3], 6, x, y + 0.4, z, 2, 2.4, vx * 0.7, vz * 0.7)
        break
      case 'trickLand':
        wave(x, y + 0.1, z, 2.8, 0.5, '#ffd24a', 0.35)
        motes.burst(DUSTS[k.surface] ?? SMOKE, 9, x, y + 0.1, z, 4.4, 1, vx, vz)
        break
      case 'stunt':
        for (let i = 0; i < 5; i++)
          motes.burst(STAR[i], 4, x, y + 0.8, z, 5, 5, vx * 0.7, vz * 0.7)
        wave(x, y + 0.5, z, 4.2, 1.6, '#ffe27a', 0.4)
        break
      case 'corner':
      case 'slipFire':
      case 'rocket':
        wave(x, y + 0.4, z, 2.4, 0.9, '#bff4ff', 0.3)
        break
      case 'pad':
        motes.burst(SPARKS[2], 8, x, y + 0.2, z, 4, 4, vx * 0.6, vz * 0.6)
        break
      case 'wall':
      case 'scrape':
        motes.burst(NIBBLE, 7, x, y + 0.4, z, 5, 3, vx * 0.6, vz * 0.6)
        motes.burst(EMBER, 3, x, y + 0.4, z, 2, 3, vx * 0.5, vz * 0.5)
        break
      case 'squeeze':
        motes.burst(JUICE, 22, x, y + 1.4, z, 6, 6, vx * 0.6, vz * 0.6)
        break
      case 'debris':
        if (e.b < 0) {
          motes.burst(GLINT, 8, x, y + 1, z, 5, 4, vx * 0.9, vz * 0.9)
          break
        }
        motes.burst(CHIPS, 14, x, y + 0.9, z, 8, 5, vx * 0.6, vz * 0.6)
        wave(x, y + 1, z, 5, 6, '#ffe0b0', 0.3, SHELL.bubble)
        break
      case 'shrink':
      case 'grow':
        motes.burst(SPARKS[1], 24, x, y + 1, z, 7, 6, vx * 0.7, vz * 0.7)
        wave(x, y + 1, z, 5, 6, '#7fe8ff', 0.35, SHELL.bubble)
        break
      case 'bounce':
        if (e.a < 3) break
        motes.burst(
          JUICE,
          Math.min(12, 2 + Math.floor(e.a)),
          x,
          y + (e.b === 3 ? 0.2 : 1.6),
          z,
          4,
          3,
          vx * 0.5,
          vz * 0.5,
        )
        break
      case 'smash':
        motes.burst(CHIPS, 14, x, y + 0.9, z, 6, 6, vx * 0.7, vz * 0.7)
        motes.burst(SMOKE, 3, x, y + 0.6, z, 3, 1.5, vx * 0.4, vz * 0.4)
        break
      case 'launch':
        motes.burst(FIRE, 12, x, y + 0.6, z, 6, 3)
        motes.burst(SMOKE, 14, x, y + 0.8, z, 7, 3)
        wave(x, y + 0.6, z, 7, 3, '#ffe27a', 0.5, SHELL.bubble)
        wave(x, y + 0.3, z, 10, 1.2, '#ffffff', 0.55)
        break
      case 'flipper':
        for (let i = 0; i < 5; i++)
          motes.burst(STAR[i], 3, x, y + 0.7, z, 5, 4, vx * 0.5, vz * 0.5)
        wave(x, y + 0.4, z, 4.5, 1.4, '#8ff2ff', 0.35)
        break
      case 'bumper':
        motes.burst(SPARKS[2], 10, x, y + 0.9, z, 6, 4, vx * 0.5, vz * 0.5)
        wave(x, y + 0.7, z, 5.5, 1.2, '#ff5fd2', 0.35)
        break
      case 'kick':
        motes.burst(SMOKE, 3, x, y + 0.5, z, 3, 1.6, vx * 0.7, vz * 0.7)
        if (e.a > 12) wave(x, y + 0.9, z, 3, 1, '#ffffff', 0.25)
        break
      case 'goal': {
        const g = track.goals?.[e.a]
        if (!g) break
        const p = track.samples[Math.round(g.s / 2) % track.samples.length]
        const gx = p.x - p.nx * g.lateral
        const gz = p.z - p.nz * g.lateral
        for (let i = 0; i < 5; i++) {
          motes.burst(STREAMER[i], 10, gx, p.y + (g.tall ?? 3), gz, 7, 7)
          motes.burst(STAR[i], 3, x, y + 1, z, 4, 4, vx * 0.7, vz * 0.7)
        }
        wave(gx, p.y + 1.4, gz, 9, 5, '#fff27a', 0.6, SHELL.bubble)
        break
      }
      case 'save':
      case 'post': {
        const g = track.goals?.[e.kind === 'save' ? e.a : e.b]
        if (!g) break
        const p = track.samples[Math.round(g.s / 2) % track.samples.length]
        motes.burst(
          SPARKS[2],
          8,
          p.x - p.nx * g.lateral,
          p.y + 1.6,
          p.z - p.nz * g.lateral,
          5,
          3,
        )
        break
      }
      case 'finish':
        for (let i = 0; i < 5; i++)
          motes.burst(STREAMER[i], 40, x, y + 5, z, 7, 7, vx * 0.6, vz * 0.6)
        break
    }
  }

  function onKart(k: GpKart, dt: number, t: number) {
    const v = Math.hypot(k.vx, k.vz)
    const sin = Math.sin(k.yaw)
    const cos = Math.cos(k.yaw)
    const down = k.mode === 'ground'
    const side = Math.random() < 0.5 ? -1 : 1
    // Behind a rear wheel.
    const bx = k.x - sin * 0.95 + cos * side * 0.72
    const bz = k.z + cos * 0.95 + sin * side * 0.72
    const by = k.y + 0.16
    const loose =
      k.surface === 'dirt' || k.surface === 'grass' || k.surface === 'ice'
    if (k.skid && chance(loose ? 12 : 42, dt))
      motes.add(SMOKE, bx, by, bz, k.vx * 0.2, 0.6, k.vz * 0.2)
    if (down && !k.inWater && v > 7) {
      if (loose && chance(v * 1.1, dt))
        motes.add(DUSTS[k.surface], bx, by, bz, k.vx * 0.25, 0.9, k.vz * 0.25)
      // Clods and pebbles that the wheels throw up.
      if (loose && chance(v * (k.skid ? 2.2 : 0.7), dt))
        motes.add(
          k.surface === 'dirt' ? CLOD : k.surface === 'grass' ? BLADE : FROST,
          bx,
          by,
          bz,
          k.vx * 0.45 + (Math.random() - 0.5) * 2.4,
          2 + Math.random() * 2.6,
          k.vz * 0.45 + (Math.random() - 0.5) * 2.4,
        )
    }
    const [mark, tint, dark] = TRACK[k.surface] ?? []
    if (mark !== undefined && down && !k.inWater && v > 4)
      if (k.skid || mark === TRAIL.rut)
        for (const e of [-0.72, 0.72])
          trails.draw(
            `tyre${k.seat}${e}`,
            mark,
            k.x + cos * e - sin * 0.6,
            k.y + 0.035,
            k.z + sin * e + cos * 0.6,
            0.13,
            tint,
            dark * (k.skid ? 1 : 0.45),
          )
    if (down && k.groundedTicks === 1 && !k.inWater) {
      motes.burst(
        DUSTS[k.surface] ?? SMOKE,
        8,
        k.x,
        k.y + 0.1,
        k.z,
        3,
        0.7,
        k.vx * 0.4,
        k.vz * 0.4,
      )
      if (!loose)
        motes.burst(
          NIBBLE,
          5,
          k.x,
          k.y + 0.1,
          k.z,
          3,
          2,
          k.vx * 0.7,
          k.vz * 0.7,
        )
    }
    if (k.mode === 'rail' && (k.rideU ?? 1) > 0.9)
      // Grinding: two tails of sparks from under the belly.
      for (const e of [-0.16, 0.16])
        grind(
          fxKit,
          {
            x: k.x - sin * 0.5 + cos * e,
            y: k.y + 0.16,
            z: k.z + cos * 0.5 + sin * e,
          },
          { x: sin, y: 0, z: -cos },
          caps.phone ? 0.4 : 0.8,
          dt,
        )
    // Skimming or wading throws up spray and leaves a wake.
    const inRiver = !!poolAt(track, k.wrapS)
    if (inRiver && Math.abs(k.y + 0.4) < 0.9 && v > 4) {
      for (const e of [-1, 1]) {
        trails.draw(
          `wake${k.seat}${e}`,
          TRAIL.foam,
          k.x + cos * e * 0.75 - sin * 0.4,
          0.05,
          k.z + sin * e * 0.75 + cos * 0.4,
          0.42,
          '#f2fbff',
          Math.min(0.9, v * 0.06),
        )
        if (chance(v * 2.2, dt))
          motes.add(
            SPRAY,
            k.x + cos * e * 0.7 + sin * 0.5,
            0.1,
            k.z + sin * e * 0.7 - cos * 0.5,
            k.vx * 0.5 + cos * e * 2.6,
            2 + Math.random() * 3 * Math.min(1, v / 14),
            k.vz * 0.5 + sin * e * 2.6,
          )
      }
      if (chance(v * 0.9, dt))
        motes.add(
          FROTH,
          k.x + cos * side * 0.7,
          0.2,
          k.z + sin * side * 0.7,
          k.vx * 0.4 + cos * side * 1.6,
          1.4 + Math.random() * 1.4,
          k.vz * 0.4 + sin * side * 1.6,
        )
    }
    if (k.inWater && k.y < -0.7 && chance(k.boostTicks > 0 ? 40 : 11, dt))
      motes.add(
        BUBBLE,
        k.x - sin * 1.3 + (Math.random() - 0.5) * 0.8,
        k.y + 0.5 + Math.random() * 0.5,
        k.z + cos * 1.3 + (Math.random() - 0.5) * 0.8,
        k.vx * 0.3,
        0.4,
        k.vz * 0.3,
        0.6 + Math.random() * 0.9,
      )
    if ((k.boostTicks > 0 && !k.carry) || k.starTicks > 0) {
      const lift = Math.sin(k.pitch)
      const size = k.boostTicks > 0 ? 1 : 0.6
      const color = k.inWater
        ? '#6ff0ff'
        : k.starTicks > 0
          ? PARTY[Math.floor(t * 12) % 5]
          : '#ff7a1e'
      for (const e of [-0.32, 0.32]) {
        // Out of the exhaust, wherever this kart has it.
        const end = k.flat ? undefined : pipes[k.seat]?.at[e < 0 ? 0 : 1]
        const x = end?.x ?? k.x - sin * 1.05 * size + cos * e * size
        const y = end?.y ?? k.y + (0.52 - lift) * size
        const z = end?.z ?? k.z + cos * 1.05 * size + sin * e * size
        shells.add(
          SHELL.jet,
          x,
          y,
          z,
          k.yaw,
          0.23 * size,
          0.23 * size,
          (1.5 + 0.25 * Math.sin(t * 37 + e * 9)) * size,
          color,
          0.95,
        )
        if (k.boostTicks > 0)
          trails.draw(
            `boost${k.seat}${e}`,
            TRAIL.light,
            x - sin * 0.5,
            y,
            z + cos * 0.5,
            0.13,
            color,
            0.55,
          )
        if (k.boostTicks > 0 && !k.inWater && chance(26, dt))
          motes.add(
            { ...FIRE, size: 0.2, life: 0.24, grow: 0.9, color },
            x - sin * 0.7,
            y,
            z + cos * 0.7,
            k.vx * 0.62,
            0.4,
            k.vz * 0.62,
          )
        if (k.boostTicks > 0 && chance(24, dt))
          motes.add(
            { ...EMBER, color, life: 0.6 },
            x - sin * 0.6,
            y,
            z + cos * 0.6,
            k.vx * 0.5 + (Math.random() - 0.5) * 2,
            1 + Math.random(),
            k.vz * 0.5 + (Math.random() - 0.5) * 2,
          )
      }
      if (k.boostTicks > 0 && !k.inWater)
        heat(k.x - sin * 2.4, k.y + 0.7, k.z + cos * 2.4, 1.3, 0.8)
      flare(
        k.x - sin * 1.9,
        k.y + 0.55,
        k.z + cos * 1.9,
        color,
        7,
        size * (0.65 + 0.2 * Math.sin(t * 43 + k.seat) * Math.sin(t * 29)),
      )
    }
    // Round the whole ball of a kart that rides in one, or it would cut
    // through the skin of the ball and the road.
    const ball = inBall(track, k) ? ballHeart(track, k, heart) : undefined
    if (k.starTicks > 0) {
      shells.add(
        SHELL.bubble,
        ball?.x ?? k.x,
        ball?.y ?? k.y + 0.75,
        ball?.z ?? k.z,
        t,
        ball ? AROUND_BALL : 1.5,
        ball ? AROUND_BALL : 1.3,
        ball ? AROUND_BALL : 1.5,
        PARTY[Math.floor(t * 9) % 5],
        0.8,
      )
      if (chance(26, dt))
        motes.add(
          STAR[Math.floor(Math.random() * 5)],
          bx,
          k.y + 0.4 + Math.random(),
          bz,
          k.vx * 0.3,
          1.2,
          k.vz * 0.3,
        )
    }
    if ((k.bubbleTicks ?? 0) > 0) {
      const left = k.bubbleTicks ?? 0
      const blink = left < 90 ? 0.55 + 0.45 * Math.sin(t * 22) : 1
      shells.add(
        SHELL.bubble,
        ball?.x ?? k.x,
        ball?.y ?? k.y + 0.8,
        ball?.z ?? k.z,
        0,
        ball ? AROUND_BALL : 1.65,
        ball ? AROUND_BALL : 1.5,
        ball ? AROUND_BALL : 1.65,
        '#6fe4ff',
        blink,
      )
    }
    if ((k.rollTicks ?? 0) > 0 && chance(60, dt)) {
      const a = t * 24
      motes.add(
        WIND,
        k.x + cos * Math.cos(a) * 1.7,
        k.y + 0.8 + Math.sin(a) * 1.7,
        k.z + sin * Math.cos(a) * 1.7,
        k.vx * 0.6,
        0,
        k.vz * 0.6,
        1.8,
      )
    }
    if (k.mode === 'glide' && v > 10 && chance(34, dt))
      motes.add(
        WIND,
        k.x + cos * side * 2.1,
        k.y + 1.75,
        k.z + sin * side * 2.1,
        k.vx * 0.15,
        k.vy * 0.15,
        k.vz * 0.15,
        1.2,
      )
    const ride = k.ride === undefined ? undefined : track.rides?.[k.ride]
    if (ride?.kind === 'cannon' || ride?.kind === 'ball') {
      // Lines of air that a flyer, or a fast ball, shoots through.
      const fast = Math.hypot(k.vx, k.vy, k.vz)
      const most = ride.kind === 'ball' ? 26 : caps.phone ? 60 : 130
      if (fast > 24 && chance(most, dt)) {
        const a = Math.random() * Math.PI * 2
        const wide = 2.4 + Math.random() * (ride.kind === 'ball' ? 2 : 5)
        const far = 10 + Math.random() * 22
        const [fx, fy, fz] = [k.vx / fast, k.vy / fast, k.vz / fast]
        motes.add(
          WIND,
          k.x + fx * far + cos * Math.cos(a) * wide,
          k.y + 0.8 + fy * far + Math.max(-0.6, Math.sin(a)) * wide,
          k.z + fz * far + sin * Math.cos(a) * wide,
          -k.vx * 0.35,
          -k.vy * 0.35,
          -k.vz * 0.35,
          1.5,
        )
      }
    }
    if (k.carry && k.ride === undefined) {
      // The salmon swims through a river of its own, wherever the road is.
      for (const e of [-1, 1]) {
        trails.draw(
          `run${k.seat}${e}`,
          TRAIL.foam,
          k.x + cos * e * 0.8 + sin * 1.2,
          k.y + 0.08,
          k.z + sin * e * 0.8 - cos * 1.2,
          0.5,
          '#d9f6ff',
          0.85,
        )
        if (chance(caps.phone ? 14 : 34, dt))
          motes.add(
            SPRAY,
            k.x + cos * e * 0.9 + sin * 1.6,
            k.y + 0.2,
            k.z + sin * e * 0.9 - cos * 1.6,
            k.vx * 0.55 + cos * e * 3.4,
            2.4 + Math.random() * 2.6,
            k.vz * 0.55 + sin * e * 3.4,
          )
      }
      if (chance(16, dt))
        motes.add(
          FROTH,
          k.x - sin * 2 + cos * side * 0.6,
          k.y + 0.2,
          k.z + cos * 2 + sin * side * 0.6,
          k.vx * 0.3,
          1.6,
          k.vz * 0.3,
        )
    }
    // The wind that keeps everybody together: past the kart from behind for
    // whoever is far back, and into the face of whoever is far ahead.
    const wind = k.wind ?? 0
    if (down && Math.abs(wind) > 0.02 && v > 8)
      if (chance(Math.min(1, Math.abs(wind) / 0.1) * 26, dt)) {
        const from = wind > 0 ? -3 : 7
        const pace = wind > 0 ? 1.5 : 0.2
        const wide = 1.1 + Math.random() * 1.3
        motes.add(
          WIND,
          k.x + sin * from + cos * side * wide,
          k.y + 0.4 + Math.random() * 1.5,
          k.z - cos * from + sin * side * wide,
          k.vx * pace,
          0,
          k.vz * pace,
          1.5,
        )
      }
    if (k.slipTicks > 20 && chance(30, dt))
      motes.add(
        WIND,
        k.x + sin * 1.5 + cos * side * (0.7 + Math.random() * 0.5),
        k.y + 0.4 + Math.random() * 0.9,
        k.z - cos * 1.5 + sin * side * (0.7 + Math.random() * 0.5),
        -k.vx * 0.3,
        0,
        -k.vz * 0.3,
      )
  }

  function onHazard(
    p: GpHazardPose,
    dt: number,
    karts: GpKart[],
    frame: Frame,
  ) {
    let near = false
    for (const k of karts)
      if (Math.hypot(k.x - p.x, k.z - p.z) < 85) near = true
    if (!near || own?.hazard?.(p, frame)) return
    const sample = track.samples[Math.round(p.s / 2) % track.samples.length]
    if (
      p.kind === 'curtain' &&
      p.radius &&
      track.hazards[p.id].periodTicks > 1
    ) {
      // Vents breathe out before the whole road disappears.
      const l = -reach(sample, -1)
      const r = reach(sample, 1)
      if (p.cue && chance(16, dt)) {
        const e = Math.random() < 0.5 ? l : r
        motes.add(
          VAPOR,
          sample.x - sample.nx * e,
          sample.y + 0.7,
          sample.z - sample.nz * e,
          sample.nx * Math.sign(e) * 3,
          1.4,
          sample.nz * Math.sign(e) * 3,
        )
      }
      if (p.active)
        for (let i = 0; i < 2; i++)
          if (chance(24, dt)) {
            const e = l + (r - l) * Math.random()
            motes.add(
              VAPOR,
              sample.x - sample.nx * e + sample.tx * (Math.random() - 0.5) * 2,
              sample.y + 0.3 + Math.random() * 2.4,
              sample.z - sample.nz * e,
              0,
              0.7,
              0,
              1.7,
            )
          }
    } else if (p.kind === 'geyser') {
      if (p.cue && chance(20, dt))
        motes.add(
          BUBBLE,
          p.x + (Math.random() - 0.5) * p.radius,
          p.y + 0.3,
          p.z + (Math.random() - 0.5) * p.radius,
          0,
          2,
          0,
          1.4,
        )
      if (!p.active) return
      const fade = Math.min(1, (1 - p.phase) * 14)
      shells.add(
        SHELL.column,
        p.x,
        p.y,
        p.z,
        0,
        p.radius * 0.85,
        8.4,
        p.radius * 0.85,
        '#bafcff',
        fade,
      )
      // Its core shoots higher. Drops and mist fall away from its head.
      shells.add(
        SHELL.column,
        p.x,
        p.y,
        p.z,
        1.3,
        p.radius * 0.42,
        9.4,
        p.radius * 0.42,
        '#f0fdff',
        fade,
      )
      if (chance(40, dt))
        motes.burst(SPRAY, 2, p.x, p.y + 5 + Math.random() * 3, p.z, 2.6, 2.4)
      if (chance(16, dt))
        motes.add(
          VAPOR,
          p.x + (Math.random() - 0.5) * p.radius * 2,
          p.y + 4 + Math.random() * 4,
          p.z + (Math.random() - 0.5) * p.radius * 2,
          0,
          0.4,
          0,
          1.8,
        )
      if (chance(46, dt))
        motes.add(
          BUBBLE,
          p.x + (Math.random() - 0.5) * p.radius * 1.4,
          p.y + 0.3,
          p.z + (Math.random() - 0.5) * p.radius * 1.4,
          0,
          8,
          0,
          1.8,
        )
      if (chance(18, dt)) motes.burst(SPRAY, 2, p.x, 0.1, p.z, 1.8, 6.5)
    } else if (p.kind === 'whirl') {
      const on = p.active ? 1 : p.cue ? 0.4 : 0
      if (!on) return
      shells.add(
        SHELL.funnel,
        p.x,
        p.y + 0.2,
        p.z,
        0,
        p.radius,
        7.6,
        p.radius,
        '#8fe9f0',
        on,
      )
      if (p.active && chance(26, dt)) {
        const a = Math.random() * 7
        motes.add(
          BUBBLE,
          p.x + Math.cos(a) * p.radius * 0.8,
          -1 - Math.random() * 4,
          p.z + Math.sin(a) * p.radius * 0.8,
          -Math.sin(a) * 7,
          -1,
          Math.cos(a) * 7,
        )
      }
    } else if (p.kind === 'stomp') {
      if (!p.active) return
      const fade = 1 - (p.radius - 1) / 12
      shells.add(
        SHELL.ring,
        p.x,
        p.y,
        p.z,
        0,
        p.radius,
        0.9,
        p.radius,
        '#ffb35a',
        0.35 + fade * 0.6,
      )
      decals.add(
        DECAL.target,
        p.x,
        p.y + 0.08,
        p.z,
        sample.yaw,
        p.radius,
        p.radius,
        sample.pitch,
        0,
        0.5 * fade,
        0,
      )
      if (p.radius < 1.6) motes.burst(DUSTS.dirt, 5, p.x, p.y + 0.2, p.z, 5, 2)
    } else if (p.kind === 'pinecone') {
      const drop = p.cue ? 0.15 : Math.min(1, 1 - (p.y - sample.y) / 9)
      if (p.cue || (p.active && p.y > sample.y + 1.4))
        decals.add(
          DECAL.target,
          sample.x - sample.nx * p.lateral,
          sample.y - sample.ny * p.lateral + 0.06,
          sample.z - sample.nz * p.lateral,
          sample.yaw,
          1.5,
          1.5,
          sample.pitch,
          0,
          0.95,
          Math.max(0, drop),
        )
    } else if (p.kind === 'train') {
      if (!p.active) return
      const lead = (p.trainOffset ?? 0) + p.halfLength - 1.9
      if (chance(16, dt))
        motes.add(
          STEAM,
          p.x + Math.sin(p.yaw) * lead,
          p.y + 4.4,
          p.z - Math.cos(p.yaw) * lead,
          0,
          3.4,
          0,
        )
    } else if (p.kind === 'saw') {
      if (chance(26, dt))
        motes.add(
          CHIPS,
          p.x,
          p.y + 0.4,
          p.z,
          (Math.random() - 0.5) * 4 + p.vLat * -sample.nx * 0.3,
          3 + Math.random() * 3,
          (Math.random() - 0.5) * 4,
        )
    } else if (
      (p.kind === 'log' || p.kind === 'flume') &&
      p.active &&
      chance(12, dt)
    )
      motes.add(
        DUSTS.dirt,
        p.x,
        p.y + 0.2,
        p.z,
        (Math.random() - 0.5) * 2,
        0.8,
        (Math.random() - 0.5) * 2,
      )
    else if (p.kind === 'salmon' && p.active && chance(9, dt))
      motes.add(BUBBLE, p.x, p.y, p.z, 0, 0.5, 0)
  }

  /** Hands the strongest lights near any kart to the shaders. */
  function shine(karts: readonly GpKart[]) {
    const { uFlare, uFlareHue, uFlares } = lit
    const best = flares
      .map((f) => {
        const near = Math.min(
          ...karts.map((k) => Math.hypot(k.x - f.x, k.z - f.z)),
        )
        return { f, w: (f.k * f.reach) / (12 + near) }
      })
      .sort((a, b) => b.w - a.w)
    uFlares.value = Math.min(4, best.length)
    for (let i = 0; i < uFlares.value; i++) {
      const { x, y, z, color, reach, k } = best[i].f
      uFlare.value[i].set(x, y, z, reach)
      uFlareHue.value[i].set(color).multiplyScalar(k)
    }
  }

  /** A balloon bursts: scraps of its skin, a ring of air and a few stars. */
  const burst = (
    x: number,
    y: number,
    z: number,
    color: string,
    last: boolean,
  ) => {
    motes.burst({ ...PAPER[0], color, size: 0.13 }, 16, x, y, z, 6, 4)
    motes.burst(
      { ...FEATHER, color, size: 0.15, life: 1.6 },
      last ? 22 : 9,
      x,
      y,
      z,
      4,
      4,
    )
    for (let i = 0; i < 5; i++) motes.burst(STAR[i], 2, x, y, z, 6, 4)
    wave(x, y, z, 2.6, 2.6, color, 0.22, SHELL.bubble)
    if (!last) return
    for (let i = 0; i < 5; i++) motes.burst(STREAMER[i], 9, x, y, z, 5, 7)
    wave(x, y - 1.4, z, 7, 1, color, 0.6)
  }

  /** Somebody is taken away: a cloud, a few stars and streamers. */
  const poof = (x: number, y: number, z: number, color: string) => {
    motes.burst(
      { ...SMOKE, color: '#ffffff', size: 0.75 },
      26,
      x,
      y + 0.9,
      z,
      4,
      2,
    )
    motes.burst({ ...SMOKE, color, size: 0.5 }, 12, x, y + 0.7, z, 5, 2.4)
    for (let i = 0; i < 5; i++) {
      motes.burst(STAR[i], 3, x, y + 1.2, z, 6, 6)
      motes.burst(STREAMER[i], 4, x, y + 1, z, 5, 7)
    }
    wave(x, y + 0.2, z, 5, 1, color, 0.5)
  }

  return {
    burst,
    poof,
    motes,
    weather,
    trails,
    heats,
    update(
      karts: GpKart[],
      projectiles: GpProjectile[],
      poses: GpHazardPose[],
      events: GpEvent[],
      tick: number,
      t: number,
      dt: number,
      rain: number,
      snow: number,
      frame: Frame,
    ) {
      heats.length = 0
      flares.length = 0
      // The engine has already counted past the step that it just finished.
      const now = tick - 1
      if (now < lastTick) {
        // A new race: nothing from the last one may linger.
        lastTick = now - 1
        waves.length = 0
        flashes.length = 0
        motes.clear()
        trails.clear()
      }
      for (const e of events) {
        if (e.tick <= lastTick) continue
        const k = karts.find((o) => o.seat === e.seat)
        maker = e.seat ?? -1
        if (k) onEvent(e, upright(k))
      }
      maker = -1
      lastTick = Math.max(lastTick, now)
      for (const k of karts) {
        shells.owner = k.seat
        onKart(upright(k), dt, t)
      }
      shells.owner = -1
      tilt = null
      for (const p of poses) {
        lean(p.roll === undefined ? null : { pitch: 0, ...p, roll: p.roll })
        onHazard(p, dt, karts, frame)
      }
      lean(null)
      for (const p of projectiles) {
        if (!p.live) continue
        if (p.kind === 'jay' && chance(40, dt))
          motes.add(STAR[2], p.x, p.y + 0.5, p.z, 0, 0.4, 0)
        else if (p.kind === 'seeker' && chance(26, dt))
          motes.add(SPARKS[2], p.x, p.y + 0.4, p.z, -p.vx * 0.2, 1, -p.vz * 0.2)
      }
      own?.ambient?.(karts, frame)
      for (const d of track.updrafts) {
        const p = track.samples[Math.round(d.s / 2) % track.samples.length]
        if (!chance(9, dt)) continue
        if (!karts.some((k) => Math.hypot(k.x - p.x, k.z - p.z) < 120)) continue
        const base = poolAt(track, d.s) ? 0 : p.y
        const a = Math.random() * 7
        const r = d.radius * 0.7
        motes.add(
          WIND,
          p.x - p.nx * d.lateral + Math.cos(a) * r,
          base + 1 + Math.random() * Math.min(18, ceilingAt(track, d.s) - base),
          p.z - p.nz * d.lateral + Math.sin(a) * r,
          0,
          9,
          0,
          2,
        )
      }
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i]
        w.life -= dt
        if (w.life <= 0) {
          waves.splice(i, 1)
          continue
        }
        const u = 1 - w.life / w.span
        const r = w.wide * (0.25 + 0.75 * Math.sqrt(u))
        lean(w.tilt)
        shells.owner = w.by
        shells.add(
          w.kind,
          w.x,
          w.y,
          w.z,
          0,
          r,
          w.kind === SHELL.bubble ? r * (w.tall / w.wide) : w.tall,
          r,
          w.color,
          1 - u,
        )
      }
      shells.owner = -1
      lean(null)
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i]
        f.life -= dt
        const u = Math.max(0, f.life / f.span)
        flare(f.x, f.y, f.z, f.color, f.reach, f.k * u * u)
        if (!u) flashes.splice(i, 1)
      }
      shine(karts)
      motes.update(dt)
      trails.update(dt)
      weather.update(rain, snow)
    },
  }
}
