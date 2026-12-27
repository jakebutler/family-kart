import * as T from 'three'
import type { ArenaDef } from '../../battle'
import { crew, driverOf, FIRST_CREW } from '../../contracts/crew'
import { drivers } from '../../contracts/drivers'
import type { GpKart, GpTrack } from '../../gp/types'
import { groundOf } from '../battle/ground'
import { GpWorld, type GpWorldOpts } from '../gp'
import { vain } from '../cast/selves'
import { type Actor, actor, part, stageCast } from '../gp/cast'
import { Clones } from '../gp/clones'
import { Daylight } from '../gp/daylight'
import { DECAL, Decals } from '../gp/decals'
import { type Place, STILL, Surroundings } from '../gp/env'
import { buildFx } from '../gp/fx'
import { jojoLoaf, nap } from '../gp/jojo'
import { poseKart, showKart } from '../gp/karts'
import { lit, look } from '../gp/light'
import { pen } from '../gp/mesh'
import { GLINT, PAPER, STREAMER } from '../gp/motes'
import { buildPickups } from '../gp/pickups'
import type { Film } from '../gp/quality'
import { Plot, Scenery } from '../gp/scenery'
import { SunShadow } from '../gp/shadow'
import { Shells } from '../gp/shells'
import { Signs } from '../gp/signs'
import { buildSky, type LapSky, SkyMix, WATER_FOG } from '../gp/sky'
import { patiently, type Run, type Steps } from '../gp/steps'
import type { RoadSurface } from '../gp/surface'
import type { FxKit, Theme } from '../gp/theme'
import { fineOf, reachOf } from '../gp/tiles'
import { buildToys } from '../gp/toys'
import { clock, sceneryMaterial, SPARE } from '../gp/world'
import { PLACES, Prize, prizeStep, trophy, type Winner } from './prize'
import { drawSet, NEST, STAND_Y, STANDS } from './set'
import { type Paper, surprise } from './wrap'

/** Where the lens goes, and how it looks. */
export type Shot = {
  from: readonly [number, number, number]
  to: readonly [number, number, number]
  fov: number
  /** Metres to what is sharp, and how soft the rest is. */
  focus: number
  soft: number
  /** How far everything is moved to the right, as a share of the picture. */
  slide?: number
}

/** Evening light in a warm room. */
const HEARTH: LapSky = {
  zenith: '#1b2b46',
  horizon: '#5a4038',
  fog: '#231a26',
  near: 60,
  far: 400,
  sun: '#ffdcae',
  hemiSky: '#8f8fc0',
  hemiGround: '#7a4a34',
  at: [208, 47],
  cloud: '#6a5058',
  cover: 0.2,
  rain: 0,
  sunPower: 2.3,
  hemiPower: 0.7,
  night: 0.55,
  lamps: 1,
  exposure: 1.12,
  bloom: 0.6,
  saturation: 1.1,
  // Beams of light would lay a veil over so small a room.
  dust: 0.06,
}

/** The room under the tree, as an arena without walls. */
const ROOM = {
  key: 'show',
  name: 'Under the tree',
  rooms: [{ x: 0, z: 0, y: 0, hx: 24, hz: 15, mounds: [], surface: 'road' }],
} as unknown as ArenaDef

const WRAPS: readonly Paper[] = [
  { color: '#ff5940', other: '#fff0d6', ribbon: '#fff0d6', print: 'stripes' },
  { color: '#3e9aff', other: '#fff0d6', ribbon: '#ffcf4a', print: 'stars' },
  { color: '#ffc427', other: '#ff5940', ribbon: '#e23b4a', print: 'dots' },
  { color: '#20b88a', other: '#fff0d6', ribbon: '#ffcf4a', print: 'checks' },
]

/** Seconds from the pull on the ribbon until the kart stands still. */
const POP = 1.35
/** Seconds for a turn in which a driver changes. */
const SWAP = 0.62

type Guest = {
  /** Who is there, or -1 for a present that is still shut. */
  look: number
  /** Who comes once the turntable has turned away. */
  next: number
  /** Seconds since the box opened, or since it began to close. */
  t: number
  open: boolean
  swap: number
  /** Fades from 1 after good news. */
  glad: number
  ready: boolean
  kart: GpKart
  burst: number
  /** What the phone's wheel does, and how far the kart has followed. */
  steer: number
  turned: number
  /** Seconds since it hopped. */
  hopped: number
}

const wave = Math.sin
const smooth = (u: number) => {
  const c = Math.min(1, Math.max(0, u))
  return c * c * (3 - 2 * c)
}

const guest = (seat: number): Guest => ({
  look: -1,
  next: -1,
  t: 99,
  open: false,
  swap: 9,
  glad: 0,
  ready: false,
  burst: 9,
  steer: 0,
  turned: 0,
  hopped: 9,
  kart: {
    seat,
    ...STANDS[seat],
    y: STAND_Y,
    yaw: Math.PI,
    yawRate: 0,
    pitch: 0,
    roll: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    mode: 'ground',
    groundedTicks: 99,
    wrapS: 0,
    s: 0,
    airTicks: 0,
    hopTicks: 0,
    boostTicks: 0,
    starTicks: 0,
    shockTicks: 0,
    rollTicks: 0,
    trickKind: 0,
    trickPending: false,
    inWater: false,
  } as unknown as GpKart,
})

/** The world behind the title, the lobby and every choice. */
export class ShowWorld extends GpWorld {
  // Filled while the parent is being made: see `BattleWorld`.
  declare guests: Guest[]
  declare private boxes: Actor[]
  declare private jojo: Actor
  declare private clockTick: number
  declare private stirred: number
  /** What Jojo looks at when she wakes. */
  declare private seen: T.Vector3
  /** The end of a cup, while it is being celebrated. */
  declare gala: Prize | null
  /** What the wheels of the kart that is posed just now stand on. */
  declare private foot: number
  declare private steps: Actor[]
  declare private cup: Actor

  constructor(track: GpTrack, opts: GpWorldOpts, run?: Run) {
    super(track, opts, run)
  }

  static paced(opts: GpWorldOpts): Steps<ShowWorld> {
    return patiently((run) => new ShowWorld(groundOf(ROOM), opts, run))
  }

  protected override *raise(
    track: GpTrack,
    _opts: GpWorldOpts,
    phone: boolean,
    film: Film | null,
  ): Steps<void> {
    this.guests = [0, 1, 2, 3].map(guest)
    this.clockTick = 0
    this.stirred = -99
    this.gala = null
    this.seen = new T.Vector3(0, 2, 5)
    look.peep = false
    pen.fine = fineOf(this.caps)
    const signs = new Signs()
    const plot = new Plot(track, undefined, fineOf(this.caps), phone)
    const colors = FIRST_CREW.map((l) => drivers[driverOf(l)].color)
    yield* drawSet({ plot, signs, colors })
    this.theme = {
      key: 'show',
      sky: { laps: [HEARTH], horizon: '' },
      fx: (kit: FxKit) => this.sparks(kit),
    } as unknown as Theme
    this.surface = { height: () => this.foot } as unknown as RoadSurface
    this.mix = this.here = new SkyMix([HEARTH])
    this.day = new Daylight(this.mix, !!film)
    this.scene.add(this.day.hemi, this.day.sun)
    this.deep = WATER_FOG
    this.lamps = plot.lamps
    yield* plot.lamps.paint()
    this.scenery = yield* patiently((run) => new Scenery(plot, phone, run))
    yield 'scenery'
    this.clones = yield* patiently(
      (run) =>
        new Clones(
          this.scenery.stamps,
          this.caps,
          (fading, plants) =>
            sceneryMaterial(true, fading ? 'CLONE_FADING' : 'CLONED', plants),
          run,
        ),
    )
    this.scene.add(this.clones.group)
    this.signs = signs.build()
    yield 'signs'
    this.water = {
      mesh: new T.Group(),
      tint() {},
      view() {},
    } as unknown as GpWorld['water']
    this.sky = buildSky(this.mix, '')
    this.boxes = []
    for (const paper of WRAPS) {
      this.boxes.push(actor(surprise(paper), phone, 4))
      yield 'present'
    }
    this.jojo = actor(jojoLoaf, phone, 7)
    yield 'cat'
    this.steps = []
    for (const spot of [0, 1, 2]) {
      this.steps.push(actor(prizeStep(spot), phone, 4))
      yield 'steps'
    }
    this.cup = actor(trophy, phone, 2)
    yield 'cup'
    this.hazards = stageCast(track, {
      actors: [...this.boxes, this.jojo, ...this.steps, this.cup],
      pose() {},
      idle: ({ t, dt }) => this.act(t, dt),
    })
    this.pickups = buildPickups(track, phone, false, [])
    this.toys = buildToys(track, undefined, phone)
    pen.fine = 0
    this.decals = new Decals(60)
    this.shells = new Shells(8)
    this.fx = buildFx(track, this.caps, this.theme, this.decals, this.shells)
    if (film) {
      yield 'effects'
      this.shadows = new SunShadow(
        this.scenery.solid,
        new T.Box2(new T.Vector2(-24, -14), new T.Vector2(24, 16)),
        film.sun,
        film.near,
        film.mid,
        this.scenery.cast,
      )
      for (const c of this.clones.casters())
        this.shadows.also(c.geo, c.cull, true)
      this.env = new Surroundings(track, film.env, () => false, [
        new T.Vector3(0, 5, 9),
      ])
      yield 'shadows'
    }
    this.scene.add(
      this.scenery.mesh,
      this.signs,
      this.sky.mesh,
      this.hazards.root,
      this.decals.mesh,
      this.shells.mesh,
      this.fx.trails.mesh,
      this.fx.motes.mesh,
    )
    const { hemi, sun } = this.day
    for (const o of [this.scenery, this.sky]) o.mesh.layers.enable(STILL)
    for (const o of [this.signs, hemi, sun]) o.layers.enable(STILL)
    for (const [i, one] of crew.entries()) {
      this.sit(one, i)
      yield 'kart'
    }
    this.scene.updateMatrixWorld(true)
    this.weather(1, 0)
  }

  // ---- What the host says ---------------------------------------------------

  /** Who sits where, or -1 for nobody. True if somebody has just come. */
  invite(seat: number, look: number) {
    const g = this.guests[seat]
    if (g.next === look) return false
    const fresh = g.next < 0 && look >= 0
    g.next = look
    if (fresh) {
      if (this.karts[seat].look !== look) this.sit(look, seat)
      g.look = look
      g.open = true
      g.t = g.burst = 0
      g.glad = 1
      this.stirred = this.time
      this.seen.set(g.kart.x, 2, g.kart.z)
    } else if (look < 0) {
      g.open = false
      g.t = 0
      g.ready = false
    } else g.swap = 0
    return fresh
  }

  ready(seat: number, on: boolean) {
    const g = this.guests[seat]
    if (on && !g.ready) this.cheer(seat)
    g.ready = on
  }

  /** The wheel in somebody's hands turns the kart on its turntable. */
  steer(seat: number, by: number) {
    this.guests[seat].steer = by
  }

  hop(seat: number) {
    const g = this.guests[seat]
    if (g.look < 0 || g.hopped < 0.45) return
    g.hopped = 0
    g.glad = Math.max(g.glad, 0.5)
  }

  /**
   * The end of a cup: everybody drops onto a step, last place first. With
   * `auto` off `gala.reveal(place)` says when. Null ends it.
   */
  prize(table: readonly Winner[] | null, auto = true) {
    this.gala = table && new Prize(table, auto)
    for (const { seat } of table ?? []) {
      const g = this.guests[seat]
      const look = crew[seat]
      if (this.karts[seat].look !== look) this.sit(look, seat)
      Object.assign(g, { look, next: look, open: true, t: 99, burst: 9 })
      Object.assign(g, { swap: 9, ready: false, glad: 0 })
    }
    if (table) return
    this.guests.forEach(({ kart }, i) =>
      Object.assign(kart, STANDS[i], { y: STAND_Y }),
    )
  }

  /** Somebody has good news. */
  cheer(seat: number) {
    this.gala?.cheer(seat)
    this.guests[seat].glad = 1
  }

  /** Wakes the cat for a moment. */
  poke() {
    this.stirred = this.time
    this.seen.set(0, 5, 20)
  }

  // ---- Acting ---------------------------------------------------------------

  private act(t: number, dt: number) {
    this.set()
    this.guests.forEach((g, i) => {
      const box = this.boxes[i]
      const { root } = box.rig
      const { x, z } = STANDS[i]
      root.position.set(x, STAND_Y, z)
      box.at.copy(root.position)
      const u = g.open ? g.t : Math.max(0, 0.5 - g.t)
      box.live = !this.gala && (!g.open || g.t < 0.95)
      if (!box.live) return
      const lid = part(root, 'lid')
      // Something in there cannot wait.
      const turn = (t * 0.31 + i * 0.27) % 1
      const itch = g.open ? 0 : Math.max(0, 1 - turn * 7)
      const shake = wave(t * 46) * itch
      root.rotation.set(shake * 0.03, shake * 0.05, shake * 0.04)
      // The ribbon is pulled, the lid flies and the sides fall.
      const squeeze = g.open
        ? smooth(u / 0.14) * (1 - smooth((u - 0.14) / 0.1))
        : 0
      const grow = g.open ? 1 : smooth(g.t / 0.35)
      root.scale.set(
        1 + squeeze * 0.1,
        (1 - squeeze * 0.22) * grow,
        1 + squeeze * 0.1,
      )
      const up = g.open ? Math.max(0, u - 0.18) : 0
      const small = 1 - smooth((up - 0.35) / 0.35)
      lid.position.set(
        0,
        2.55 + up * 15 - up * up * 15 + itch * Math.abs(shake) * 0.16,
        -up * 2,
      )
      lid.rotation.set(-up * 5, up * 3, up * (i % 2 ? 3 : -3))
      lid.scale.setScalar(Math.max(0.001, small))
      const fall = g.open ? smooth((u - 0.2) / 0.32) : 0
      const gone = 1 - smooth((u - 0.45) / 0.35)
      for (let s = 0; s < 4; s++) {
        const flap = part(root, 'side' + s)
        flap.rotation.x = fall * 1.62
        flap.scale.set(1, g.open ? Math.max(0.001, gone) : 1, 1)
      }
    })
    const { jojo } = this
    const { root } = jojo.rig
    jojo.live = true
    root.position.set(NEST.x, NEST.y, NEST.z)
    root.rotation.y = Math.PI + 0.42
    root.scale.setScalar(4.3)
    jojo.at.copy(root.position)
    const since = t - this.stirred
    nap(root, {
      mood: since < 4 ? 'awake' : since < 6 || t % 23 > 20 ? 'stir' : 'sleep',
      t,
      dt,
      look: this.seen,
    })
  }

  /** The steps and the cup. */
  private set() {
    const { gala } = this
    this.steps.forEach((a, spot) => {
      a.live = !!gala
      if (!gala) return
      const { x, z } = PLACES[spot]
      const { wide, tall } = gala.step(spot)
      a.rig.root.position.set(x, 0, z)
      a.rig.root.scale.set(wide, tall, wide)
      a.at.set(x, 1, z)
    })
    const cup = gala?.cup()
    this.cup.live = !!cup
    if (!cup) return
    const { root } = this.cup.rig
    root.position.set(cup.x, cup.y, cup.z)
    root.rotation.y = cup.yaw
    root.scale.setScalar(cup.size)
    this.cup.at.copy(root.position)
    this.seen.copy(root.position)
    this.stirred = this.time
  }

  /** Paper that flies when a present opens, and glints on what shines. */
  private sparks({ motes, chance, flare }: FxKit) {
    return {
      ambient: (_: readonly GpKart[], { t, dt }: { t: number; dt: number }) => {
        const flicker = 0.8 + 0.12 * wave(t * 9) + 0.08 * wave(t * 23 + 1)
        flare(13, 4, -28, '#ff7a2a', 13, flicker * 0.6)
        const { gala } = this
        if (gala) {
          const all = (many: number, x: number, y: number, z: number) => {
            for (let k = 0; k < 5; k++) {
              motes.burst(PAPER[k], many, x, y, z, 5.4, 9)
              motes.burst(STREAMER[k], many >> 1, x, y + 0.4, z, 3, 8.6)
            }
            motes.burst(GLINT, many * 2, x, y + 0.6, z, 4, 5)
          }
          for (const spot of gala.landed(dt)) {
            const { x, z, high } = PLACES[spot]
            all(spot ? 9 : 16, x, high + 0.2, z)
            if (!spot) for (const s of [-7, 7]) all(14, s, 0.6, z + 1)
          }
          const top = gala.since(0) - 0.5
          if (top > 0) {
            const { x, z } = PLACES[0]
            flare(x, 8, z + 3, '#ffe9b8', 9, 1.1)
            // Paper rains for as long as anyone looks.
            if (chance(26, dt)) {
              const at = (Math.random() - 0.5) * 22
              const k = Math.floor(Math.random() * 5)
              motes.burst(
                PAPER[k],
                1,
                at,
                10.5,
                z - 2 + Math.random() * 5,
                1,
                0,
              )
            }
            const cup = gala.cup()
            if (cup?.landed && chance(5, dt))
              motes.burst(GLINT, 1, cup.x, cup.y + 0.9, cup.z, 1.2, 1)
          }
          return
        }
        for (const [i, g] of this.guests.entries()) {
          const { x, z } = STANDS[i]
          if (g.open && g.burst < 0.2 && g.t >= 0.2) {
            g.burst = 9
            for (let k = 0; k < 5; k++) {
              motes.burst(PAPER[k], 10, x, 2.2, z, 4.6, 8)
              motes.burst(STREAMER[k], 5, x, 2.6, z, 2.4, 7.5)
            }
            motes.burst(GLINT, 14, x, 2.4, z, 4, 5)
          }
          if (g.look >= 0 && g.glad > 0.3 && chance(9, dt))
            motes.burst(GLINT, 1, x, 2.4, z, 1.6, 2)
        }
        if (chance(1.4, dt)) {
          const a = Math.random()
          motes.add(
            { ...GLINT, size: 0.2, fall: 0.2 },
            -11 + a * 22,
            9 + Math.random() * 2.4,
            2.5,
          )
        }
      },
    }
  }

  /** Moves everything on by a frame. */
  play(ms: number) {
    const dt = Math.min(0.05, Math.max(0.001, ms / 1000))
    this.time += dt
    const t = this.time
    this.clockTick += dt * 60
    const tick = Math.floor(this.clockTick)
    clock.uTime.value = t
    if (this.gala) this.gala.t += dt
    this.panes = 1
    this.served = 0
    this.split = false
    this.plan()
    this.decals.begin()
    this.shells.begin()
    this.guests.forEach((g, i) => this.drive(g, i, tick, t, dt))
    const frame = {
      tick,
      on: false,
      lap: 1,
      t,
      dt,
      boarded: () => 99,
      struck: () => 0,
    }
    this.hazards.update(frame, 'gp')
    this.fx.update([], [], [], [], tick, t, dt, 0, 0, frame)
    this.decals.end()
    this.shells.end()
  }

  private drive(g: Guest, i: number, tick: number, t: number, dt: number) {
    g.t += dt
    g.swap += dt
    g.burst += dt
    g.glad = Math.max(0, g.glad - dt / 2.6)
    if (!g.open && g.t > 0.3) g.look = -1
    // Halfway round, with its back to the sofa, it turns into somebody else.
    if (
      g.swap > SWAP * 0.42 &&
      g.look >= 0 &&
      g.next >= 0 &&
      g.look !== g.next
    ) {
      this.sit(g.next, i)
      g.look = g.next
      g.glad = 1
    }
    if (this.gala) return this.honor(g, i, tick, t, dt)
    const view = this.karts[i]
    const k = g.kart
    const spin = g.swap < SWAP ? smooth(g.swap / SWAP) * Math.PI * 2 : 0
    // It springs out of its box, turns once in the air and bounces.
    const u = g.open ? Math.min(1, Math.max(0, (g.t - 0.2) / 0.85)) : 1
    const high = Math.sin(u * Math.PI) * 3.1
    const after = g.open ? g.t - 1.05 : 9
    g.hopped += dt
    g.turned += (g.steer - g.turned) * (1 - Math.exp(-dt * 7))
    const hop =
      after > 0 && after < 0.3
        ? Math.sin((after / 0.3) * Math.PI) * 0.34
        : g.hopped < 0.42
          ? Math.sin((g.hopped / 0.42) * Math.PI) * 0.9
          : 0
    const idle = smooth((g.t - POP) / 1.5)
    const pose = wave(t * 0.47 + i * 1.7)
    const toward = -STANDS[i].x * 0.045
    k.yaw =
      Math.PI +
      toward +
      pose * 0.2 * idle +
      spin +
      g.turned * 1.1 +
      (1 - smooth(u)) * -Math.PI * 2
    k.yawRate = g.turned * 2.1 + wave(t * 0.9 + i) * 0.5 * idle
    k.y = STAND_Y + high + hop
    k.mode = high + hop > 0.05 ? 'air' : 'ground'
    k.groundedTicks = k.mode === 'air' ? 0 : k.groundedTicks + 1
    // Everybody shows off in a way of their own.
    const mood = vain(Math.max(0, g.look), Math.min(g.t, g.swap))
    const party = g.ready
      ? 0.35 + 0.35 * Math.max(0, wave(t * 2.2 + i * 1.3))
      : 0
    const joy = Math.min(1, g.glad * 2.4)
    view.part = {
      cue: joy > 0.6 ? {} : (mood.cue ?? {}),
      hand: mood.hand === -1 ? -1 : 1,
      look: mood.look ?? 0,
      joy: Math.max(joy, party, mood.joy ?? 0),
      woe: 0,
    }
    if (g.look < 0) return
    this.foot = STAND_Y
    poseKart(view, k, tick, t, dt, this.surface)
    const size = g.open ? smooth((g.t - 0.12) / 0.3) : 1 - smooth(g.t / 0.28)
    if (size < 1) {
      view.root.scale.setScalar(Math.max(0.01, size))
      view.rig.pose()
    }
    this.decals.owner = i
    this.decals.add(
      DECAL.shadow,
      k.x,
      STAND_Y + 0.03,
      k.z,
      k.yaw,
      1.15,
      1.55,
      0,
      0,
      0.5 * size,
      Math.max(0, 1 - (high + hop) * 1.5),
    )
    this.decals.owner = -1
  }

  /** A driver on a step. */
  private honor(g: Guest, i: number, tick: number, t: number, dt: number) {
    const gala = this.gala!
    const spot = gala.spotOf(i)
    if (spot < 0) return
    const [view, k] = [this.karts[i], g.kart]
    const { x, z, high } = gala.place(spot)
    const at = gala.kart(spot)
    Object.assign(k, { x, z, y: at.y, yaw: Math.PI - x * 0.05 + at.yaw })
    k.yawRate = 0.8 * wave(t * 1.7 + spot)
    k.mode = at.air ? 'air' : 'ground'
    k.groundedTicks = at.air ? 0 : k.groundedTicks + 1
    const mood = gala.mood(spot, g.look)
    view.part = {
      cue: mood.cue ?? {},
      hand: mood.hand === -1 ? -1 : 1,
      look: mood.look ?? 0,
      joy: mood.joy ?? 0,
      woe: mood.woe ?? 0,
    }
    const top = spot === 3 ? high : high * gala.step(spot).tall
    this.foot = top
    poseKart(view, k, tick, t, dt, this.surface)
    if (!at.there) return
    this.decals.owner = i
    this.decals.add(
      DECAL.shadow,
      x,
      top + 0.03,
      z,
      k.yaw,
      1.15,
      1.55,
      0,
      0,
      0.5,
      Math.max(0, 1 - (at.y - top) * 0.6),
    )
    this.decals.owner = -1
  }

  // ---- Pictures -------------------------------------------------------------

  /** Points a lens. Call `draw` right after it. */
  aimAt(cam: T.PerspectiveCamera, s: Shot, aspect: number) {
    cam.position.set(...s.from)
    cam.up.set(0, 1, 0)
    cam.lookAt(...s.to)
    cam.fov = s.fov
    cam.aspect = aspect
    cam.near = 0.3
    cam.far = 160
    if (s.slide) cam.setViewOffset(aspect, 1, -s.slide * aspect, 0, aspect, 1)
    else cam.clearViewOffset()
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
    this.film.focus = s.focus
    this.film.soft = s.soft
    this.look(cam)
  }

  protected override look(cam: T.PerspectiveCamera) {
    this.again = () => {
      this.served--
      this.look(cam)
    }
    const pane = this.served++ % 4
    this.sky.eye(cam.position, 0)
    this.applyViewFog(false)
    this.aim(cam)
    const reach = reachOf(this.caps, false)
    this.scenery.view(cam, cam.far, reach)
    this.clones.view(cam, this.frustum, cam.far, pane, false, 0)
    this.hazards.view(cam, this.frustum, cam.far, 200)
    this.guests.forEach((g, i) => {
      const view = this.karts[i]
      const spot = this.gala ? this.gala.spotOf(i) : 0
      const away = this.gala && (spot < 0 || !this.gala.kart(spot).there)
      if (g.look < 0 || away) view.rig.show(-1)
      else showKart(view, 0, true)
    })
    this.station = 0
    this.env?.use(0, pane)
  }

  protected override shot(
    gl: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    _at: Place,
  ) {
    this.sky.eye(eye.position, 0)
    this.applyViewFog(false)
    this.aim(eye)
    this.scenery.view(eye, eye.far, { near: 0, far: 60 })
    this.clones.view(eye, this.frustum, eye.far, SPARE, true, 0)
    this.sky.disc(false)
    gl.render(this.scene, eye)
    this.sky.disc(true)
  }

  /** Gives back what a picture takes, until the next one is drawn. */
  rest() {
    this.finish?.dispose()
    this.finish = null
  }
}
