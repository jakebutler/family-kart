import { describe, expect, it } from 'vitest'
import { createRace } from '../packages/sim'
import { defaultTune } from '../packages/gp/tune'
import {
  applyGpView,
  buildGpViewMsg,
  compactGpView,
  GP_EVENT_KINDS,
  GP_FLAG,
  GP_FLOWS,
  GP_ITEMS,
  GP_MODES,
  GP_PROJ_KINDS,
} from '../packages/gp/view-codec'
import type {
  GpEventKind,
  GpItemId,
  GpKart,
  GpMode,
  GpProjectile,
  GpState,
  GpTrack,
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
    lap: 1,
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

function proj(id: number, kind: GpProjectile['kind']): GpProjectile {
  return {
    id,
    kind,
    owner: 0,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    age: 0,
    bounce: 0,
    target: -1,
    live: true,
  }
}

function fixture(nCoins = 2, nBoxes = 2) {
  const race = createRace([0, 1, 2, 3], 1)
  const tune = defaultTune()
  const gp: GpState = {
    v: 1,
    key: 'falls',
    trackHash: 'abc',
    tune,
    tuneHash: 'tune',
    liveTune: false,
    flow: 'race',
    flowTick: 0,
    countdownTick: 180,
    lapLength: 1200,
    laps: 3,
    klass: 'gp',
    karts: [kart(0), kart(1), kart(2), kart(3)],
    projectiles: [],
    nextProjId: 1,
    boxes: Array.from({ length: nBoxes }, (_, id) => ({ id, cool: 0 })),
    coins: Array.from({ length: nCoins }, (_, id) => ({ id, cool: 0 })),
    events: [],
    eventCap: 64,
    leaderLap: 1,
    finished: 0,
  }
  race.gp = gp
  race.tick = 12
  return race
}

function tinyTrack(nCoins: number, nBoxes: number): GpTrack {
  return {
    key: 'falls',
    name: 'tiny',
    lapLength: 1200,
    laps: 3,
    samples: [],
    ramps: [],
    glide: [],
    updrafts: [],
    rings: [],
    pads: [],
    water: [],
    falls: [],
    boxes: Array.from({ length: nBoxes }, (_, id) => ({
      id,
      s: 0,
      lanes: [0],
    })),
    coins: Array.from({ length: nCoins }, (_, id) => ({
      id,
      s: 0,
      lateral: 0,
    })),
    checkpoints: [],
    respawns: [],
    hazards: [],
    decks: [],
    blocks: [],
    currents: [],
    air: [],
    sections: [],
    introShots: [],
    hash: 'tiny',
  }
}

describe('GP view codec', () => {
  it('keeps worst-case GpViewMsg JSON under 7500 bytes', () => {
    const race = fixture(64, 32)
    const gp = race.gp!
    for (let i = 0; i < 4; i++) {
      const k = gp.karts[i]
      k.x = -1234.567
      k.y = 89.123
      k.z = 2345.678
      k.yaw = -3.14159
      k.pitch = 0.456
      k.roll = -0.789
      k.vx = 18.2
      k.vz = -12.4
      k.wrapS = 1149.99
      k.lap = 3
      k.coins = 10
      k.item = 'seeker'
      k.skid = true
      k.starTicks = 20
      k.mode = 'glide'
    }
    for (let i = 0; i < 40; i++) {
      const p = proj(1000 + i, GP_PROJ_KINDS[i % GP_PROJ_KINDS.length])
      p.x = -2000.12 + i
      p.y = 40.55
      p.z = 1800.34 - i
      p.yaw = 3.14
      gp.projectiles.push(p)
    }
    for (let i = 0; i < 20; i++)
      gp.events.push({
        tick: 12,
        kind: GP_EVENT_KINDS[i % GP_EVENT_KINDS.length],
        seat: i % 4,
        a: 12.345,
        b: 0,
      })
    for (let i = 0; i < gp.coins.length; i++)
      gp.coins[i].cool = i % 2 === 0 ? 0 : 9
    const msg = buildGpViewMsg(race, 7)
    const n = JSON.stringify(msg).length
    expect(n).toBeLessThan(7500)
    expect(msg.race?.gpView.proj).toHaveLength(40)
    expect(msg.race?.gpView.events).toHaveLength(16)
    expect(msg.race?.gpView.coinChunks?.length).toBe(2)
  })

  it('shows a phone every item box, also beyond the first 32', () => {
    const race = fixture(2, 38)
    race.gp!.boxes[3].cool = 9
    race.gp!.boxes[37].cool = 9
    const out = applyGpView(race, compactGpView(race), tinyTrack(2, 38))
    const gone = out.gp!.boxes.filter((b) => b.cool > 0).map((b) => b.id)
    expect(gone).toEqual([3, 37])
  })

  it('round-trips kart poses within 0.01 m and 0.01 rad', () => {
    const race = fixture()
    const gp = race.gp!
    gp.karts[0].x = 12.344
    gp.karts[0].y = 3.456
    gp.karts[0].z = -8.765
    gp.karts[0].yaw = 1.234
    gp.karts[0].pitch = -0.321
    gp.karts[0].roll = 0.198
    gp.karts[1].x = -40.006
    gp.karts[1].yaw = -2.718
    const view = compactGpView(race)
    const out = applyGpView(race, view, null)
    for (let i = 0; i < 4; i++) {
      const a = gp.karts[i]
      const b = out.gp!.karts[i]
      expect(Math.abs(b.x - a.x)).toBeLessThanOrEqual(0.01)
      expect(Math.abs(b.y - a.y)).toBeLessThanOrEqual(0.01)
      expect(Math.abs(b.z - a.z)).toBeLessThanOrEqual(0.01)
      expect(Math.abs(b.yaw - a.yaw)).toBeLessThanOrEqual(0.01)
      expect(Math.abs(b.pitch - a.pitch)).toBeLessThanOrEqual(0.01)
      expect(Math.abs(b.roll - a.roll)).toBeLessThanOrEqual(0.01)
    }
  })

  it('encodes and decodes every mode, item, projectile, event and flow', () => {
    const race = fixture()
    const gp = race.gp!
    for (let i = 0; i < GP_MODES.length; i++) {
      gp.karts[0].mode = GP_MODES[i] as GpMode
      const view = compactGpView(race)
      expect(view.karts[0][6]).toBe(i)
      expect(applyGpView(race, view, null).gp!.karts[0].mode).toBe(GP_MODES[i])
    }
    gp.karts[0].mode = 'ground'
    gp.karts[0].item = null
    expect(compactGpView(race).karts[0][11]).toBe(-1)
    expect(applyGpView(race, compactGpView(race), null).gp!.karts[0].item).toBe(
      null,
    )
    for (let i = 0; i < GP_ITEMS.length; i++) {
      gp.karts[0].item = GP_ITEMS[i] as GpItemId
      const view = compactGpView(race)
      expect(view.karts[0][11]).toBe(i)
      expect(applyGpView(race, view, null).gp!.karts[0].item).toBe(GP_ITEMS[i])
    }
    for (let i = 0; i < GP_PROJ_KINDS.length; i++) {
      gp.projectiles = [proj(1, GP_PROJ_KINDS[i])]
      const view = compactGpView(race)
      expect(view.proj[0][1]).toBe(i)
      expect(applyGpView(race, view, null).gp!.projectiles[0].kind).toBe(
        GP_PROJ_KINDS[i],
      )
    }
    for (let i = 0; i < GP_EVENT_KINDS.length; i++) {
      gp.events = [
        {
          tick: 4,
          kind: GP_EVENT_KINDS[i] as GpEventKind,
          seat: 2,
          a: 1.5,
          b: 9,
        },
      ]
      const view = compactGpView(race)
      expect(view.events[0][0]).toBe(i)
      expect(applyGpView(race, view, null).gp!.events[0].kind).toBe(
        GP_EVENT_KINDS[i],
      )
    }
    for (let i = 0; i < GP_FLOWS.length; i++) {
      gp.flow = GP_FLOWS[i]
      const view = compactGpView(race)
      expect(view.flow).toBe(i)
      expect(applyGpView(race, view, null).gp!.flow).toBe(GP_FLOWS[i])
    }
  })

  it('round-trips the leap, items, projectiles and events', () => {
    const race = fixture()
    const gp = race.gp!
    gp.karts[0].mode = 'leap'
    expect(compactGpView(race).karts[0][6]).toBe(GP_MODES.indexOf('leap'))
    expect(applyGpView(race, compactGpView(race), null).gp!.karts[0].mode).toBe(
      'leap',
    )
    for (const item of ['salmon', 'star', 'horn'] as const) {
      gp.karts[0].item = item
      const view = compactGpView(race)
      expect(view.karts[0][11]).toBe(GP_ITEMS.indexOf(item))
      expect(applyGpView(race, view, null).gp!.karts[0].item).toBe(item)
    }
    for (const kind of GP_PROJ_KINDS) {
      gp.projectiles = [proj(1, kind)]
      const view = compactGpView(race)
      expect(view.proj[0][1]).toBe(GP_PROJ_KINDS.indexOf(kind))
      expect(applyGpView(race, view, null).gp!.projectiles[0].kind).toBe(kind)
    }
    for (const kind of [
      'cloakOn',
      'cloakOff',
      'stomp',
      'leap',
      'snatch',
      'weather',
      'bark',
      'crash',
      'corner',
      'wide',
      'struck',
    ] as const) {
      gp.events = [{ tick: 4, kind, seat: 1, a: 2, b: 0 }]
      const view = compactGpView(race)
      expect(view.events[0][0]).toBe(GP_EVENT_KINDS.indexOf(kind))
      expect(applyGpView(race, view, null).gp!.events[0].kind).toBe(kind)
    }
  })

  it('repeats recent events with their age and both values', () => {
    const race = fixture()
    race.tick = 50
    race.gp!.recent = [
      { tick: 30, kind: 'pop', seat: 0, a: 0, b: 0 },
      { tick: 46, kind: 'struck', seat: 1, a: 2, b: 1 },
      { tick: 49, kind: 'horn', seat: 2, a: 0, b: 0 },
    ]
    const out = applyGpView(race, compactGpView(race), null).gp!.events
    expect(out).toEqual([
      { tick: 46, kind: 'struck', seat: 1, a: 2, b: 1 },
      { tick: 49, kind: 'horn', seat: 2, a: 0, b: 0 },
    ])
  })

  it('round-trips presentation flags and live box/coin bits', () => {
    const race = fixture(40, 4)
    const k = race.gp!.karts[0]
    k.skid = true
    k.yawRate = -1.862
    k.starTicks = 12
    k.inWater = true
    k.trail = true
    k.boostTicks = 5
    k.invulnTicks = 3
    k.mode = 'spin'
    k.shockTicks = 4
    k.trickPending = true
    k.wrongWayTicks = 2
    k.rouletteTicks = 10
    race.gp!.boxes[1].cool = 20
    race.gp!.coins[0].cool = 0
    race.gp!.coins[33].cool = 7
    const view = compactGpView(race)
    const flags = view.karts[0][10]
    expect(flags & GP_FLAG.skid).toBeTruthy()
    expect(flags & GP_FLAG.star).toBeTruthy()
    expect(flags & GP_FLAG.inWater).toBeTruthy()
    expect(flags & GP_FLAG.trail).toBeTruthy()
    expect(flags & GP_FLAG.boost).toBeTruthy()
    expect(flags & GP_FLAG.invuln).toBeTruthy()
    expect(flags & GP_FLAG.spin).toBeTruthy()
    expect(flags & GP_FLAG.shock).toBeTruthy()
    expect(view.coinChunks).toHaveLength(2)
    expect(view.boxes & 1).toBe(1)
    expect(view.boxes & 2).toBe(0)
    const out = applyGpView(race, view, tinyTrack(40, 4)).gp!.karts[0]
    expect(out.skid).toBe(true)
    expect(out.yawRate).toBe(-1.86)
    expect(out.starTicks).toBeGreaterThan(0)
    expect(out.inWater).toBe(true)
    expect(out.trail).toBe(true)
    expect(out.boostTicks).toBeGreaterThan(0)
    expect(out.invulnTicks).toBeGreaterThan(0)
    expect(out.mode).toBe('spin')
    expect(out.shockTicks).toBeGreaterThan(0)
    expect(out.trickPending).toBe(true)
    expect(out.wrongWayTicks).toBeGreaterThan(0)
    expect(out.rouletteTicks).toBeGreaterThan(0)
    const gp = applyGpView(race, view, tinyTrack(40, 4)).gp!
    expect(gp.boxes[0].cool).toBe(0)
    expect(gp.boxes[1].cool).toBeGreaterThan(0)
    expect(gp.coins[0].cool).toBe(0)
    expect(gp.coins[33].cool).toBeGreaterThan(0)
  })
})
