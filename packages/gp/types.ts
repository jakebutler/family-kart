import type { GpFlat, GpRide } from './rides/types'
import type { GpSmall } from './rides/small'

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
  /**
   * In a trough: metres that the left and right edge stand above the road's
   * plane, and half the width of its flat floor.
   */
  lipL?: number
  lipR?: number
  flat?: number
  /** Mag road: radius of its round cross-section, negative on the outside. */
  pipe?: number
  /** Mag road: `n` and `t` say which way is up, not the horizon. */
  mag?: boolean
}

/** `lat0`..`lat1` limit the launch to one lane. */
export type GpGlideLaunch = {
  s: number
  vy: number
  lat0?: number
  lat1?: number
}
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
  /** First and last lap that has it, counted by the race leader. */
  lap0?: number
  lap1?: number
}
export type GpBoostPad = {
  s: number
  lateral: number
  halfW: number
  halfL: number
  lap0?: number
  lap1?: number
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
  /** Which model the course's view draws. */
  look: string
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
/** A light box that bursts when a kart runs into it. */
export type GpCrate = {
  id: number
  s: number
  lateral: number
  /** Half its width. */
  r?: number
  tall?: number
  /** Holds a coin. */
  coin?: boolean
  /** Ticks until a new one stands there. */
  back?: number
  look?: string
  lap0?: number
  lap1?: number
}
/** A ball that karts push, bump and shoot. See loose.ts. */
export type GpLoose = {
  id: number
  s: number
  lateral: number
  /** Radius, 1.1 as it comes. */
  r?: number
  /** 1 as it comes. Heavier ones fly less far. */
  mass?: number
  /** How high a shot lifts it. 1 as it comes, 0 keeps it on the ground. */
  loft?: number
  /** Ends of the stretch that it never leaves. */
  s0?: number
  s1?: number
  look?: string
  lap0?: number
  lap1?: number
}
/** A line that balls roll over for a goal. */
export type GpGoal = {
  id: number
  s: number
  lateral: number
  /** Metres between the posts, and up to the bar. */
  wide: number
  tall?: number
  /** 1 for balls that travel along the lap, -1 for the other way. */
  dir?: 1 | -1
  /** Which balls count, by their number. All of them if left out. */
  balls?: number[]
  /** Somebody who tries to stop them, and how fast, in metres per second. */
  keeper?: string
  pace?: number
  /** Seconds of boost and coins for the scorer: 1.6 and 3 as they come. */
  boost?: number
  coins?: number
  look?: string
  lap0?: number
  lap1?: number
}
/** Named stretches. Drivers, cameras and scenery read these, not stations. */
export type GpSection = { key: string; name: string; s0: number; s1: number }
export type GpCheckpoint = { s: number; kind: 'arm' | 'split' | 'lap' }
export type GpRespawn = { s: number; lateral: number; yaw: number }

/** What touching a hazard does. All but `spin` keep a kart rolling. */
export type GpHazardFx =
  | 'none'
  | 'spin'
  | 'bump'
  | 'slow'
  | 'launch'
  | 'push'
  | 'snatch'
  | 'flip'
  | 'kick'

/** Hazards that any course can use. They read the named fields. */
export type GpMobKind =
  | 'cross'
  | 'roll'
  | 'patrol'
  | 'wind'
  | 'spinner'
  | 'drop'
  | 'spring'
  | 'escort'
  | 'swoop'
  | 'swim'
  | 'zone'
  | 'flipper'
  | 'bumper'

/**
 * Named fields of a hazard. Distances are metres, times are seconds, speeds
 * are metres per second and laterals are positive to the right. `MOB` in
 * mobs.ts has the defaults and says what each kind does.
 */
export type GpHazardFields = {
  /** Which model the course's view draws. Copied to the pose. */
  look?: string
  /** Told to a driver who makes a stunt of it, such as "Home run!" */
  cheer?: string
  /** Told to a driver who runs into it, such as "Squeezed!" */
  ouch?: string
  /** First and last lap that has it, counted by the race leader. */
  lap0?: number
  lap1?: number
  /** What a touch does, instead of the usual for its kind. */
  fx?: GpHazardFx
  /** Launch speed up, push speed, or an escort's boost multiplier. */
  power?: number
  /** Seconds of warning before it turns live. */
  warn?: number
  /** Seconds that it stays live, where its speed does not settle that. */
  run?: number
  /** Seconds by which this one runs behind others of the same period. */
  delay?: number
  speed?: number
  /** Far end of a journey along the road or of a stretch. May be behind `s`. */
  s1?: number
  lat?: number
  /** Side it comes from, or way it turns: -1 left, 1 right, 0 in turns. */
  side?: number
  /** Width of a patrol, a stretch or a dive, or of the random spread. */
  wide?: number
  /** One of these laterals is drawn for each cycle. */
  lanes?: number[]
  /** Metres that a rolling body swings to either side. */
  weave?: number
  /** Radius of the body. */
  r?: number
  /** Length of the whole body, nose to tail. */
  len?: number
  /** Height that the body blocks. */
  tall?: number
  /** Absolute height of the underside, for sea and air. */
  y?: number
  /** Height of the underside above the road, where `y` is not given. */
  up?: number
  /** Height above the road and lateral by station, for an escort. */
  path?: [s: number, up: number][]
  sway?: [s: number, lateral: number][]
  /** Metres that a rolling body bounces. */
  bounce?: number
  /** Metres around an escort in which a kart gets the boost. */
  draft?: number
  /** Wind: metres per second that it carries a kart right and forward. */
  across?: number
  along?: number
  /** Stretch of road: how much grip and top speed is left. 1 is normal. */
  grip?: number
  pace?: number
}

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
    | GpMobKind
  s: number
  /** Ticks from one appearance to the next. 1 or less is always there. */
  periodTicks: number
  /** Only the Snoqualmie kinds read these. */
  a: number
  b: number
  c: number
} & GpHazardFields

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
  /** Mag road: which way is up, away from its surface. */
  up?: readonly [x: number, y: number, z: number]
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
  /** Stretches with another way to move. See rides/types.ts. */
  rides?: GpRide[]
  crates?: GpCrate[]
  balls?: GpLoose[]
  goals?: GpGoal[]
  /** Where karts are the size of toys. See rides/small.ts. */
  small?: GpSmall[]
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
  rides?: GpRide[]
  crates?: GpCrate[]
  balls?: GpLoose[]
  goals?: GpGoal[]
  /** Where karts are the size of toys. See rides/small.ts. */
  small?: GpSmall[]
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
  | 'rail'
export type GpItemId =
  | 'peel'
  | 'seeker'
  | 'mushroom'
  | 'bubble'
  | 'horn'
  | 'jay'
  | 'star'
  | 'salmon'
  // Only in balloon battles: rolls on and bounces off walls.
  | 'bouncer'
export type GpClass = 'picnic' | 'rally' | 'gp' | 'dash'
export type GpFlow = 'flyover' | 'sting' | 'countdown' | 'race' | 'finish'

export type GpKart = {
  seat: number
  /** Which set of stats it has. Without one, its seat decides. */
  build?: number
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
  /** What the wind adds to top speed: see together.ts. */
  wind?: number
  /** Ticks for which a salmon still carries this kart. */
  carry?: number
  /** Ticks since this kart turned away from the road, with steering help. */
  astray?: number
  hopCool?: number
  launched?: number
  ringMask?: number
  rescueAge?: number
  wallPin?: number
  offWrong?: number
  /** The furthest this kart has come, and for how long it has not got past it. */
  farS?: number
  lostTicks?: number
  slipHold?: number
  spinLeft?: number
  /** Ticks of the whole spin, which is one turn. */
  spinOf?: number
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
  /** Counts down until the next stunt can pay a boost. */
  stuntTicks?: number
  /** Its place on the flat copy of a mag road. Only there. */
  flat?: GpFlat
  /** The ride that it is on, by its place in the course's list. */
  ride?: number
  /** Ticks since it got on. */
  rideTicks?: number
  /** Free for each ride. A rail keeps the line here. */
  rideN?: number
  /** Free for each ride. A rail: how far through a hop, 0 to 1. */
  rideU?: number
  rideLat?: number
  rideV?: number
  /** In a cannon: ticks flown, and those it has yet to win or lose. */
  rideT?: number
  rideOwe?: number
  /** Its radius for all that it meets, where a ride makes it bigger. */
  girth?: number
  /** The last bumper that it hit, and when. */
  kickedBy?: number
  kickedAt?: number
  /** Which toy-size stretch it is in. */
  small?: number
  /** The hazard that hit it last, and ticks in which that one spares it. */
  sparedBy?: number
  spareTicks?: number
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
  kind: 'seeker' | 'jay' | 'peel' | 'bouncer'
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
  /** Its place on the flat copy of a mag road. Only there. */
  flat?: GpFlat
  /** Hangs on a cable, instead of falling to the road. */
  hang?: boolean
  age: number
  bounce: number
  target: number
  live: boolean
}

/** One loose ball in a race. `y` is its middle. */
export type GpLooseState = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Nearest road sample. */
  i: number
  /** Seat that touched it last, or -1. */
  last: number
  /** Ticks since that touch. */
  age: number
  /** Counts down while it hangs in the net. */
  net: number
  /** Whether it is there on this lap. */
  live: boolean
}
export type GpGoalState = {
  /** Where its keeper stands. */
  lat: number
  /** 1 while the keeper dives, below 0 while it gets up again. */
  dive: number
  /** Goals so far. */
  n: number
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
  | 'stunt'
  // Balloon battles. packages/battle/types.ts says what `a` and `b` are.
  | 'balloon'
  | 'out'
  | 'steal'
  | 'portal'
  | 'flap'
  | 'slide'
  | 'paw'
  | 'jojo'
  | 'shake'
  | 'sudden'
  | 'dark'
  | 'dread'
  | 'ricochet'
  | 'spring'
  | 'enter'
  | 'exit'
  | 'clank'
  | 'swap'
  | 'squeeze'
  | 'bounce'
  | 'smash'
  | 'launch'
  | 'float'
  | 'flipper'
  | 'bumper'
  | 'kick'
  | 'thud'
  | 'save'
  | 'goal'
  | 'post'
  | 'shrink'
  | 'grow'
  | 'debris'
  | 'revenge'
  | 'lastOne'
  | 'prank'
  | 'spare'
  | 'phew'
  | 'lock'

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
  key: string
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
  crates?: GpCoinState[]
  balls?: GpLooseState[]
  goals?: GpGoalState[]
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
  /** The driver's build in each seat: which set of stats. */
  builds?: number[]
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
  // Only while it is on a ride.
  ride?: number,
  rideN?: number,
  rideU?: number,
  rideV?: number,
  rideLat?: number,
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
  boxChunks?: number[]
  coins: number
  coinChunks?: number[]
  crates?: number[]
  /** Loose balls: where each is, or an empty row while it is not there. */
  balls?: ([x: number, y: number, z: number, net: number] | [])[]
  /** Keepers of goals: where they stand, whether they dive, goals so far. */
  goals?: [lat: number, dive: number, n: number][]
  /** The rest of a balloon battle. */
  battle?: import('../battle/codec').BattleView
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
    looks?: number[]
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
  /** Which model to draw, from the course. */
  look?: string
  fx: GpHazardFx
  /** Wind: 0 to 1, how hard it blows now. Otherwise as in the definition. */
  power: number
  /** Progress through the active window and through the warning, 0 to 1. */
  u: number
  warn: number
  /** Radians that it has rolled or turned. */
  turn: number
  /** Where a flipper is fixed: -1 at the left edge, 1 at the right. */
  side?: number
  /** Does it strike when touched, not by the clock? */
  waits?: boolean
  /** Speed along the course in metres per second. */
  vAlong: number
  /** Height of the road below it, for shadows and ground markers. */
  ground: number
  /** Metres around the body in which a kart gets a boost. */
  draft: number
  /** On a mag road: how it leans, with `yaw`, in the order YXZ. */
  pitch?: number
  roll?: number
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
  'rail',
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
  'bouncer',
] as const
export const GP_PROJ_KINDS = ['seeker', 'jay', 'peel', 'bouncer'] as const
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
  'stunt',
  'balloon',
  'out',
  'steal',
  'portal',
  'flap',
  'slide',
  'paw',
  'jojo',
  'shake',
  'sudden',
  'dark',
  'ricochet',
  'spring',
  'enter',
  'exit',
  'clank',
  'swap',
  'squeeze',
  'bounce',
  'smash',
  'launch',
  'float',
  'flipper',
  'bumper',
  'kick',
  'thud',
  'save',
  'goal',
  'post',
  'shrink',
  'grow',
  'debris',
  'revenge',
  'lastOne',
  'prank',
  'spare',
  'phew',
  'lock',
  'dread',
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
