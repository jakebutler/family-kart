import { describe, expect, it } from 'vitest'
import { message } from '../packages/contracts'
import { createRace } from '../packages/sim'
import { gpSample, hashGp, hashTune } from '../packages/gp/hash'
import { clampTune, defaultTune, TUNE_SPEC } from '../packages/gp/tune'
import {
  GP_EVENT_KINDS,
  GP_ITEMS,
  GP_MODES,
  GP_PROJ_KINDS,
  type GpKart,
  type GpState,
} from '../packages/gp/types'

function kart(seat: number, x = 0): GpKart {
  return {
    seat,
    x,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    yawRate: 0,
    pitch: 0,
    roll: 0,
    mode: 'ground',
    inWater: false,
    surface: 'road',
    groundedTicks: 0,
    airTicks: 0,
    hopTicks: 0,
    hopVy: 0,
    boostTicks: 0,
    boostMul: 1,
    boostSrc: 0,
    trickPending: false,
    trickKind: 0,
    coins: 0,
    item: null,
    trail: false,
    rouletteTicks: 0,
    starTicks: 0,
    shockTicks: 0,
    invulnTicks: 0,
    lap: 0,
    wrapS: 0,
    projI: 0,
    lastSafeS: 0,
    lastSafeX: 0,
    lastSafeYaw: 0,
    lastSafeI: 0,
    rescueTicks: 0,
    slipTicks: 0,
    rocket: 0,
    gasOn3: 0,
    gasFirstAfter2: -1,
    wrongWayTicks: 0,
    stats: {
      speed: 23.4,
      accel: 2.6,
      mass: 1,
      turnRate: 2.05,
      grip: 11,
      exit: 1,
      offroad: 0.52,
      glide: 1,
    },
  }
}

function fixture() {
  const race = createRace([0], 1)
  const tune = defaultTune()
  const gp: GpState = {
    v: 1,
    key: 'falls',
    trackHash: 'abc',
    tune,
    tuneHash: hashTune(tune),
    liveTune: false,
    flow: 'race',
    flowTick: 0,
    countdownTick: 180,
    lapLength: 1150,
    laps: 3,
    klass: 'gp',
    karts: [kart(0, 1.25)],
    projectiles: [],
    nextProjId: 1,
    boxes: [{ id: 0, cool: 0 }],
    coins: [{ id: 0, cool: 0 }],
    events: [],
    eventCap: 64,
    leaderLap: 1,
    finished: 0,
  }
  race.gp = gp
  return race
}

describe('GP core', () => {
  it('hashes the default tune stably', () => {
    expect(hashTune(defaultTune())).toBe(hashTune(defaultTune()))
  })
  it('clamps tune values to spec min and max', () => {
    const lo = clampTune({ hopVy: -10, gravity: 0, camFovBase: 1 })
    const hi = clampTune({ hopVy: 99, gravity: 99, camFovBase: 120 })
    expect(lo.hopVy).toBe(TUNE_SPEC.hopVy.min)
    expect(lo.gravity).toBe(TUNE_SPEC.gravity.min)
    expect(lo.camFovBase).toBe(TUNE_SPEC.camFovBase.min)
    expect(hi.hopVy).toBe(TUNE_SPEC.hopVy.max)
    expect(hi.gravity).toBe(TUNE_SPEC.gravity.max)
    expect(hi.camFovBase).toBe(TUNE_SPEC.camFovBase.max)
    expect(clampTune({}).hopVy).toBe(TUNE_SPEC.hopVy.default)
  })
  it('draws gpSample in [0,1) deterministically', () => {
    const a = gpSample(1, 0, 1)
    const b = gpSample(1, 0, 1)
    expect(a).toBe(b)
    expect(a).toBeGreaterThanOrEqual(0)
    expect(a).toBeLessThan(1)
    expect(gpSample(1, 1, 1)).not.toBe(a)
    for (let seat = 0; seat < 4; seat++)
      for (let ch = 0; ch < 8; ch++) {
        const v = gpSample(42, seat, ch)
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThan(1)
      }
  })
  it('hashes a minimal GP race stably and reacts to a 0.01 m x change', () => {
    const race = fixture()
    const a = hashGp(race)
    expect(hashGp(race)).toBe(a)
    race.gp!.karts[0].x += 0.01
    expect(hashGp(race)).not.toBe(a)
  })
  it('appends contract unions without reordering the frozen prefix', () => {
    expect(GP_MODES.slice(0, 7)).toEqual([
      'ground',
      'air',
      'glide',
      'spin',
      'squash',
      'rescue',
      'bullet',
    ])
    expect(GP_MODES[7]).toBe('leap')
    expect(GP_ITEMS).toEqual([
      'peel',
      'seeker',
      'mushroom',
      'bubble',
      'horn',
      'jay',
      'star',
      'salmon',
      // Only a battle gives this one.
      'bouncer',
    ])
    expect(GP_PROJ_KINDS).toEqual(['seeker', 'jay', 'peel', 'bouncer'])
    const cloak = GP_EVENT_KINDS.indexOf('cloakOn')
    expect(GP_EVENT_KINDS.indexOf('bark')).toBe(cloak + 6)
    expect(GP_EVENT_KINDS.indexOf('crash')).toBe(cloak + 7)
    // Later kinds only ever join the end: replays store the index.
    expect(GP_EVENT_KINDS.slice(cloak + 8)).toEqual([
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
      'dread',
      'lock',
    ])
    expect(GP_MODES.slice(8)).toEqual(['swim', 'rail'])
  })
  it('lands item and corner tune keys and keeps hashTune stable', () => {
    expect(TUNE_SPEC.salmonLeapTicks.default).toBe(69)
    expect(TUNE_SPEC.cornerBoostSec.default).toBe(1.1)
    const a = hashTune(defaultTune())
    expect(hashTune(defaultTune())).toBe(a)
    expect(hashTune(clampTune({ cornerBoostSec: 1.1 }))).toBe(a)
  })
  it('hashes missing optional kart timers as 0', () => {
    const race = fixture()
    const missing = hashGp(race)
    const k = race.gp!.karts[0]
    k.cloakTicks = 0
    k.wideTicks = 0
    k.leapTicks = 0
    k.hopCool = 0
    k.launched = 0
    k.ringMask = 0
    k.rescueAge = 0
    k.wallPin = 0
    k.offWrong = 0
    k.slipHold = 0
    k.spinLeft = 0
    k.squashLeft = 0
    expect(hashGp(race)).toBe(missing)
    k.cloakTicks = 4
    expect(hashGp(race)).not.toBe(missing)
  })
  it('parses a legacy controls packet and optional tilt/climb keys', () => {
    const legacy = {
      t: 'controls' as const,
      gen: 'a'.repeat(32),
      seq: 1,
      epoch: 0,
      use: 0,
      steer: 0,
      brake: false,
      ready: true,
    }
    expect(message.parse(legacy)).toEqual(legacy)
    expect(
      message.parse({
        ...legacy,
        gas: true,
        tilt: true,
        climb: false,
      }),
    ).toMatchObject({ gas: true, tilt: true, climb: false })
  })
})
