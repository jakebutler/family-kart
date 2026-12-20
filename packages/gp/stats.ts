import { DEFAULT_TUNE } from './tune'
import type { GpClass, GpStats } from './types'

// Relative chassis sizes used by the render rigs and solid-wall clearance.
export const KART_SCALE = [1, 0.9, 1.14, 0.98] as const

export type KartBars = {
  seat: number
  driver: string
  kart: string
  speed: number
  accel: number
  weight: number
  handling: number
  grip: number
  mt: number
  offroad: number
  glide: number
  driftType: 'out' | 'in'
}

export const STAT_BARS: readonly KartBars[] = [
  {
    seat: 0,
    driver: 'Blaze',
    kart: 'Comet GT',
    speed: 4,
    accel: 3,
    weight: 3,
    handling: 4,
    grip: 3,
    mt: 4,
    offroad: 3,
    glide: 3,
    driftType: 'out',
  },
  {
    seat: 1,
    driver: 'Skye',
    kart: 'Twin Jet',
    speed: 5,
    accel: 3,
    weight: 2,
    handling: 5,
    grip: 3,
    mt: 3,
    offroad: 2,
    glide: 5,
    driftType: 'in',
  },
  {
    seat: 2,
    driver: 'Bruno',
    kart: 'Rock Hopper',
    speed: 3,
    accel: 2,
    weight: 5,
    handling: 2,
    grip: 4,
    mt: 3,
    offroad: 5,
    glide: 2,
    driftType: 'out',
  },
  {
    seat: 3,
    driver: 'Moss',
    kart: 'Leaf Rocket',
    speed: 3,
    accel: 5,
    weight: 3,
    handling: 4,
    grip: 4,
    mt: 5,
    offroad: 4,
    glide: 4,
    driftType: 'out',
  },
]

export type ClassScale = { vmax: number; grip: number; accel: number }

function clampStat(stat: number) {
  if (stat < 1) return 1
  if (stat > 5) return 5
  return stat
}

function map135(stat: number, a: number, b: number, c: number) {
  const s = clampStat(stat)
  if (s <= 3) return a + ((b - a) * (s - 1)) / 2
  return b + ((c - b) * (s - 3)) / 2
}

export function classScale(klass: GpClass, tune = DEFAULT_TUNE): ClassScale {
  if (klass === 'picnic')
    return {
      vmax: tune.classPicnicVmax,
      grip: tune.classPicnicGrip,
      accel: tune.classPicnicAccel,
    }
  if (klass === 'rally')
    return {
      vmax: tune.classRallyVmax,
      grip: tune.classRallyGrip,
      accel: tune.classRallyAccel,
    }
  if (klass === 'dash')
    return {
      vmax: tune.classDashVmax,
      grip: tune.classDashGrip,
      accel: tune.classDashAccel,
    }
  return {
    vmax: tune.classGpVmax,
    grip: tune.classGpGrip,
    accel: tune.classGpAccel,
  }
}

export function statsFor(
  seat: number,
  klass: GpClass = 'gp',
  tune = DEFAULT_TUNE,
): GpStats {
  const i = ((seat % 4) + 4) % 4
  const bars = STAT_BARS[i]
  const scale = classScale(klass, tune)
  return {
    speed: map135(bars.speed, tune.vmax1, tune.vmax3, tune.vmax5) * scale.vmax,
    accel:
      map135(bars.accel, tune.accelTime1, tune.accelTime3, tune.accelTime5) /
      scale.accel,
    mass: map135(bars.weight, 0.78, 1, 1.28),
    turnRate: map135(bars.handling, 1.55, tune.turnRatePeak, 2.15),
    grip: map135(bars.grip, 8, tune.gripRoad, 14) * scale.grip,
    mt: 1.12 - 0.06 * bars.mt,
    offroad: map135(bars.offroad, 0.4, tune.offroadGrass, 0.64),
    glide: map135(bars.glide, 0.88, tune.glideSink, 1.12),
    driftType: bars.driftType,
  }
}
