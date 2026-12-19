import type { GpTune } from './types'

export type TuneRow = {
  default: number
  min: number
  max: number
  step: number
  group: string
}

const row = (
  def: number,
  min: number,
  max: number,
  step: number,
  group: string,
): TuneRow => ({ default: def, min, max, step, group })

export const TUNE_SPEC: { [K in keyof GpTune]: TuneRow } = {
  classPicnicVmax: row(0.82, 0.7, 0.95, 0.01, 'speed'),
  classRallyVmax: row(0.92, 0.8, 1.05, 0.01, 'speed'),
  classGpVmax: row(1, 0.9, 1.1, 0.01, 'speed'),
  classDashVmax: row(1.18, 1.05, 1.3, 0.01, 'speed'),
  classPicnicGrip: row(1.12, 1, 1.25, 0.01, 'grip'),
  classRallyGrip: row(1.05, 0.95, 1.15, 0.01, 'grip'),
  classGpGrip: row(1, 0.9, 1.1, 0.01, 'grip'),
  classDashGrip: row(0.84, 0.7, 0.95, 0.01, 'grip'),
  classPicnicAccel: row(1.08, 0.95, 1.2, 0.01, 'speed'),
  classRallyAccel: row(1, 0.9, 1.1, 0.01, 'speed'),
  classGpAccel: row(1, 0.9, 1.1, 0.01, 'speed'),
  classDashAccel: row(1.12, 1, 1.25, 0.01, 'speed'),
  vmax1: row(21.2, 18, 24, 0.1, 'speed'),
  vmax3: row(23.4, 20, 27, 0.1, 'speed'),
  vmax5: row(25.2, 22, 29, 0.1, 'speed'),
  accelTime1: row(3.4, 2.6, 4.2, 0.1, 'speed'),
  accelTime3: row(2.6, 2, 3.4, 0.1, 'speed'),
  accelTime5: row(2.1, 1.6, 2.8, 0.1, 'speed'),
  accelCurve: row(0.55, 0.35, 0.8, 0.01, 'speed'),
  brakeDecel: row(26, 22, 32, 0.5, 'speed'),
  reverseMax: row(7, 4, 10, 0.1, 'speed'),
  dragRoad: row(0.0016, 0.0008, 0.003, 0.0001, 'speed'),
  dashBrakeScrub: row(14, 8, 20, 0.5, 'speed'),
  dashBrakeRadius: row(0.12, 0.04, 0.24, 0.01, 'speed'),
  gripRoad: row(11, 7, 16, 0.1, 'grip'),
  gripDirt: row(7, 4, 11, 0.1, 'grip'),
  gripGrass: row(5.5, 3, 9, 0.1, 'grip'),
  gripIce: row(3.2, 1.5, 6, 0.1, 'grip'),
  gripDriftOut: row(2.8, 1.5, 5, 0.1, 'grip'),
  gripDriftIn: row(3.4, 2, 6, 0.1, 'grip'),
  turnRatePeak: row(2.05, 1.4, 2.6, 0.05, 'grip'),
  turnRateFloor: row(1.15, 0.7, 1.6, 0.05, 'grip'),
  turnRatePeakSpeed: row(9.5, 6, 13, 0.1, 'grip'),
  yawEase: row(0.28, 0.16, 0.42, 0.01, 'grip'),
  offroadGrass: row(0.52, 0.35, 0.7, 0.01, 'grip'),
  offroadDirt: row(0.64, 0.45, 0.8, 0.01, 'grip'),
  hopVy: row(4.05, 3.2, 4.8, 0.05, 'hop'),
  gravity: row(26, 22, 32, 0.5, 'hop'),
  driftEnterSteer: row(0.28, 0.18, 0.4, 0.01, 'hop'),
  driftEnterSpeed: row(8.5, 6, 12, 0.1, 'hop'),
  snapTicks: row(7, 4, 12, 1, 'hop'),
  snapYaw: row(1.15, 0.6, 1.8, 0.05, 'hop'),
  snapKickOut: row(1.6, 0.8, 2.4, 0.05, 'hop'),
  snapKickIn: row(0.7, 0.3, 1.2, 0.05, 'hop'),
  chargeIntoMul: row(1.55, 1.2, 2, 0.05, 'hop'),
  chargeCounterMul: row(0.5, 0.25, 0.8, 0.05, 'hop'),
  chargeNeutralMul: row(0.2, 0.05, 0.4, 0.05, 'hop'),
  tierBlue: row(54, 48, 66, 1, 'hop'),
  tierOrange: row(108, 96, 126, 1, 'hop'),
  tierPurple: row(168, 150, 190, 1, 'hop'),
  mtBlueSec: row(0.55, 0.4, 0.8, 0.05, 'hop'),
  mtOrangeSec: row(1.05, 0.8, 1.4, 0.05, 'hop'),
  mtPurpleSec: row(1.65, 1.3, 2.1, 0.05, 'hop'),
  mtBlueMul: row(1.22, 1.1, 1.35, 0.01, 'hop'),
  mtOrangeMul: row(1.28, 1.15, 1.4, 0.01, 'hop'),
  mtPurpleMul: row(1.34, 1.2, 1.5, 0.01, 'hop'),
  hopCooldown: row(4, 2, 8, 1, 'hop'),
  hopBuffer: row(5, 2, 10, 1, 'hop'),
  airSteer: row(0.55, 0.3, 0.8, 0.01, 'air'),
  trickWindow: row(14, 10, 18, 1, 'air'),
  trickBoostSec: row(0.75, 0.45, 1.1, 0.05, 'air'),
  trickBoostMul: row(1.24, 1.1, 1.4, 0.01, 'air'),
  rampVy: row(8, 6.5, 9.5, 0.1, 'air'),
  glideVy: row(9.2, 7, 12, 0.1, 'glide'),
  glideGravity: row(4.2, 2.5, 7, 0.1, 'glide'),
  glideSink: row(1, 0.6, 1.6, 0.05, 'glide'),
  glideClimb: row(1, 0.5, 1.6, 0.05, 'glide'),
  glideDive: row(1, 0.5, 1.6, 0.05, 'glide'),
  glideSteer: row(0.62, 0.4, 0.85, 0.01, 'glide'),
  ringBoostSec: row(0.8, 0.4, 1.4, 0.05, 'glide'),
  ringBoostMul: row(1.2, 1.08, 1.35, 0.01, 'glide'),
  updraftLift: row(3.5, 2, 6, 0.1, 'glide'),
  waterGravity: row(0.42, 0.25, 0.7, 0.01, 'water'),
  waterVmax: row(0.86, 0.7, 1, 0.01, 'water'),
  waterAccel: row(0.78, 0.6, 0.95, 0.01, 'water'),
  waterGrip: row(0.82, 0.6, 1, 0.01, 'water'),
  waterHop: row(0.7, 0.5, 0.9, 0.01, 'water'),
  wallRestitution: row(0.32, 0.15, 0.55, 0.01, 'speed'),
  wallSpeedLoss: row(0.22, 0.1, 0.4, 0.01, 'speed'),
  fallDrop: row(6, 3, 10, 0.5, 'air'),
  kartRadius: row(1.05, 0.8, 1.4, 0.05, 'speed'),
  slipstreamTicks: row(66, 48, 90, 1, 'flow'),
  slipBoostSec: row(1.35, 0.8, 2, 0.05, 'flow'),
  slipBoostMul: row(1.14, 1.06, 1.25, 0.01, 'flow'),
  rocketPerfectTicks: row(10, 6, 16, 1, 'flow'),
  rocketPerfectSec: row(1.15, 0.7, 1.6, 0.05, 'flow'),
  rocketGoodSec: row(0.7, 0.4, 1.1, 0.05, 'flow'),
  padBoostSec: row(0.9, 0.5, 1.4, 0.05, 'speed'),
  padBoostMul: row(1.26, 1.1, 1.4, 0.01, 'speed'),
  spinSec: row(1.05, 0.6, 1.6, 0.05, 'items'),
  rouletteTicks: row(84, 60, 120, 1, 'items'),
  rouletteStopAfter: row(36, 18, 60, 1, 'items'),
  boxRespawn: row(150, 90, 240, 5, 'items'),
  coinRespawn: row(180, 90, 300, 5, 'items'),
  shellBouncerSpeed: row(46, 38, 54, 1, 'items'),
  shellBouncerBack: row(40, 30, 50, 1, 'items'),
  shellSeekerSpeed: row(42, 32, 52, 1, 'items'),
  shellJaySpeed: row(38, 28, 48, 1, 'items'),
  starTicks: row(450, 360, 540, 15, 'items'),
  starVmax: row(1.18, 1.08, 1.3, 0.01, 'items'),
  lightningTicks: row(450, 300, 540, 15, 'items'),
  coinVmaxEach: row(0.0035, 0.002, 0.006, 0.0005, 'items'),
  coinAccelEach: row(0.025, 0.01, 0.05, 0.005, 'items'),
  mushroomSec: row(1, 0.6, 1.5, 0.05, 'items'),
  mushroomMul: row(1.26, 1.1, 1.4, 0.01, 'items'),
  bubbleTicks: row(600, 360, 900, 15, 'items'),
  billTicks: row(210, 120, 300, 5, 'items'),
  billMul: row(1.45, 1.2, 1.7, 0.01, 'items'),
  shrinkScale: row(0.55, 0.4, 0.75, 0.01, 'items'),
  lookAheadBase: row(8, 4, 14, 0.5, 'flow'),
  lookAheadSpeed: row(0.45, 0.2, 0.8, 0.05, 'flow'),
  camDistBase: row(5.35, 4.6, 7.4, 0.05, 'camera'),
  camDistSpeed: row(1.6, 0.8, 2.4, 0.05, 'camera'),
  camHeight: row(2.45, 2.1, 3, 0.05, 'camera'),
  camLookAhead: row(6.8, 5.5, 8.5, 0.1, 'camera'),
  camFovBase: row(60, 56, 66, 1, 'camera'),
  camFovSpeed: row(9, 6, 12, 0.5, 'camera'),
  camFovBoost: row(7, 4, 10, 0.5, 'camera'),
  camFovStar: row(5, 2, 8, 0.5, 'camera'),
  camYawLag: row(0.11, 0.07, 0.16, 0.01, 'camera'),
  camDriftLook: row(0.38, 0.25, 0.5, 0.01, 'camera'),
  camLandDip: row(0.08, 0.02, 0.16, 0.01, 'camera'),
  camShakeSec: row(0.12, 0.04, 0.24, 0.01, 'camera'),
  camGlideHeight: row(2.2, 1.2, 3.4, 0.1, 'camera'),
  camGlideDist: row(1.8, 0.8, 3, 0.1, 'camera'),
  camWaterHz: row(0.6, 0.3, 1.2, 0.05, 'camera'),
  flyoverSec: row(7.5, 4, 12, 0.5, 'flow'),
  rescueTicks: row(146, 110, 180, 1, 'flow'),
  countdownTicks: row(180, 180, 180, 1, 'flow'),
  wrongWayTicks: row(40, 20, 80, 1, 'flow'),
  speedLines: row(1, 0, 1, 1, 'feel'),
  cameraShake: row(1, 0, 1, 1, 'feel'),
  calmCamera: row(0, 0, 1, 1, 'feel'),
  smartSteerYaw: row(0.22, 0.1, 0.35, 0.01, 'feel'),
  wallSoftMul: row(0.64, 0.4, 1, 0.02, 'feel'),
  rescueFastMul: row(0.75, 0.55, 1, 0.05, 'feel'),
  spinPicnicSec: row(0.7, 0.5, 0.9, 0.05, 'items'),
  spinRallySec: row(0.9, 0.7, 1.05, 0.05, 'items'),
  lightningPicnicTicks: row(300, 240, 450, 15, 'items'),
  jayRepeatSec: row(8, 4, 12, 0.5, 'items'),
  draftGapSec: row(8, 5, 12, 0.5, 'flow'),
  draftBoostSec: row(1, 0.6, 1.5, 0.05, 'flow'),
  draftBoostMul: row(1.18, 1.08, 1.3, 0.01, 'flow'),
  gapPicnicSec: row(45, 30, 60, 1, 'flow'),
  gapRallySec: row(55, 40, 75, 1, 'flow'),
  pieSplatTicks: row(42, 21, 90, 1, 'items'),
  pieSplatPicnicTicks: row(21, 12, 42, 1, 'items'),
  cloakTicks: row(240, 120, 480, 15, 'items'),
  stompRadius: row(7.5, 4, 12, 0.5, 'items'),
  salmonLeapTicks: row(69, 45, 120, 1, 'items'),
  logRollLife: row(240, 120, 360, 15, 'items'),
  fakePicnicWeight: row(0, 0, 20, 1, 'items'),
  waterCharge: row(0.9, 0.7, 1, 0.01, 'water'),
}

const KEYS = Object.keys(TUNE_SPEC) as (keyof GpTune)[]

function fill(): GpTune {
  const t = {} as GpTune
  for (const k of KEYS) t[k] = TUNE_SPEC[k].default
  return t
}

export const DEFAULT_TUNE: GpTune = Object.freeze(fill())

export function defaultTune(): GpTune {
  return { ...DEFAULT_TUNE }
}

export function clampTune(tune: Partial<GpTune> | GpTune): GpTune {
  const out = defaultTune()
  for (const k of KEYS) {
    const v = tune[k]
    if (typeof v !== 'number' || !Number.isFinite(v)) continue
    const spec = TUNE_SPEC[k]
    out[k] = Math.min(spec.max, Math.max(spec.min, v))
  }
  return out
}
