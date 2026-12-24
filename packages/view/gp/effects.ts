import { PARTY, puff, SPRAY, STEAM } from './motes'
import { MOTE, type MoteSpec } from './particles'
import { SHELL } from './shells'
import type { FxKit } from './theme'

/**
 * Effects for whatever a course or an arena thinks up. Call them once a frame
 * from the `fx` of a theme, with the `kit` it was given. `at` is a place, `way`
 * a direction of length one, `power` goes from 0 to 1.
 */

type Kit = Pick<FxKit, 'motes' | 'shells' | 'heat'>
type Spot = { x: number; y: number; z: number }

/** How often something that happens `rate` times a second happens now. */
export const times = (rate: number, dt: number) =>
  Math.floor(rate * dt + Math.random())
const some = (size = 1) => (Math.random() - 0.5) * 2 * size

const HOT: MoteSpec = {
  kind: MOTE.spark,
  color: '#ffb347',
  size: 0.055,
  life: 0.55,
  fall: 14,
  drag: 0.6,
}
const EMBER: MoteSpec = {
  kind: MOTE.ember,
  color: '#ff7a2a',
  size: 0.05,
  life: 1.1,
  fall: 1.5,
  drag: 1.2,
}
const FLASH: MoteSpec = {
  kind: MOTE.glow,
  color: '#ffd08a',
  size: 0.7,
  life: 0.1,
  alpha: 0.55,
}

/** Steel on steel: a fan of sparks that hop along the ground. */
export function grind(
  kit: Kit,
  at: Spot,
  way: Spot,
  power: number,
  dt: number,
) {
  const { motes } = kit
  const v = 5 + 9 * power
  for (let i = times(70 * power, dt); i > 0; i--)
    motes.add(
      HOT,
      at.x + some(0.08),
      at.y,
      at.z + some(0.08),
      -way.x * v * (0.4 + Math.random()) + some(2.2),
      2 + Math.random() * 4.5 * power,
      -way.z * v * (0.4 + Math.random()) + some(2.2),
      0.7 + Math.random() * 0.7,
    )
  for (let i = times(14 * power, dt); i > 0; i--) {
    motes.add(EMBER, at.x, at.y, at.z, -way.x * v * 0.5 + some(), 2, some())
    motes.add(FLASH, at.x, at.y, at.z, 0, 0, 0, 0.6 + Math.random() * 0.7)
  }
}

const JUICE = new Map<string, [MoteSpec, MoteSpec]>()
/** A jet of juice or water, `tall` metres high, that rains back down. */
export function fountain(
  kit: Kit,
  at: Spot,
  { color = '#ff9a2a', tall = 6, wide = 0.6, power = 1 },
  dt: number,
) {
  const { motes } = kit
  let kinds = JUICE.get(color)
  if (!kinds) {
    const drop = { ...SPRAY, color, size: 0.11, life: 1.6, drag: 0.25 }
    const mist = { ...puff(color, 0.5, 0.9, 0.22), grow: 1.4, fall: 3 }
    JUICE.set(color, (kinds = [drop, mist]))
  }
  const fall = kinds[0].fall ?? 11
  const up = Math.sqrt(2 * fall * tall) * 1.08
  for (let i = times(90 * power, dt); i > 0; i--)
    motes.add(
      kinds[0],
      at.x + some(0.1),
      at.y,
      at.z + some(0.1),
      some(wide * 1.6),
      up * (0.82 + Math.random() * 0.22),
      some(wide * 1.6),
      0.8 + Math.random(),
    )
  for (let i = times(14 * power, dt); i > 0; i--)
    motes.add(
      kinds[1],
      at.x,
      at.y + tall * (0.4 + 0.6 * Math.random()),
      at.z,
      some(wide),
      1.5,
      some(wide),
    )
}

/** A round window to somewhere else, `wide` metres to its rim. */
export function portal(
  kit: Kit,
  at: Spot,
  yaw: number,
  o: { color?: string; wide?: number; tall?: number; power?: number },
  dt: number,
) {
  const { color = '#7a5cff', wide = 2.6, power = 1 } = o
  const { tall = wide } = o
  kit.shells.add(
    SHELL.portal,
    at.x,
    at.y,
    at.z,
    yaw,
    wide,
    tall,
    wide,
    color,
    power,
  )
  for (let i = times(26 * power, dt); i > 0; i--) {
    const a = Math.random() * Math.PI * 2
    const x = Math.cos(a) * wide
    // They run round the rim and are drawn in.
    kit.motes.add(
      { ...EMBER, color, fall: 0, life: 0.8, size: 0.06 },
      at.x + Math.cos(yaw) * x,
      at.y + Math.sin(a) * tall,
      at.z + Math.sin(yaw) * x,
      -Math.cos(yaw) * Math.sin(a) * 2.6 - Math.cos(yaw) * x * 0.5,
      Math.cos(a) * 2.6 - Math.sin(a) * tall * 0.5,
      -Math.sin(yaw) * Math.sin(a) * 2.6 - Math.sin(yaw) * x * 0.5,
    )
  }
}

const BLAST: MoteSpec = {
  kind: MOTE.flame,
  color: '#ff8a2a',
  size: 0.42,
  life: 0.38,
  grow: 2.2,
  fall: -0.6,
  drag: 2.4,
}
const TAIL: MoteSpec = {
  ...puff('#e9e6e2', 0.55, 1.6, 0.5),
  grow: 2.4,
  drag: 1.6,
}

/**
 * Exhaust of a rocket that flies along `way`: a long flame with knots of light,
 * fire that breaks off, and smoke unless `vacuum` is set, where the flame is
 * longer and blue.
 */
export function plume(
  kit: Kit,
  at: Spot,
  way: Spot,
  power: number,
  dt: number,
  { color = '#ff8a2a', size = 1, vacuum = false, v = 0 } = {},
) {
  if (power <= 0) return
  const { motes, shells, heat } = kit
  // Shapes point along +z when yaw and lean are 0.
  const yaw = Math.atan2(way.x, -way.z)
  const lean = Math.asin(Math.max(-1, Math.min(1, way.y)))
  const long = (vacuum ? 6.5 : 4.2) * size * (0.4 + 0.6 * power)
  const hue = vacuum ? '#6fa8ff' : color
  const wide = (vacuum ? 0.42 : 0.26) * size
  shells.add(
    SHELL.plume,
    at.x,
    at.y,
    at.z,
    yaw,
    wide,
    wide,
    long,
    hue,
    power,
    lean,
  )
  shells.add(
    SHELL.jet,
    at.x,
    at.y,
    at.z,
    yaw,
    wide * 1.7,
    wide * 1.7,
    long * 0.62,
    color,
    0.7 * power,
    lean,
  )
  const back = v - (vacuum ? 26 : 17) * size
  const put = (q: MoteSpec, far: number, k: number, scale: number) =>
    motes.add(
      q,
      at.x - way.x * far + some(0.1) * size,
      at.y - way.y * far + some(0.1) * size,
      at.z - way.z * far + some(0.1) * size,
      way.x * back * k + some(1.2),
      way.y * back * k + some(1.2),
      way.z * back * k + some(1.2),
      scale * size,
    )
  for (let i = times(70 * power, dt); i > 0; i--)
    put(BLAST, Math.random() * long * 0.5, 0.7, 0.7 + Math.random() * 0.6)
  for (let i = times(60 * power, dt); i > 0; i--)
    put({ ...HOT, fall: vacuum ? 0 : 5 }, long * 0.3, 1, 1)
  if (!vacuum)
    for (let i = times(34 * power, dt); i > 0; i--)
      put(TAIL, long * (0.6 + 0.5 * Math.random()), 0.35, 1)
  heat(
    at.x - way.x * long,
    at.y - way.y * long,
    at.z - way.z * long,
    2.2,
    power,
  )
}

const FLARE: MoteSpec = {
  kind: MOTE.flame,
  color: '#ff5a8a',
  size: 0.5,
  life: 0.32,
  grow: 1.6,
  fall: 0,
  drag: 0.4,
}

/** Burning air round something that falls from the sky along `way`. */
export function plasma(
  kit: Kit,
  at: Spot,
  way: Spot,
  power: number,
  dt: number,
  { color = '#ff5a6a', size = 1, v = 0 } = {},
) {
  if (power <= 0) return
  const { motes, shells, heat } = kit
  const yaw = Math.atan2(way.x, -way.z)
  const lean = Math.asin(Math.max(-1, Math.min(1, way.y)))
  for (const [k, far] of [
    [1, 1.5],
    [1.3, 1.15],
  ])
    shells.add(
      SHELL.plasma,
      at.x + way.x * far * size,
      at.y + way.y * far * size,
      at.z + way.z * far * size,
      yaw,
      1.35 * k * size,
      1.25 * k * size,
      5.5 * k * size,
      k > 1 ? '#8a5cff' : color,
      power * (k > 1 ? 0.45 : 0.9),
      lean,
    )
  for (let i = times(110 * power, dt); i > 0; i--) {
    const a = Math.random() * Math.PI * 2
    const r = (0.8 + 0.5 * Math.random()) * size
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]
    const q = Math.random() < 0.3 ? FLARE : HOT
    motes.add(
      { ...q, fall: 0, color: Math.random() < 0.25 ? '#ffd8a0' : color },
      at.x + Math.cos(yaw) * x + way.x * size,
      at.y + y,
      at.z + Math.sin(yaw) * x + way.z * size,
      way.x * v * 0.35 + Math.cos(yaw) * Math.cos(a) * 3,
      way.y * v * 0.35 + Math.sin(a) * 3,
      way.z * v * 0.35 + Math.sin(yaw) * Math.cos(a) * 3,
      1.2,
    )
  }
  heat(at.x, at.y, at.z, 3.4 * size, power)
}

/** Bits that hang in the air as if nothing had any weight. */
export function floaters(
  kit: Kit,
  at: Spot,
  wide: number,
  dt: number,
  { colors = PARTY as readonly string[], rate = 12, size = 0.07 } = {},
) {
  for (let i = times(rate, dt); i > 0; i--)
    kit.motes.add(
      {
        kind: Math.random() < 0.3 ? MOTE.bubble : MOTE.ember,
        color: colors[Math.floor(Math.random() * colors.length)],
        size,
        life: 5,
        fall: 0,
        drag: 0.05,
        alpha: 0.9,
      },
      at.x + some(wide),
      at.y + some(wide * 0.6),
      at.z + some(wide),
      some(0.4),
      some(0.4),
      some(0.4),
    )
}

/** Spray that the wind tears off the crest of a wave. */
export function spindrift(
  kit: Kit,
  at: Spot,
  way: Spot,
  power: number,
  dt: number,
  wide = 1,
) {
  for (let i = times(40 * power, dt); i > 0; i--) {
    const u = some(wide)
    const x = at.x - way.z * u
    const z = at.z + way.x * u
    const v = 3 + Math.random() * 6 * power
    kit.motes.add(SPRAY, x, at.y, z, way.x * v, 1.5 + 3 * power, way.z * v)
    if (Math.random() < 0.35)
      kit.motes.add(
        { ...STEAM, life: 1.1, alpha: 0.35, fall: 1 },
        x,
        at.y,
        z,
        way.x * v * 0.8,
        1.4,
        way.z * v * 0.8,
      )
  }
}
