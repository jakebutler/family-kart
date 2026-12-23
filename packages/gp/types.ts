export type GpSurface = 'road' | 'dirt' | 'grass' | 'ice' | 'water' | 'boost'
export type GpWall = 'none' | 'rail' | 'cliff' | 'fall'
export type GpZoneFlag =
  | 'ramp'
  | 'glide'
  | 'water'
  | 'fall'
  | 'pad'
  | 'updraft'
  | 'ring'
  | 'shortcut'
  | 'photo'

export const GP_ZONE = {
  ramp: 1,
  glide: 2,
  water: 4,
  fall: 8,
  pad: 16,
  updraft: 32,
  ring: 64,
  shortcut: 128,
  photo: 256,
} as const

export type GpSample = {
  i: number
  s: number
  x: number
  y: number
  z: number
  tx: number
  ty: number
  tz: number
  nx: number
  ny: number
  nz: number
  yaw: number
  pitch: number
  bank: number
  leftW: number
  rightW: number
  leftShoulder: number
  rightShoulder: number
  surface: GpSurface
  wallL: GpWall
  wallR: GpWall
  zones: number
  level: number
  line: number
}

export type GpGlideLaunch = { s: number; vy: number }
export type GpUpdraft = {
  s: number
  lateral: number
  radius: number
  lift: number
}
export type GpBoostRing = {
  s: number
  lateral: number
  y: number
  radius: number
}
export type GpBoostPad = {
  s: number
  lateral: number
  halfW: number
  halfL: number
}
export type GpWaterVolume = {
  s0: number
  s1: number
  yMin: number
  yMax: number
}
export type GpFallZone = { s0: number; s1: number; drop: number }
/** `y` is an absolute height for pickups that float in the air or water. */
export type GpBoxRow = { id: number; s: number; lanes: number[]; y?: number }
export type GpCoin = { id: number; s: number; lateral: number; y?: number }
/** Launches a kart off its far end. `lat0`..`lat1` limit it to one lane. */
export type GpRamp = {
  s: number
  length: number
  vy: number
  lat0?: number
  lat1?: number
}

/** A raised lane beside the road. `rise` is [station, metres above the road]. */
export type GpDeck = {
  s0: number
  s1: number
  lat0: number
  lat1: number
  rise: [number, number][]
  /** Keep a kart on top from sliding off the sides. */
  rail: boolean
}
/** A solid that splits the course. `top` is absolute; without it, no way over. */
export type GpBlock = {
  s0: number
  s1: number
  lat0: number
  lat1: number
  top?: number
  look: 'cedar' | 'rock' | 'mill'
}
/** A tube of fast water. */
export type GpCurrent = {
  s0: number
  s1: number
  lateral: number
  y: number
  radius: number
}
/** Invisible flight limits. `ceil` is [station, absolute metres]. */
export type GpAirspace = {
  s0: number
  s1: number
  ceil: [number, number][]
}
/** Named stretches. Drivers, cameras and scenery read these, not stations. */
export type GpSection = { key: string; name: string; s0: number; s1: number }
export type GpCheckpoint = { s: number; kind: 'arm' | 'split' | 'lap' }
export type GpRespawn = { s: number; lateral: number; yaw: number }
export type GpHazardDef = {
  id: number
  kind:
    | 'train'
    | 'log'
    | 'elk'
    | 'bigfoot'
    | 'salmon'
    | 'curtain'
    | 'pinecone'
    | 'eagle'
    | 'ranger'
    | 'flume'
    | 'drone'
    | 'saw'
    | 'whirl'
    | 'stomp'
    | 'geyser'
  s: number
  periodTicks: number
  a: number
  b: number
  c: number
}

export type GpIntroShot = {
  s: number
  camX: number
  camY: number
  camZ: number
  lookX: number
  lookY: number
  lookZ: number
}

export type GpPin = {
  x: number
  y: number
  z: number
  leftW: number
  rightW: number
  leftShoulder: number
  rightShoulder: number
  bank: number
  surface: GpSurface
  wallL: GpWall
  wallR: GpWall
  zones: number
  level: number
  line?: number
}

export type GpCourse = {
  key: string
  name: string
  lapLength: number
  laps: number
  pins: GpPin[]
  ramps: GpRamp[]
  glide: GpGlideLaunch[]
  updrafts: GpUpdraft[]
  rings: GpBoostRing[]
  pads: GpBoostPad[]
  water: GpWaterVolume[]
  falls: GpFallZone[]
  boxes: GpBoxRow[]
  coins: GpCoin[]
  checkpoints: GpCheckpoint[]
  respawns: GpRespawn[]
  hazards: GpHazardDef[]
  decks: GpDeck[]
  blocks: GpBlock[]
  currents: GpCurrent[]
  air: GpAirspace[]
  sections: GpSection[]
  introShots: GpIntroShot[]
}

export type GpTrack = {
  key: string
  name: string
  lapLength: number
  laps: number
  samples: GpSample[]
  ramps: GpRamp[]
  glide: GpGlideLaunch[]
  updrafts: GpUpdraft[]
  rings: GpBoostRing[]
  pads: GpBoostPad[]
  water: GpWaterVolume[]
  falls: GpFallZone[]
  boxes: GpBoxRow[]
  coins: GpCoin[]
  checkpoints: GpCheckpoint[]
  respawns: GpRespawn[]
  hazards: GpHazardDef[]
  decks: GpDeck[]
  blocks: GpBlock[]
  currents: GpCurrent[]
  air: GpAirspace[]
  sections: GpSection[]
  introShots: GpIntroShot[]
  hash: string
}

export type GpHit = {
  i: number
  s: number
  lateral: number
  y: number
  dist: number
  level: number
  sample: GpSample
}

export type GpMode =
  | 'ground'
  | 'air'
  | 'glide'
  | 'spin'
  | 'squash'
  | 'rescue'
  | 'bullet'
  | 'leap'
  | 'swim'
export type GpItemId =
  'peel' | 'seeker' | 'mushroom' | 'bubble' | 'horn' | 'jay' | 'star' | 'salmon'
export type GpClass = 'picnic' | 'rally' | 'gp' | 'dash'
export type GpFlow = 'flyover' | 'sting' | 'countdown' | 'race' | 'finish'

export type GpKart = {
  seat: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
  yawRate: number
  pitch: number
  roll: number
  mode: GpMode
  inWater: boolean
  surface: GpSurface
  groundedTicks: number
  airTicks: number
  hopTicks: number
  hopVy: number
  boostTicks: number
  boostMul: number
  boostSrc: number
  trickPending: boolean
  trickKind: number
  coins: number
  item: GpItemId | null
  trail: boolean
  rouletteTicks: number
  starTicks: number
  shockTicks: number
  invulnTicks: number
  lap: number
  wrapS: number
  projI: number
  lastSafeS: number
  lastSafeX: number
  lastSafeYaw: number
  lastSafeI: number
  rescueTicks: number
  slipTicks: number
  rocket: 0 | 1 | 2 | 3
  gasOn3: number
  gasFirstAfter2: number
  wrongWayTicks: number
  stats: GpStats
  cloakTicks?: number
  leapTicks?: number
  hopCool?: number
  launched?: number
  ringMask?: number
  rescueAge?: number
  wallPin?: number
  offWrong?: number
  slipHold?: number
  spinLeft?: number
  squashLeft?: number
  prevS?: number
  armed?: number
  rescueX?: number
  rescueY?: number
  rescueZ?: number
  hitLevel?: number
  pickups?: number
  prevUse?: number
  prevHold?: number
  starWas?: number
  steerSmooth?: number
  pitchSmooth?: number
  bubbleTicks?: number
  airBest?: number
  rollTicks?: number
  rollDir?: number
  /** The braking bend being driven, or -1. */
  corner?: number
  /** 0 not braked yet, 1 braked and clean so far, 2 spoiled. */
  cornerRun?: number
  /** Counts down while a kart that came in too fast gathers itself. */
  wideTicks?: number
  /** Tires are locked up or sliding wide. */
  skid?: boolean
}

export type GpStats = {
  speed: number
  accel: number
  mass: number
  turnRate: number
  grip: number
  /** Lower holds the boost out of a bend for longer. */
  exit: number
  offroad: number
  glide: number
}

export type GpProjectile = {
  id: number
  kind: 'seeker' | 'jay' | 'peel'
  owner: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  yaw: number
  /** Last road sample, so that each step searches only nearby road. */
  i?: number
  age: number
  bounce: number
  target: number
  live: boolean
}

export type GpEventKind =
  | 'hop'
  | 'land'
  | 'trick'
  | 'trickLand'
  | 'pad'
  | 'slipCharge'
  | 'slipFire'
  | 'rocket'
  | 'burnout'
  | 'wall'
  | 'scrape'
  | 'bump'
  | 'coin'
  | 'box'
  | 'roulette'
  | 'rouletteStop'
  | 'itemFire'
  | 'explode'
  | 'horn'
  | 'starOn'
  | 'starOff'
  | 'jay'
  | 'rescue'
  | 'wrongWay'
  | 'lap'
  | 'finalLap'
  | 'spin'
  | 'squash'
  | 'waterIn'
  | 'waterOut'
  | 'glideOn'
  | 'glideOff'
  | 'fall'
  | 'finish'
  | 'cloakOn'
  | 'cloakOff'
  | 'stomp'
  | 'leap'
  | 'snatch'
  | 'weather'
  | 'bark'
  | 'crash'
  | 'ring'
  | 'breach'
  | 'pop'
  | 'current'
  | 'clear'
  | 'corner'
  | 'wide'
  | 'struck'

export type GpEvent = {
  tick: number
  kind: GpEventKind
  seat: number
  a: number
  b: number
}

export type GpBoxState = { id: number; cool: number }
export type GpCoinState = { id: number; cool: number }

export type GpTune = {
  classPicnicVmax: number
  classRallyVmax: number
  classGpVmax: number
  classDashVmax: number
  classPicnicGrip: number
  classRallyGrip: number
  classGpGrip: number
  classDashGrip: number
  classPicnicAccel: number
  classRallyAccel: number
  classGpAccel: number
  classDashAccel: number
  vmax1: number
  vmax3: number
  vmax5: number
  accelTime1: number
  accelTime3: number
  accelTime5: number
  accelCurve: number
  brakeDecel: number
  reverseMax: number
  dragRoad: number
  gripRoad: number
  gripDirt: number
  gripGrass: number
  gripIce: number
  turnRatePeak: number
  turnRateFloor: number
  turnRatePeakSpeed: number
  yawEase: number
  offroadGrass: number
  offroadDirt: number
  cornerGripStandard: number
  cornerGripExpert: number
  wideTicks: number
  cornerBoostSec: number
  cornerBoostMul: number
  hopVy: number
  gravity: number
  airSteer: number
  trickBoostSec: number
  trickBoostMul: number
  rampVy: number
  glideVy: number
  glideGravity: number
  glideSink: number
  glideClimb: number
  glideDive: number
  glideSteer: number
  ringBoostSec: number
  ringBoostMul: number
  updraftLift: number
  waterGravity: number
  waterVmax: number
  waterAccel: number
  waterGrip: number
  waterHop: number
  wallRestitution: number
  wallSpeedLoss: number
  fallDrop: number
  kartRadius: number
  slipstreamTicks: number
  slipBoostSec: number
  slipBoostMul: number
  rocketPerfectTicks: number
  rocketPerfectSec: number
  rocketGoodSec: number
  padBoostSec: number
  padBoostMul: number
  spinSec: number
  rouletteTicks: number
  rouletteStopAfter: number
  boxRespawn: number
  coinRespawn: number
  shellSeekerSpeed: number
  shellJaySpeed: number
  starTicks: number
  starVmax: number
  coinVmaxEach: number
  coinAccelEach: number
  mushroomSec: number
  mushroomMul: number
  bubbleTicks: number
  billTicks: number
  billMul: number
  lookAheadBase: number
  lookAheadSpeed: number
  camDistBase: number
  camDistSpeed: number
  camHeight: number
  camLookAhead: number
  camFovBase: number
  camFovSpeed: number
  camFovBoost: number
  camFovStar: number
  camYawLag: number
  camLandDip: number
  camShakeSec: number
  camGlideHeight: number
  camGlideDist: number
  camWaterHz: number
  flyoverSec: number
  rescueTicks: number
  countdownTicks: number
  wrongWayTicks: number
  speedLines: number
  cameraShake: number
  calmCamera: number
  smartSteerYaw: number
  wallSoftMul: number
  rescueFastMul: number
  spinPicnicSec: number
  spinRallySec: number
  jayRepeatSec: number
  draftGapSec: number
  draftBoostSec: number
  draftBoostMul: number
  gapPicnicSec: number
  gapRallySec: number
  cloakTicks: number
  stompRadius: number
  salmonLeapTicks: number
  logRollLife: number
  fakePicnicWeight: number
  glidePopVy: number
  glidePopTicks: number
  flyRate: number
  flyEdge: number
  swimRise: number
  swimDive: number
  swimTurn: number
  currentPush: number
  breachVy: number
  hornRadius: number
  roadFollow: number
  helpSteer: number
  counterSteer: number
  waterExitVy: number
  waterSurface: number
  camWaterBlend: number
  steerRampIn: number
  steerRampOut: number
  steerRampAnalog: number
  steerSpeedFalloff: number
  wallSlideKeep: number
  wallAlign: number
  hazardKnock: number
  camGlideFov: number
  camGlideBlend: number
  camWaterHeight: number
}

export type GpState = {
  v: 1
  key: 'falls'
  trackHash: string
  tune: GpTune
  tuneHash: string
  liveTune: boolean
  flow: GpFlow
  flowTick: number
  countdownTick: number
  lapLength: number
  laps: number
  klass: GpClass
  karts: GpKart[]
  projectiles: GpProjectile[]
  nextProjId: number
  boxes: GpBoxState[]
  coins: GpCoinState[]
  /** This step only. */
  events: GpEvent[]
  /** The last few steps, for a renderer that draws less often. Not hashed. */
  recent?: GpEvent[]
  eventCap: 64
  leaderLap: number
  finished: number
  hazards?: boolean
  assists?: boolean[]
  autoGas?: boolean[]
  /** How hard bends are: 0 Family, 1 Standard, 2 Expert. */
  cornering?: 0 | 1 | 2
  autoItem?: boolean[]
  wallSoft?: boolean[]
  rescueFast?: boolean[]
  seatClass?: GpClass[]
  school?: boolean
  jayTick?: number
}

export type GpInit = {
  klass: GpClass
  laps: number
  hazards: boolean
  tune: GpTune
  liveTune: boolean
  assists: boolean[]
  autoGas: boolean[]
  /** How hard bends are: 0 Family, 1 Standard, 2 Expert. */
  cornering?: 0 | 1 | 2
  autoItem?: boolean[]
  wallSoft?: boolean[]
  rescueFast?: boolean[]
  seatClass?: GpClass[]
  school?: boolean
  parts?: { body: number; wheels: number; glider: number }[]
}

export type GpViewKart = [
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  roll: number,
  mode: number,
  v: number,
  lap: number,
  wrapS: number,
  flags: number,
  item: number,
  coins: number,
  yawRate?: number,
]

export type GpViewProj = [
  id: number,
  kind: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
]

export type GpView = {
  t: 'gpview'
  klass?: GpClass
  hazards?: boolean
  tick: number
  flow: number
  karts: GpViewKart[]
  proj: GpViewProj[]
  boxes: number
  coins: number
  coinChunks?: number[]
  events: [kind: number, seat: number, a: number, b?: number, age?: number][]
}

export type GpViewMsg = {
  t: 'view'
  epoch: number
  race: {
    seed: number
    tick: number
    done: boolean
    deadline: number
    views?: number[]
    cpu?: number[]
    karts: {
      seat: number
      s: number
      x: number
      v: number
      turn: number
      next: number
      finish: number | null
      retired: boolean
      resets: number
    }[]
    gpView: GpView
  } | null
}

export type GpHazardPose = {
  /** Train centre along the rails relative to the protected crossing. */
  trainOffset?: number
  gateClosure?: number
  id: number
  kind: GpHazardDef['kind']
  x: number
  y: number
  z: number
  yaw: number
  active: boolean
  cue: boolean
  phase: number
  radius: number
  halfLength: number
  /** Station and offset from the centreline. */
  s: number
  lateral: number
  /** Sideways speed in metres per second while it crosses the road. */
  vLat: number
  /** Metres above `y` that the body still blocks. */
  height: number
  /** A well-timed hop clears it. */
  hop: boolean
}

export const GP_MODES = [
  'ground',
  'air',
  'glide',
  'spin',
  'squash',
  'rescue',
  'bullet',
  'leap',
  'swim',
] as const
export const GP_ITEMS = [
  'peel',
  'seeker',
  'mushroom',
  'bubble',
  'horn',
  'jay',
  'star',
  'salmon',
] as const
export const GP_PROJ_KINDS = ['seeker', 'jay', 'peel'] as const
export const GP_EVENT_KINDS = [
  'hop',
  'land',
  'trick',
  'trickLand',
  'pad',
  'slipCharge',
  'slipFire',
  'rocket',
  'burnout',
  'wall',
  'scrape',
  'bump',
  'coin',
  'box',
  'roulette',
  'rouletteStop',
  'itemFire',
  'explode',
  'horn',
  'starOn',
  'starOff',
  'jay',
  'rescue',
  'wrongWay',
  'lap',
  'finalLap',
  'spin',
  'squash',
  'waterIn',
  'waterOut',
  'glideOn',
  'glideOff',
  'fall',
  'finish',
  'cloakOn',
  'cloakOff',
  'stomp',
  'leap',
  'snatch',
  'weather',
  'bark',
  'crash',
  'ring',
  'breach',
  'pop',
  'current',
  'clear',
  'corner',
  'wide',
  'struck',
] as const
export const GP_FLOWS = [
  'flyover',
  'sting',
  'countdown',
  'race',
  'finish',
] as const
export const GP_CLASSES = ['picnic', 'rally', 'gp', 'dash'] as const

type AssertEq<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never
type _GpModeMatch = AssertEq<GpMode, (typeof GP_MODES)[number]>
type _GpItemMatch = AssertEq<GpItemId, (typeof GP_ITEMS)[number]>
type _GpProjMatch = AssertEq<
  GpProjectile['kind'],
  (typeof GP_PROJ_KINDS)[number]
>
type _GpEventMatch = AssertEq<GpEventKind, (typeof GP_EVENT_KINDS)[number]>
type _GpFlowMatch = AssertEq<GpFlow, (typeof GP_FLOWS)[number]>
type _GpClassMatch = AssertEq<GpClass, (typeof GP_CLASSES)[number]>
type _GpEnumMatch = [
  _GpModeMatch,
  _GpItemMatch,
  _GpProjMatch,
  _GpEventMatch,
  _GpFlowMatch,
  _GpClassMatch,
]
true as _GpEnumMatch[number]
