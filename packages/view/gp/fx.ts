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
import { reach } from './land'
import { MOTE, Particles, type MoteSpec } from './particles'
import type { GpCaps } from './quality'
import { SHELL, type Shells } from './shells'
import { FALLS } from './water'

const TIER = ['#dfe8f2', '#49d6ff', '#ffa02e', '#ff5ce0']
const PARTY = ['#ff5a4a', '#ffd24a', '#4ad0ff', '#7dff6a', '#d070ff']

const HIT: { [K in GpItemId]?: string } = {
  seeker: '#ff5a3a',
  peel: '#ffe14a',
  jay: '#4d9aff',
  horn: '#fff27a',
}

const DUST: Record<string, string> = {
  grass: '#a3c878',
  dirt: '#c9a06c',
  road: '#d5d8dc',
  ice: '#e8f6ff',
  water: '#e8ffff',
  boost: '#ffd24a',
}
const puff = (
  color: string,
  size = 0.32,
  life = 0.5,
  alpha = 0.6,
): MoteSpec => ({
  kind: MOTE.puff,
  color,
  size,
  life,
  grow: 1.1,
  fall: -0.5,
  alpha,
})
const DUSTS = Object.fromEntries(
  Object.entries(DUST).map(([k, c]) => [k, puff(c)]),
)
const SMOKE = puff('#eef1f5', 0.34, 0.45, 0.5)
const STEAM: MoteSpec = {
  ...puff('#f4f6f8', 0.8, 2.6, 0.75),
  grow: 1.5,
  fall: -0.8,
  drag: 0.6,
}
const SPARKS = TIER.map((color): MoteSpec => ({
  kind: MOTE.spark,
  color,
  size: 0.1,
  life: 0.26,
  fall: 12,
  drag: 0.5,
}))
const SPRAY: MoteSpec = {
  kind: MOTE.puff,
  color: '#effcff',
  size: 0.2,
  life: 0.7,
  grow: 0.35,
  fall: 11,
  drag: 0.6,
  alpha: 0.9,
}
const MIST: MoteSpec = {
  ...puff('#eaf7fb', 2.2, 2.2, 0.32),
  grow: 1.6,
  fall: -0.2,
  drag: 0.5,
}
const VAPOR: MoteSpec = {
  ...puff('#e9f4f6', 0.9, 0.9, 0.62),
  grow: 1.4,
  drag: 0.8,
}
const BUBBLE: MoteSpec = {
  kind: MOTE.bubble,
  color: '#d8ffff',
  size: 0.13,
  life: 1.1,
  fall: -3.4,
  drag: 1.4,
  alpha: 0.95,
}
const WIND: MoteSpec = {
  kind: MOTE.spark,
  color: '#eaffff',
  size: 0.07,
  life: 0.35,
  fall: 0,
  drag: 0,
  alpha: 0.6,
}
const GLINT: MoteSpec = {
  kind: MOTE.star,
  color: '#ffe27a',
  size: 0.34,
  life: 0.5,
  grow: -0.4,
  fall: 1,
}
const STAR = PARTY.map((color): MoteSpec => ({ ...GLINT, color, life: 0.45 }))
const PAPER = PARTY.map((color): MoteSpec => ({
  kind: MOTE.chip,
  color,
  size: 0.13,
  life: 1.1,
  fall: 7,
  drag: 1.6,
}))
const STREAMER = PARTY.map((color): MoteSpec => ({
  ...PAPER[0],
  color,
  size: 0.17,
  life: 3.4,
  fall: 1.7,
}))
const FEATHER: MoteSpec = {
  kind: MOTE.chip,
  color: '#7a5136',
  size: 0.16,
  life: 1.3,
  fall: 2,
  drag: 2.4,
}
const CHIPS: MoteSpec = { ...PAPER[0], color: '#d59b5c', size: 0.1, life: 0.8 }
const FIRE: MoteSpec = { ...puff('#ff9a3d', 0.6, 0.45, 0.95), grow: 2.6 }
const NIBBLE: MoteSpec = { ...SPARKS[2], size: 0.09, life: 0.2 }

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
}
type Skid = { x: number; y: number; z: number; yaw: number; life: number }

const chance = (rate: number, dt: number) => Math.random() < rate * dt

export function buildFx(track: GpTrack, caps: GpCaps) {
  const motes = new Particles(caps.particles, caps.phone ? 110 : 240)
  const waves: Wave[] = []
  const skids: Skid[] = []
  const maxSkids = caps.phone ? 24 : 72
  let skidAt = 0
  let lastTick = -1
  const old = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, swim: false }))
  const pool = track.samples[Math.round((FALLS.s0 + FALLS.s1) / 4)]
  const river = track.water[0]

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
    waves.push({ x, y, z, life: span, span, wide, tall, color, kind })
    if (waves.length > 14) waves.shift()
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
        motes.burst(SPRAY, 16, x, 0.1, z, 3.6, 8.5, vx * 0.35, vz * 0.35)
        motes.burst(VAPOR, 4, x, 0.4, z, 2.2, 2, vx * 0.3, vz * 0.3)
        wave(x, 0.05, z, 4.6, 0.9, '#f2ffff', 0.7)
        if (e.kind === 'waterIn')
          motes.burst(BUBBLE, 12, x, -0.8, z, 1.6, -2, vx * 0.5, vz * 0.5)
        break
      case 'explode':
        motes.burst(FIRE, 8, x, y + 0.6, z, 4, 3)
        motes.burst(SMOKE, 6, x, y + 0.8, z, 3, 3)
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
        if (item !== 'horn')
          motes.burst(FIRE, item === 'peel' ? 2 : 9, x, y + 0.7, z, 4, 4)
        break
      }
      case 'itemFire': {
        const item = GP_ITEMS[e.a]
        if (item === 'seeker' || item === 'jay') {
          motes.burst(SMOKE, 6, x, y + 0.6, z, 3, 1.6, vx * 0.7, vz * 0.7)
          wave(x, y + 0.7, z, 2.4, 1.2, HIT[item]!, 0.25)
        } else if (item === 'mushroom') {
          motes.burst(FIRE, 8, x, y + 0.4, z, 2.6, 2, vx * 0.4, vz * 0.4)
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
      case 'clear':
        motes.burst(STAR[3], 6, x, y + 0.4, z, 2, 2.4, vx * 0.7, vz * 0.7)
        break
      case 'trickLand':
        wave(x, y + 0.1, z, 2.8, 0.5, '#ffd24a', 0.35)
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
        motes.burst(NIBBLE, 4, x, y + 0.4, z, 5, 3, vx * 0.6, vz * 0.6)
        break
      case 'finish':
        for (let i = 0; i < 5; i++)
          motes.burst(STREAMER[i], 12, x, y + 5, z, 6, 6, vx * 0.6, vz * 0.6)
        break
    }
  }

  function onKart(
    k: GpKart,
    dt: number,
    t: number,
    decals: Decals,
    shells: Shells,
  ) {
    const last = old[k.seat]
    const v = Math.hypot(k.vx, k.vz)
    const sin = Math.sin(k.yaw)
    const cos = Math.cos(k.yaw)
    const down = k.mode === 'ground'
    const side = Math.random() < 0.5 ? -1 : 1
    // Behind a rear wheel.
    const bx = k.x - sin * 0.95 + cos * side * 0.72
    const bz = k.z + cos * 0.95 + sin * side * 0.72
    const by = k.y + 0.16
    if (k.skid) {
      if (chance(30, dt))
        motes.add(SMOKE, bx, by, bz, k.vx * 0.2, 0.6, k.vz * 0.2)
      if (Math.hypot(k.x - last.x, k.z - last.z) > 0.62 && v > 8) {
        last.x = k.x
        last.z = k.z
        skids[skidAt] = { x: k.x, y: k.y, z: k.z, yaw: k.yaw, life: 2.6 }
        skidAt = (skidAt + 1) % maxSkids
      }
    }
    if (down && !k.inWater && v > 7) {
      const loose = k.surface === 'dirt' || k.surface === 'grass'
      if (loose && chance(v * 0.7, dt))
        motes.add(DUSTS[k.surface], bx, by, bz, k.vx * 0.25, 0.9, k.vz * 0.25)
    }
    if (down && k.groundedTicks === 1 && !k.inWater)
      motes.burst(
        DUSTS[k.surface] ?? SMOKE,
        5,
        k.x,
        k.y + 0.1,
        k.z,
        2.6,
        0.7,
        k.vx * 0.4,
        k.vz * 0.4,
      )
    // Skimming or wading throws up spray.
    const inRiver = k.wrapS > river.s0 && k.wrapS < river.s1
    if (inRiver && Math.abs(k.y + 0.4) < 0.9 && v > 6 && chance(30, dt))
      motes.add(
        SPRAY,
        k.x + cos * side * 0.7,
        0.1,
        k.z + sin * side * 0.7,
        k.vx * 0.4 + cos * side * 2.4,
        2.4 + Math.random() * 2.4,
        k.vz * 0.4 + sin * side * 2.4,
      )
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
    if (k.boostTicks > 0 || k.starTicks > 0) {
      const lift = Math.sin(k.pitch)
      const size = k.boostTicks > 0 ? 1 : 0.6
      for (const e of [-0.32, 0.32])
        shells.add(
          SHELL.jet,
          k.x - sin * 1.05 * size + cos * e * size,
          k.y + (0.52 - lift) * size,
          k.z + cos * 1.05 * size + sin * e * size,
          k.yaw,
          0.2 * size,
          0.2 * size,
          1.5 * size,
          k.inWater
            ? '#6ff0ff'
            : k.starTicks > 0
              ? PARTY[Math.floor(t * 12) % 5]
              : '#ff7a1e',
          0.95,
        )
    }
    if (k.starTicks > 0) {
      shells.add(
        SHELL.bubble,
        k.x,
        k.y + 0.75,
        k.z,
        t,
        1.5,
        1.3,
        1.5,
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
        k.x,
        k.y + 0.8,
        k.z,
        0,
        1.65,
        1.5,
        1.65,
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
    t: number,
    decals: Decals,
    shells: Shells,
    karts: GpKart[],
  ) {
    let near = false
    for (const k of karts)
      if (Math.hypot(k.x - p.x, k.z - p.z) < 85) near = true
    if (!near) return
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

  return {
    motes,
    update(
      karts: GpKart[],
      projectiles: GpProjectile[],
      poses: GpHazardPose[],
      events: GpEvent[],
      tick: number,
      t: number,
      dt: number,
      rain: number,
      decals: Decals,
      shells: Shells,
    ) {
      // The engine has already counted past the step that it just finished.
      const now = tick - 1
      if (now < lastTick) {
        // A new race: nothing from the last one may linger.
        lastTick = now - 1
        skids.length = 0
        waves.length = 0
        motes.clear()
      }
      for (const e of events) {
        if (e.tick <= lastTick) continue
        const k = karts.find((o) => o.seat === e.seat)
        if (k) onEvent(e, k)
      }
      lastTick = Math.max(lastTick, now)
      for (const k of karts) {
        shells.owner = k.seat
        onKart(k, dt, t, decals, shells)
      }
      shells.owner = -1
      for (const p of poses) onHazard(p, dt, t, decals, shells, karts)
      for (const p of projectiles) {
        if (!p.live) continue
        if (p.kind === 'jay' && chance(40, dt))
          motes.add(STAR[2], p.x, p.y + 0.5, p.z, 0, 0.4, 0)
        else if (p.kind === 'seeker' && chance(26, dt))
          motes.add(SPARKS[2], p.x, p.y + 0.4, p.z, -p.vx * 0.2, 1, -p.vz * 0.2)
      }
      // Spray hangs where the falls meet the pool.
      const close = karts.some((k) => k.wrapS > 640 && k.wrapS < 880)
      if (close && chance(caps.phone ? 5 : 13, dt)) {
        const p = track.samples[pool.i + Math.round((Math.random() - 0.5) * 18)]
        const lat = -reach(p, -1) + 1.4 + Math.random() * 3
        motes.add(
          MIST,
          p.x - p.nx * lat,
          0.6 + Math.random(),
          p.z - p.nz * lat,
          p.nx * -2.4,
          1.8,
          p.nz * -2.4,
        )
      }
      for (const d of track.updrafts) {
        if (!close || !chance(9, dt)) continue
        const p = track.samples[Math.round(d.s / 2)]
        const a = Math.random() * 7
        const r = d.radius * 0.7
        motes.add(
          WIND,
          p.x - p.nx * d.lateral + Math.cos(a) * r,
          1 + Math.random() * Math.min(18, ceilingAt(track, d.s)),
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
      for (const s of skids) {
        if (s.life <= 0) continue
        s.life -= dt
        const cos = Math.cos(s.yaw)
        const sin = Math.sin(s.yaw)
        for (const e of [-0.72, 0.72])
          decals.add(
            DECAL.skid,
            s.x + cos * e - sin * 0.6,
            s.y + 0.03,
            s.z + sin * e + cos * 0.6,
            s.yaw,
            0.15,
            0.42,
            0,
            0,
            Math.min(0.55, s.life * 0.4),
          )
      }
      motes.update(dt, rain)
    },
  }
}
