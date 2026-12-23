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
  vmax1: row(23.1, 18, 24, 0.1, 'speed'),
  vmax3: row(23.9, 20, 27, 0.1, 'speed'),
  vmax5: row(24.7, 22, 29, 0.1, 'speed'),
  accelTime1: row(3.4, 2.6, 4.2, 0.1, 'speed'),
  accelTime3: row(2.6, 2, 3.4, 0.1, 'speed'),
  accelTime5: row(2.1, 1.6, 2.8, 0.1, 'speed'),
  accelCurve: row(0.55, 0.35, 0.8, 0.01, 'speed'),
  brakeDecel: row(26, 22, 32, 0.5, 'speed'),
  reverseMax: row(7, 4, 10, 0.1, 'speed'),
  dragRoad: row(0.0016, 0.0008, 0.003, 0.0001, 'speed'),
  gripRoad: row(11, 7, 16, 0.1, 'grip'),
  gripDirt: row(7, 4, 11, 0.1, 'grip'),
  gripGrass: row(5.5, 3, 9, 0.1, 'grip'),
  gripIce: row(3.2, 1.5, 6, 0.1, 'grip'),
  turnRatePeak: row(2.05, 1.4, 2.6, 0.05, 'grip'),
  turnRateFloor: row(1.15, 0.7, 1.6, 0.05, 'grip'),
  turnRatePeakSpeed: row(9.5, 6, 13, 0.1, 'grip'),
  yawEase: row(0.28, 0.16, 0.42, 0.01, 'grip'),
  offroadGrass: row(0.52, 0.35, 0.7, 0.01, 'grip'),
  offroadDirt: row(0.64, 0.45, 0.8, 0.01, 'grip'),
  hopVy: row(4.05, 3.2, 4.8, 0.05, 'hop'),
  cornerGripStandard: row(12.5, 7, 16, 0.5, 'corners'),
  cornerGripExpert: row(10.5, 6, 16, 0.5, 'corners'),
  wideTicks: row(95, 0, 150, 5, 'corners'),
  cornerBoostSec: row(1.1, 0.3, 1.4, 0.05, 'corners'),
  cornerBoostMul: row(1.26, 1.05, 1.35, 0.01, 'corners'),
  gravity: row(26, 22, 32, 0.5, 'hop'),
  airSteer: row(0.55, 0.3, 0.8, 0.01, 'air'),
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
  shellSeekerSpeed: row(42, 32, 52, 1, 'items'),
  shellJaySpeed: row(38, 28, 48, 1, 'items'),
  starTicks: row(450, 360, 540, 15, 'items'),
  starVmax: row(1.18, 1.08, 1.3, 0.01, 'items'),
  coinVmaxEach: row(0.0035, 0.002, 0.006, 0.0005, 'items'),
  coinAccelEach: row(0.025, 0.01, 0.05, 0.005, 'items'),
  mushroomSec: row(1, 0.6, 1.5, 0.05, 'items'),
  mushroomMul: row(1.26, 1.1, 1.4, 0.01, 'items'),
  bubbleTicks: row(600, 360, 900, 15, 'items'),
  billTicks: row(210, 120, 300, 5, 'items'),
  billMul: row(1.45, 1.2, 1.7, 0.01, 'items'),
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
  camLandDip: row(0.08, 0.02, 0.16, 0.01, 'camera'),
  camShakeSec: row(0.12, 0.04, 0.24, 0.01, 'camera'),
  camGlideHeight: row(2.2, 1.2, 3.4, 0.1, 'camera'),
  camGlideDist: row(1.8, 0.8, 3, 0.1, 'camera'),
  camWaterHz: row(0.6, 0.3, 1.2, 0.05, 'camera'),
  flyoverSec: row(7.5, 4, 12, 0.5, 'flow'),
  rescueTicks: row(108, 80, 180, 1, 'flow'),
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
  jayRepeatSec: row(8, 4, 12, 0.5, 'items'),
  draftGapSec: row(8, 5, 12, 0.5, 'flow'),
  draftBoostSec: row(1, 0.6, 1.5, 0.05, 'flow'),
  draftBoostMul: row(1.18, 1.08, 1.3, 0.01, 'flow'),
  gapPicnicSec: row(45, 30, 60, 1, 'flow'),
  gapRallySec: row(55, 40, 75, 1, 'flow'),
  cloakTicks: row(240, 120, 480, 15, 'items'),
  stompRadius: row(7.5, 4, 12, 0.5, 'items'),
  salmonLeapTicks: row(69, 45, 120, 1, 'items'),
  logRollLife: row(240, 120, 360, 15, 'items'),
  fakePicnicWeight: row(0, 0, 20, 1, 'items'),
  glidePopVy: row(2.85, 1.6, 4.5, 0.05, 'glide'),
  glidePopTicks: row(14, 8, 22, 1, 'glide'),
  flyRate: row(1, 0.5, 2, 0.05, 'glide'),
  flyEdge: row(1, 0.5, 2, 0.1, 'glide'),
  swimRise: row(6.4, 3, 10, 0.1, 'water'),
  swimDive: row(6.4, 3, 10, 0.1, 'water'),
  swimTurn: row(1, 0.6, 1.5, 0.05, 'water'),
  currentPush: row(1.16, 1, 1.4, 0.02, 'water'),
  breachVy: row(7.4, 4, 11, 0.1, 'water'),
  hornRadius: row(9, 5, 14, 0.5, 'items'),
  roadFollow: row(0.55, 0, 1, 0.05, 'feel'),
  helpSteer: row(0.95, 0.3, 1.2, 0.05, 'feel'),
  counterSteer: row(2, 1, 3, 0.1, 'grip'),
  waterExitVy: row(3.6, 2, 5.5, 0.1, 'water'),
  waterSurface: row(0.18, 0.05, 0.4, 0.01, 'water'),
  camWaterBlend: row(0.4, 0.25, 0.6, 0.05, 'camera'),
  steerRampIn: row(0.16, 0.08, 0.4, 0.01, 'grip'),
  steerRampOut: row(0.34, 0.16, 0.6, 0.01, 'grip'),
  steerRampAnalog: row(0.46, 0.22, 0.8, 0.01, 'grip'),
  steerSpeedFalloff: row(0.52, 0.2, 0.9, 0.01, 'grip'),
  wallSlideKeep: row(0.94, 0.8, 0.99, 0.01, 'speed'),
  wallAlign: row(0.32, 0.1, 0.6, 0.01, 'speed'),
  hazardKnock: row(7.2, 3, 12, 0.1, 'speed'),
  camGlideFov: row(6.5, 3, 10, 0.5, 'camera'),
  camGlideBlend: row(0.28, 0.16, 0.45, 0.02, 'camera'),
  camWaterHeight: row(1.12, 0.7, 1.8, 0.02, 'camera'),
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
