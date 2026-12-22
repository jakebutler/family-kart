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
  | 'acorn'
  | 'peel'
  | 'bouncer'
  | 'triplePeel'
  | 'tripleBouncer'
  | 'seeker'
  | 'tripleSeeker'
  | 'mushroom'
  | 'tripleMushroom'
  | 'bubble'
  | 'horn'
  | 'jay'
  | 'star'
  | 'bolt'
  | 'bill'
  | 'fake'
  | 'salmon'
  | 'pie'
  | 'stomp'
  | 'mist'
  | 'logRoll'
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
  driftOn: boolean
  driftDir: -1 | 0 | 1
  driftType: 'out' | 'in'
  driftCharge: number
  driftTier: 0 | 1 | 2 | 3
  snapTicks: number
  driftAngle: number
  boostTicks: number
  boostMul: number
  boostSrc: number
  trickPending: boolean
  trickKind: number
  trickWindow: number
  coins: number
  item: GpItemId | null
  itemCount: number
  trail: boolean
  rouletteTicks: number
  starTicks: number
  shrinkTicks: number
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
  pieTicks?: number
  leapTicks?: number
  pendingMt?: number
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
  prevDrift?: number
  hopAge?: number
  airBuf?: number
  driftHeldAir?: number
  trickArmed?: number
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
  rollCool?: number
}

export type GpStats = {
  speed: number
  accel: number
  mass: number
  turnRate: number
  grip: number
  mt: number
  offroad: number
  glide: number
  driftType: 'out' | 'in'
}

export type GpProjectile = {
  id: number
  kind:
    | 'bouncer'
    | 'seeker'
    | 'jay'
    | 'peel'
    | 'fake'
    | 'horn'
    | 'pie'
    | 'logRoll'
    | 'stomp'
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
  | 'snap'
  | 'spark'
  | 'tier'
  | 'mt'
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
  | 'bounce'
  | 'explode'
  | 'horn'
  | 'bolt'
  | 'shrink'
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
  | 'pie'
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
  dashBrakeScrub: number
  dashBrakeRadius: number
  gripRoad: number
  gripDirt: number
  gripGrass: number
  gripIce: number
  gripDriftOut: number
  gripDriftIn: number
  turnRatePeak: number
  turnRateFloor: number
  turnRatePeakSpeed: number
  yawEase: number
  offroadGrass: number
  offroadDirt: number
  hopVy: number
  gravity: number
  driftEnterSteer: number
  driftEnterSpeed: number
  snapTicks: number
  snapYaw: number
  snapKickOut: number
  snapKickIn: number
  chargeIntoMul: number
  chargeCounterMul: number
  chargeNeutralMul: number
  tierBlue: number
  tierOrange: number
  tierPurple: number
  mtBlueSec: number
  mtOrangeSec: number
  mtPurpleSec: number
  mtBlueMul: number
  mtOrangeMul: number
  mtPurpleMul: number
  hopCooldown: number
  hopBuffer: number
  airSteer: number
  trickWindow: number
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
  shellBouncerSpeed: number
  shellBouncerBack: number
  shellSeekerSpeed: number
  shellJaySpeed: number
  starTicks: number
  starVmax: number
  lightningTicks: number
  coinVmaxEach: number
  coinAccelEach: number
  mushroomSec: number
  mushroomMul: number
  bubbleTicks: number
  billTicks: number
  billMul: number
  shrinkScale: number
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
  camDriftLook: number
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
  lightningPicnicTicks: number
  jayRepeatSec: number
  draftGapSec: number
  draftBoostSec: number
  draftBoostMul: number
  gapPicnicSec: number
  gapRallySec: number
  pieSplatTicks: number
  pieSplatPicnicTicks: number
  cloakTicks: number
  stompRadius: number
  salmonLeapTicks: number
  logRollLife: number
  fakePicnicWeight: number
  waterCharge: number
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
  events: GpEvent[]
  eventCap: 64
  leaderLap: number
  finished: number
  hazards?: boolean
  assists?: boolean[]
  autoGas?: boolean[]
  driftAssist?: boolean[]
  autoItem?: boolean[]
  wallSoft?: boolean[]
  rescueFast?: boolean[]
  seatClass?: GpClass[]
  school?: boolean
  boltLap?: number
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
  driftAssist?: boolean[]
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
  tier: number,
  driftDir?: -1 | 0 | 1,
  driftAngle?: number,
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
  events: [kind: number, seat: number, a: number][]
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
  'acorn',
  'peel',
  'bouncer',
  'triplePeel',
  'tripleBouncer',
  'seeker',
  'tripleSeeker',
  'mushroom',
  'tripleMushroom',
  'bubble',
  'horn',
  'jay',
  'star',
  'bolt',
  'bill',
  'fake',
  'salmon',
  'pie',
  'stomp',
  'mist',
  'logRoll',
] as const
export const GP_PROJ_KINDS = [
  'bouncer',
  'seeker',
  'jay',
  'peel',
  'fake',
  'horn',
  'pie',
  'logRoll',
  'stomp',
] as const
export const GP_EVENT_KINDS = [
  'hop',
  'land',
  'snap',
  'spark',
  'tier',
  'mt',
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
  'bounce',
  'explode',
  'horn',
  'bolt',
  'shrink',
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
  'pie',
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
