import { DEFAULT_TUNE } from './tune'
import type { GpClass, GpStats } from './types'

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

export function classScale(klass: GpClass): ClassScale {
  if (klass === 'picnic')
    return {
      vmax: DEFAULT_TUNE.classPicnicVmax,
      grip: DEFAULT_TUNE.classPicnicGrip,
      accel: DEFAULT_TUNE.classPicnicAccel,
    }
  if (klass === 'rally')
    return {
      vmax: DEFAULT_TUNE.classRallyVmax,
      grip: DEFAULT_TUNE.classRallyGrip,
      accel: DEFAULT_TUNE.classRallyAccel,
    }
  if (klass === 'dash')
    return {
      vmax: DEFAULT_TUNE.classDashVmax,
      grip: DEFAULT_TUNE.classDashGrip,
      accel: DEFAULT_TUNE.classDashAccel,
    }
  return {
    vmax: DEFAULT_TUNE.classGpVmax,
    grip: DEFAULT_TUNE.classGpGrip,
    accel: DEFAULT_TUNE.classGpAccel,
  }
}

export function statsFor(seat: number, klass: GpClass = 'gp'): GpStats {
  const i = ((seat % 4) + 4) % 4
  const bars = STAT_BARS[i]
  const scale = classScale(klass)
  return {
    speed:
      map135(
        bars.speed,
        DEFAULT_TUNE.vmax1,
        DEFAULT_TUNE.vmax3,
        DEFAULT_TUNE.vmax5,
      ) * scale.vmax,
    accel:
      map135(
        bars.accel,
        DEFAULT_TUNE.accelTime1,
        DEFAULT_TUNE.accelTime3,
        DEFAULT_TUNE.accelTime5,
      ) / scale.accel,
    mass: map135(bars.weight, 0.78, 1, 1.28),
    turnRate: map135(bars.handling, 1.55, DEFAULT_TUNE.turnRatePeak, 2.15),
    grip: map135(bars.grip, 8, DEFAULT_TUNE.gripRoad, 14) * scale.grip,
    mt: 1.12 - 0.06 * bars.mt,
    offroad: map135(bars.offroad, 0.4, DEFAULT_TUNE.offroadGrass, 0.64),
    glide: map135(bars.glide, 0.88, DEFAULT_TUNE.glideSink, 1.12),
    driftType: bars.driftType,
  }
}
