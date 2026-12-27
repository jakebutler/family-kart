import * as T from 'three'
import {
  type ArenaDef,
  type BattleState,
  battleOrder,
  ENCORE,
  initBattle,
  standing,
} from '../../battle'
import {
  floorAt,
  placeSliders,
  sight,
  type Space,
  spaceOf,
  STEP,
} from '../../battle/space'
import { carry } from '../../battle/drive'
import { crew, names } from '../../contracts/crew'
import type { GpKart, GpTrack } from '../../gp/types'
import { createRace, type Race } from '../../sim'
import { stageCast } from '../gp/cast'
import { Director, type Star } from '../gp/director'
import { Daylight } from '../gp/daylight'
import { DECAL, Decals } from '../gp/decals'
import { buildFx } from '../gp/fx'
import { Grass } from '../gp/grass'
import { GpWorld, type GpWorldOpts } from '../gp'
import { Finish } from '../gp/post'
import { clock, sceneryMaterial, SPARE } from '../gp/world'
import { Clones } from '../gp/clones'
import { type Place, STILL, Surroundings } from '../gp/env'
import { lit, look } from '../gp/light'
import { pen } from '../gp/mesh'
import { BOX_HOVER } from '../../gp/items'
import { buildPickups } from '../gp/pickups'
import type { Film } from '../gp/quality'
import { fineOf, Plot, reachOf, Scenery } from '../gp/scenery'
import { SunShadow } from '../gp/shadow'
import { Shells } from '../gp/shells'
import { Signs } from '../gp/signs'
import { buildSky, SkyMix, WATER_FOG } from '../gp/sky'
import { patiently, type Run, type Steps } from '../gp/steps'
import type { RoadSurface } from '../gp/surface'
import type { FxKit, Theme } from '../gp/theme'
import { buildToys } from '../gp/toys'
import { groundOf } from './ground'
import { blankLens, carryLens, frameLens, type LensState } from './lens'
import { LOOKS } from './looks'
import { Portals, through } from './portals'
import { type ArenaExtras, type ArenaFrame, type ArenaLook, Site } from './site'
import { stageOf } from './stage'
import { Bunches } from './bunches'
import { Mark } from './mark'
import { Pops } from './pops'
import { Ring } from './ring'
import { type Spots, spotsOf } from './spots'
import { Spare } from './spare'
import { colorOf } from './colors'

/** Ticks from the last pop until the empty kart is taken away. */
const GONE = 84
/** The largest room, in metres from its middle, with one map of shadows. */
const ROOMY = 38

export type BattleOpts = GpWorldOpts & { arena: ArenaDef }

/**
 * An arena with its karts. All that a Grand Prix picture is made of serves here
 * too: this only builds other places, and looks at them through another lens.
 */
export class BattleWorld extends GpWorld {
  // These are filled while the parent is being made, so they have no values
  // here that would wipe them out again.
  declare def: ArenaDef
  declare space: Space
  declare site: Site
  declare protected arenaLook: ArenaLook
  declare protected lenses: LensState[]
  /** One for each seat, and one for a TV that shows a single picture. */
  declare protected directors: Director[]
  declare protected around: Scenery | null
  declare protected portals: Portals | null
  declare protected extras: ArenaExtras | null
  declare protected bunches: Bunches
  declare protected pops: Pops
  declare protected mark: Mark
  declare protected spare: Spare
  declare protected ring: Ring
  /** Where the others are on the pane of each seat, as it was drawn last. */
  declare spots: (Spots | undefined)[]
  /** The last tick whose events were seen. */
  declare protected seen: number
  declare protected frames: number
  /** What the pane that comes next follows, from which room, and how. */
  declare protected pane: {
    k: GpKart
    room: number
    chasing: boolean
    peep: number
  } | null

  constructor(track: GpTrack, opts: BattleOpts, run?: Run) {
    super(track, opts, run)
  }

  static arena(def: ArenaDef, opts: GpWorldOpts): BattleWorld {
    return new BattleWorld(groundOf(def), { ...opts, arena: def })
  }

  /** The same in slices, with time for the browser in between. */
  static paced(def: ArenaDef, opts: GpWorldOpts): Steps<BattleWorld> {
    return patiently(
      (run) => new BattleWorld(groundOf(def), { ...opts, arena: def }, run),
    )
  }

  protected override *raise(
    track: GpTrack,
    opts: GpWorldOpts,
    phone: boolean,
    film: Film | null,
  ): Steps<void> {
    const { arena: def } = opts as BattleOpts
    this.def = def
    this.space = spaceOf(def)
    const arena = (this.arenaLook = LOOKS[def.key])
    this.lenses = [0, 1, 2, 3].map(blankLens)
    const stage = stageOf(this.space, () => this.race)
    this.directors = [0, 1, 2, 3, 4].map((n) => new Director(stage, n))
    this.seen = -1
    this.spots = []
    this.frames = 0
    this.pane = null
    look.peep = !phone
    look.gloom = def.sudden.kind === 'dark'
    for (const g of lit.uGloom.value) g.set(0, 0, 0, 0)
    pen.fine = fineOf(this.caps)
    const signs = new Signs()
    const plot = new Plot(track, undefined, fineOf(this.caps))
    const site = (this.site = new Site(def, this.space, plot, signs, this.caps))
    yield* arena.build(site) ?? []
    yield 'arena'
    this.theme = {
      key: def.key,
      sky: { laps: arena.sky, horizon: arena.horizon ?? '' },
      fx: (kit: FxKit) => arena.fx?.({ ...kit, site }) ?? {},
    } as unknown as Theme
    this.surface = this.wheels() as RoadSurface
    this.mix = this.here = new SkyMix(arena.sky)
    this.day = new Daylight(this.mix, !!film)
    this.scene.add(this.day.hemi, this.day.sun)
    this.deep = WATER_FOG
    this.lamps = plot.lamps
    this.around = null
    if (arena.around) {
      const beyond = new Plot(track, plot.lamps, fineOf(this.caps))
      yield* arena.around(site, beyond) ?? []
      yield* plot.lamps.paint()
      this.around = yield* patiently((run) => new Scenery(beyond, phone, run))
      this.scene.add(this.around.mesh)
    } else yield* plot.lamps.paint()
    yield 'around'
    this.scenery = yield* patiently((run) => new Scenery(plot, phone, run))
    yield 'scenery'
    this.clones = yield* patiently(
      (run) =>
        new Clones(
          [...this.scenery.stamps, ...(this.around?.stamps ?? [])],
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
    this.sky = buildSky(this.mix, arena.horizon ?? '')
    const cast = arena.cast(site, phone)
    yield 'cast'
    this.hazards = stageCast(track, {
      actors: cast.actors,
      pose() {},
      idle: ({ t, dt }) => {
        const { race } = this
        if (race?.battle)
          cast.play({ race, battle: race.battle, space: this.space, t, dt })
      },
    })
    this.pickups = buildPickups(
      track,
      phone,
      this.holiday,
      def.boxes.map((b) => ({
        ...b,
        y:
          floorAt(this.space, roomOf(def, b.x, b.z), b.x, b.z, b.y + 0.2) +
          BOX_HOVER,
      })),
    )
    if (!arena.pads)
      this.pickups.lay(
        def.pads.map((p) => ({
          ...p,
          y: p.y + 0.07,
          halfW: p.hw,
          halfL: p.hl,
          pitch: 0,
          bank: 0,
        })),
      )
    this.toys = buildToys(track, undefined, phone)
    this.portals = def.portals.length ? new Portals(def, this.caps) : null
    if (this.portals) this.scene.add(this.portals.root)
    this.bunches = new Bunches(phone)
    this.pops = new Pops()
    this.mark = new Mark()
    this.spare = new Spare(def)
    this.ring = new Ring(def)
    pen.fine = 0
    this.decals = new Decals(320)
    this.shells = new Shells(phone ? 48 : 96)
    this.fx = buildFx(
      track,
      this.caps,
      this.theme,
      this.decals,
      this.shells,
      arena.glare,
    )
    if (film) {
      const { solid } = this.scenery
      yield 'effects'
      if (arena.grass) {
        plot.turf.density = arena.grass
        this.grass = yield* patiently(
          (run) => new Grass(solid, track, plot.turf, film.grass, run),
        )
        this.scene.add(this.grass.mesh)
      }
      const floor = new T.Box2()
      for (const r of def.rooms) {
        floor.expandByPoint(new T.Vector2(r.x - r.hx, r.z - r.hz))
        floor.expandByPoint(new T.Vector2(r.x + r.hx, r.z + r.hz))
      }
      floor.expandByScalar(6)
      this.shadows = new SunShadow(
        solid,
        floor,
        film.sun,
        film.near,
        film.mid,
        this.scenery.cast,
      )
      for (const c of this.clones.casters())
        this.shadows.also(c.geo, c.cull, true)
      // What shiny things mirror: one place in the middle of each room.
      this.env = new Surroundings(
        track,
        film.env,
        () => false,
        def.rooms.map(
          (r) => arena.mirror?.(r) ?? new T.Vector3(r.x, r.y + 5, r.z),
        ),
      )
      yield 'shadows'
    }
    this.scene.add(
      this.scenery.mesh,
      this.signs,
      this.water.mesh,
      this.sky.mesh,
      this.hazards.root,
      this.pickups.root,
      this.toys.root,
      this.decals.mesh,
      this.shells.mesh,
      this.fx.trails.mesh,
      this.fx.motes.mesh,
      this.fx.weather.group,
      this.bunches.root,
      this.pops.root,
      this.mark.sprite,
      this.spare.root,
      this.ring.mesh,
    )
    const { hemi, sun } = this.day
    for (const o of [this.scenery, this.around, this.sky])
      o?.mesh.layers.enable(STILL)
    for (const o of [this.signs, hemi, sun]) o.layers.enable(STILL)
    for (const [i, one] of crew.entries()) {
      yield* this.sitting(one, i)
      yield 'kart'
    }
    this.extras = arena.extras?.(site) ?? null
    if (this.extras) this.scene.add(this.extras.root)
    this.scene.updateMatrixWorld(true)
    this.weather(1, 0)
  }

  /** The ground under a wheel, from the same data that carries the karts. */
  private wheels() {
    const { space, def } = this
    return {
      height(x: number, z: number, near: number) {
        const y = floorAt(space, roomOf(def, x, z), x, z, near + 0.85 - STEP)
        return y > near - 1.4 ? y : -Infinity
      },
    }
  }

  protected get battle(): BattleState | undefined {
    return this.race?.battle
  }

  protected roomOfSeat(seat: number) {
    return this.battle?.drivers[seat]?.room ?? 0
  }

  override update(race: Race, frameMs: number, panes = 0) {
    const { battle } = race
    if (!battle || !race.gp) return
    placeSliders(this.space, battle.out)
    this.extras?.update({
      race,
      battle,
      space: this.space,
      t: this.time,
      dt: Math.min(0.05, Math.max(0.001, frameMs / 1000)),
    })
    this.previewLap = battle.sudden >= 0 ? 2 : 1
    super.update(race, frameMs, panes)
    const dt = Math.min(0.05, Math.max(0.001, frameMs / 1000))
    if (race.tick < this.seen) {
      this.seen = -1
      for (const d of this.directors) d.reset()
    }
    this.captions = []
    this.caption = ''
    race.focus = []
    this.spots = []
    this.portals?.update(race, this.seen, dt)
    for (const e of race.gp.recent ?? race.gp.events)
      if (e.kind === 'portal' && e.tick > this.seen && this.lenses[e.seat])
        carryLens(
          this.lenses[e.seat],
          this.def.portals[e.a],
          this.def.portals[e.b],
        )
    this.seen = race.tick - 1
    this.pops.update(dt)
    this.spare.update(race, this.time, dt)
    this.ring.update(race, this.time, dt)
    // Whoever is out waves, and goes up in a puff.
    for (const d of battle.drivers) {
      const age = d.out < 0 ? -1 : race.tick - d.out
      const was = this.parted[d.seat] ?? -1
      this.parted[d.seat] = age
      if (was < 0 || was > GONE - 6 || age <= GONE - 6 || age > GONE + 60)
        continue
      const k = race.gp.karts.find((o) => o.seat === d.seat)
      if (!k) continue
      this.fx.poof(k.x, k.y, k.z, colorOf((race.looks ?? crew)[d.seat]))
      this.pops.bye(k.x, k.y + 2.1, k.z)
    }
    for (const b of this.bunches.update(race, this.time, dt)) {
      this.pops.add(b)
      this.fx.burst(b.at.x, b.at.y, b.at.z, b.color, b.last)
    }
  }

  protected override shadow(k: GpKart) {
    const own = this.battle!.drivers[k.seat]
    if (own.out >= 0 && this.race!.tick - own.out > GONE) return
    const y = floorAt(this.space, this.roomOfSeat(k.seat), k.x, k.z, k.y)
    let pitch = 0
    let bank = 0
    const sin = Math.sin(k.yaw)
    const cos = Math.cos(k.yaw)
    const f = this.surface.height(k.x + sin, k.z - cos, y)
    const b = this.surface.height(k.x - sin, k.z + cos, y)
    const r = this.surface.height(k.x + cos * 0.7, k.z + sin * 0.7, y)
    const l = this.surface.height(k.x - cos * 0.7, k.z - sin * 0.7, y)
    if (Math.abs(f - b) < 1.6) pitch = Math.atan2(f - b, 2)
    if (Math.abs(r - l) < 1.2) bank = Math.atan2(r - l, 1.4)
    const high = Math.max(0, k.y - y)
    const size = 1 + high * 0.05
    this.decals.add(
      DECAL.shadow,
      k.x,
      y + 0.05,
      k.z,
      k.yaw,
      1.15 * size,
      1.55 * size,
      pitch,
      bank,
      Math.max(0.28, 0.72 - high * 0.03) *
        (this.share?.moving ? Math.min(1, 0.55 + high * 0.2) : 1),
      Math.max(0, 1 - high * 2.5),
    )
  }

  /** Chooses what this camera draws. Call last, just before rendering. */
  protected override look(cam: T.PerspectiveCamera, clear = 0) {
    this.again = () => {
      this.served--
      this.look(cam, clear)
    }
    const pane = this.served++ % 4
    this.sky.eye(cam.position, 0)
    this.applyViewFog(false)
    if (clear) {
      this.fog.near = clear * 0.8
      this.fog.far = clear
      lit.uHazeAt.value.setX(this.fog.near).setY(clear)
    }
    const far = clear || cam.far
    // What one sees through a portal gets no more triangles than a small pane.
    const less = this.split || this.beyond
    const reach = reachOf(this.caps, less)
    const own = this.arenaLook.reach?.(less)
    if (own && this.caps.quality !== 'low') {
      reach.near = Math.min(reach.near, own.near)
      reach.far = Math.min(reach.far, own.far)
    }
    if (this.wide) reach.near = Math.min(reach.near, 5)
    else if (own && this.beyond) reach.near *= 0.6
    // Through a portal one sees no more than fits into its frame.
    const by = this.frame ?? cam
    this.aim(by)
    this.scenery.view(by, far, reach)
    this.around?.view(by, far, {
      near: reach.near,
      far: Math.min(reach.far, own?.around ?? Infinity),
    })
    this.clones.view(cam, this.frustum, far, pane, less, 0)
    this.grass?.view(cam, this.frustum, pane, this.share?.grass)
    this.hazards.view(
      cam,
      this.frustum,
      far,
      less ? 8 : this.caps.detail,
      less ? 0.4 : 1,
      undefined,
      less,
    )
    this.pickups.view(cam, far, less)
    this.bunches.view(
      clock.uHide.value,
      this.pane?.chasing ? this.pane.k.seat : -1,
      cam.position,
      less,
    )
    this.mark.view(this.foe(), cam, this.time)
    this.station = this.pane?.room ?? 0
    this.env?.use(this.station, pane)
  }

  protected override others() {
    return this.portals?.likes() ?? []
  }

  /** One side of a room for its shiny things to mirror. */
  protected override shot(
    gl: T.WebGLRenderer,
    eye: T.PerspectiveCamera,
    _at: Place,
  ) {
    this.sky.eye(eye.position, 0)
    this.applyViewFog(false)
    this.aim(eye)
    const plain = { near: 0, far: 0 }
    this.scenery.view(eye, eye.far, plain)
    this.around?.view(eye, eye.far, plain)
    this.clones.view(eye, this.frustum, eye.far, SPARE, true, 0)
    this.sky.disc(false)
    gl.render(this.scene, eye)
    this.sky.disc(true)
  }

  override camera(
    seat: number,
    cam: T.PerspectiveCamera,
    aspect: number,
    frameMs: number,
  ) {
    const gp = this.race?.gp
    if (!gp) return
    const k = gp.karts.find((x) => x.seat === seat) ?? gp.karts[0]
    if (!k) return
    const dt = Math.min(0.05, Math.max(0.001, frameMs / 1000))
    if (this.watch(seat, cam, aspect, dt)) return
    const st = this.lenses[seat] ?? this.lenses[0]
    const intro =
      gp.flow === 'countdown'
        ? Math.max(
            0,
            1 - gp.countdownTick / Math.max(1, gp.tune.countdownTicks * 0.72),
          )
        : 0
    let room = this.roomOfSeat(k.seat)
    const door = frameLens(
      cam,
      k,
      gp.tune,
      st,
      dt,
      aspect,
      this.reduced,
      this.time,
      this.space,
      room,
      intro * intro * (3 - 2 * intro),
      this.aimed(k),
    )
    if (gp.flow === 'race' && standing(this.race!, k.seat)) {
      // Before the lens steps through a portal: a door more or less makes no
      // difference to what one sees.
      cam.updateMatrixWorld(true)
      this.spots[k.seat] = spotsOf(this.space, this.race!, k, cam)
    }
    if (door >= 0) {
      // Still on the near side: it watches its kart through the portal.
      const { portals } = this.def
      const out = portals[door]
      through(cam, out, portals[out.to])
      room = portals[out.to].room
    }
    cam.updateMatrixWorld(true)
    this.follow(k, cam, room)
  }

  /** Whom the driver of this kart aims at, if both are in the same room. */
  private aimed(k: GpKart) {
    const own = this.battle!.drivers[k.seat]
    if (!own || own.aim < 0) return null
    if (this.roomOfSeat(own.aim) !== own.room) return null
    return this.race!.gp!.karts.find((o) => o.seat === own.aim) ?? null
  }

  /** Where the one is whom the driver of this pane has to pay back. */
  private foe() {
    const { battle, race, pane } = this
    if (!battle || !pane?.chasing || race!.gp!.flow !== 'race') return null
    const seat = battle.drivers[pane.k.seat]?.grudge ?? -1
    if (seat < 0 || !standing(race!, seat)) return null
    const k = race!.gp!.karts.find((o) => o.seat === seat)
    return k && this.roomOfSeat(seat) === pane.room ? k : null
  }

  private stars(): Star[] {
    const race = this.race!
    return race
      .gp!.karts.filter((k) => standing(race, k.seat))
      .map((k) => this.star(k))
  }
  private star(k: GpKart): Star {
    const { seat, x, y, z, vx, vy, vz, yaw } = k
    return { seat, x, y, z, vx, vy, vz, yaw, room: this.roomOfSeat(seat) }
  }

  /**
   * What a pane shows once there is nothing left to drive: first how the last
   * balloon went, then those who are still in it. At the end everyone sees the
   * last pop, and then the winner.
   */
  protected watch(
    seat: number,
    cam: T.PerspectiveCamera,
    aspect: number,
    dt: number,
  ) {
    const race = this.race!
    const gp = race.gp!
    const battle = race.battle!
    const own = battle.drivers[seat]
    const over = gp.flow === 'finish' && gp.flowTick > 7
    const all = seat > 3
    if (!over && !all && (!own || own.balloons > 0)) return false
    const director = this.directors[seat] ?? this.directors[4]
    const kart = (s: number) => gp.karts.find((k) => k.seat === s)
    let final: GpKart | undefined
    if (over) {
      const hit = battle.hits.at(-1)
      const late = gp.flowTick > ENCORE * 0.5 || !hit
      final = kart(late ? (battle.winners[0] ?? 0) : hit.seat)
    } else if (!all && race.tick - own.out < 100) final = kart(seat)
    const star = director.frame(cam, {
      stars: this.stars(),
      t: this.time,
      dt,
      aspect,
      taken: race.focus?.filter((s): s is number => s !== undefined),
      final: final && this.star(final),
      reduced: this.reduced,
    })
    if (!star) return false
    if (!all) race.focus![seat] = star.seat
    const name = names[star.seat]
    if (final) {
      if (over && battle.winners.includes(star.seat))
        this.captions[seat] = name + ' wins!'
    } else this.captions[seat] = name + ' · ' + director.caption
    this.follow(kart(star.seat)!, cam, star.room, false)
    return true
  }

  /** One picture for everybody, for a TV without panes. */
  override direct(cam: T.PerspectiveCamera, aspect: number, ms: number) {
    if (!this.race?.gp) return
    if (this.race.gp.flow === 'countdown') {
      this.camera(this.race.gp.karts[0].seat, cam, aspect, ms)
      return
    }
    this.watch(4, cam, aspect, Math.min(0.05, Math.max(0.001, ms / 1000)))
    this.caption = this.captions[4] ?? ''
  }

  override another(seat: number) {
    this.directors[seat]?.next(this.stars())
  }

  /** Karts that are out are taken away after a moment. */
  protected override showKarts(
    self: GpKart,
    cam: T.PerspectiveCamera,
    chasing: boolean,
  ) {
    super.showKarts(self, cam, chasing)
    const { race } = this
    for (const d of race!.battle!.drivers)
      if (d.out >= 0 && race!.tick - d.out > GONE) {
        this.karts[d.seat]?.rig.show(-1)
        clock.uHide.value.setComponent(d.seat, 1)
      }
  }

  /** Shows the karts to a lens that follows this one. */
  protected follow(
    k: GpKart,
    cam: T.PerspectiveCamera,
    room = this.roomOfSeat(k.seat),
    chasing = true,
  ) {
    this.pane = { k, room, chasing, peep: this.peep(k, cam, room) }
    this.set(cam, room)
    this.served++
  }

  /** Ticks since each seat went out, as of the last frame. */
  private parted: number[] = []
  /** How wide the hole round the kart of each pane is by now, and since when. */
  private peeps: { wide: number; at: number }[] = []
  /**
   * What stands between a lens and its kart thins out, but only while
   * something does: else a wall beside the kart is a whole wall.
   */
  private peep(k: GpKart, cam: T.PerspectiveCamera, room: number) {
    const one = (this.peeps[this.served] ??= { wide: 0, at: this.time })
    const dt = Math.min(0.1, Math.max(0, this.time - one.at))
    one.at = this.time
    const { x, y, z } = cam.position
    // A cat flap that has swung shut behind the kart is in the way as well.
    let hidden = this.def.flaps.some((f, i) => {
      if (f.look !== 'flap') return false
      if (this.race!.tick - this.battle!.flapTick[i] < 55) return false
      const [nx, nz] = [Math.sin(f.yaw), -Math.cos(f.yaw)]
      const a = (x - f.x) * nx + (z - f.z) * nz
      const b = (k.x - f.x) * nx + (k.z - f.z) * nz
      if (a * b >= 0 || Math.abs(b) > 9 || Math.abs(a) > 9) return false
      const u = a / (a - b)
      const across =
        (x + (k.x - x) * u - f.x) * -nz + (z + (k.z - z) * u - f.z) * nx
      return Math.abs(across) < f.w / 2 + 0.5 && y - f.y < f.h + 1
    })
    if (room === this.roomOfSeat(k.seat)) {
      // Bushes and the like are rounder and higher than what stops a kart. In
      // the alleys of the fort a wall is always near, and just as high.
      const loose = this.def.key !== 'fort'
      const wide = loose ? 0.45 : 0.05
      for (const [side, up, less] of [
        [0, 0.5, loose ? 1.1 : 0],
        [0, 1.6, 0],
        [0.7, 0.9, 0],
        [-0.7, 0.9, 0],
      ]) {
        const px = k.x + Math.cos(k.yaw) * side
        const pz = k.z + Math.sin(k.yaw) * side
        const low = Math.max(k.y + 0.6, y - less)
        hidden ||=
          sight(this.space, room, px, k.y + up, pz, x, low, z, wide, false) <
          0.98
      }
    }
    one.wide +=
      ((hidden ? 1.5 : 0) - one.wide) *
      (1 - Math.exp(-dt / (hidden ? 0.05 : 0.2)))
    return one.wide < 0.12 ? 0 : one.wide
  }

  /** Gets everything ready for a lens in this room. */
  private set(cam: T.PerspectiveCamera, room: number) {
    const { k, chasing } = this.pane!
    this.astride(room)
    const here = this.shownAt(k, room)
    lit.uPeep.value.set(
      here.x,
      here.y + 0.9,
      here.z,
      here.near ? this.pane!.peep : 0,
    )
    this.showKarts(k, cam, chasing && room === this.pane!.room)
    const { served } = this
    this.extras?.view?.(cam, room)
    this.look(cam)
    this.served = served
  }

  /** Where a kart shows for lenses in this room: some stand in a portal. */
  private shownAt(k: GpKart, room: number) {
    const home = this.roomOfSeat(k.seat)
    const here = { x: k.x, y: k.y, z: k.z, near: home === room, turn: 0 }
    if (home === room) return here
    const { portals } = this.def
    for (const p of portals) {
      if (p.room !== home || portals[p.to].room !== room) continue
      const [nx, nz] = [Math.sin(p.yaw), -Math.cos(p.yaw)]
      const off = (k.x - p.x) * nx + (k.z - p.z) * nz
      const across = (k.x - p.x) * -nz + (k.z - p.z) * nx
      if (Math.abs(off) > 2.4 || Math.abs(across) > p.w / 2 + 0.4) continue
      const b = { x: k.x, y: k.y, z: k.z, vx: 0, vy: 0, vz: 0, yaw: 0 }
      const turn = carry(p, portals[p.to], b)
      return { x: b.x, y: b.y, z: b.z, near: true, turn }
    }
    return here
  }

  /** Karts that stand in a portal show their other half in the next room. */
  private astride(room: number) {
    if (!this.portals) return
    for (const k of this.race!.gp!.karts) {
      const view = this.karts[k.seat]
      const at = this.shownAt(k, room)
      const moved = (view.root.userData.moved ??= { x: 0, y: 0, z: 0, turn: 0 })
      const [dx, dy, dz] = [at.x - k.x, at.y - k.y, at.z - k.z]
      if (moved.tick !== this.time)
        Object.assign(moved, { x: 0, y: 0, z: 0, turn: 0, tick: this.time })
      if (moved.x === dx && moved.z === dz && moved.turn === at.turn) continue
      view.root.position.x += dx - moved.x
      view.root.position.y += dy - moved.y
      view.root.position.z += dz - moved.z
      view.root.rotation.y -= at.turn - moved.turn
      Object.assign(moved, { x: dx, y: dy, z: dz, turn: at.turn })
      view.rig.pose()
    }
  }

  /**
   * Is this picture one of those that stand in the portals? A door that fills
   * much of the pane is as good as no door.
   */
  private beyond = false
  /** Is it a small one, for a door that nobody is close to? */
  private wide = false
  /** The part of a lens that a portal leaves open. */
  private frame: T.PerspectiveCamera | null = null
  private middle = new T.Vector3()

  /**
   * A small room fits into one fine map of shadows. Nothing in it that stands
   * still ever moves, so the map lasts, however the lenses turn.
   */
  protected override nearby(
    gl: T.WebGLRenderer,
    cam: T.PerspectiveCamera,
    room = this.pane?.room ?? -1,
  ) {
    const o = this.def.rooms[room]
    if (!o?.r || o.r > ROOMY) return super.nearby(gl, cam)
    this.shadows!.over(gl, 4 + room, this.middle.set(o.x, o.y, o.z))
  }

  override draw(
    gl: T.WebGLRenderer,
    cam: T.PerspectiveCamera,
    left: number,
    bottom: number,
    w: number,
    h: number,
  ) {
    const { portals, pane } = this
    if (portals && pane && this.caps.film && Finish.supported(gl)) {
      // The first door of all would show a world without sun or shadows.
      if (!this.frames && this.shadows) this.shade(gl, cam)
      lit.uNear.value = 0
      const turns = !portals.ready ? 2 : this.panes > 1 ? 24 : 6
      this.beyond = true
      if (this.frames++ % turns === 0)
        portals.snap(gl, (lens, room) => {
          this.wide = true
          this.set(lens, room)
          this.wide = false
          if (this.shadows) this.nearby(gl, lens, room)
          gl.render(this.scene, lens)
        })
      portals.peer(
        gl,
        cam,
        pane.room,
        w,
        h,
        this.panes,
        (lens, room, clip, frame, share) => {
          this.frame = frame
          this.beyond = share < 0.2
          this.set(lens, room)
          this.frame = null
          if (this.shadows) this.nearby(gl, lens, room)
          sever(lens, clip)
          gl.render(this.scene, lens)
        },
      )
      this.beyond = false
      this.set(cam, pane.room)
    }
    super.draw(gl, cam, left, bottom, w, h)
  }

  override finishCamera(cam: T.PerspectiveCamera, aspect: number, _ms: number) {
    const { race } = this
    if (!race?.gp) return
    const best = battleOrder(race)[0]?.seat
    const k = race.gp.karts.find((x) => x.seat === best) ?? race.gp.karts[0]
    const a = this.time * 0.6
    cam.position.set(k.x + Math.sin(a) * 6, k.y + 2.6, k.z + Math.cos(a) * 6)
    cam.lookAt(k.x, k.y + 1.3, k.z)
    cam.fov = 55
    cam.aspect = aspect
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld(true)
    this.follow(k, cam, this.roomOfSeat(k.seat), false)
  }

  /** For a camera placed by hand. */
  override followSky(cam: T.PerspectiveCamera, clear = 0) {
    lit.uPeep.value.w = 0
    this.pane = null
    const k = this.race?.gp?.karts[0]
    if (k) this.showKarts(k, cam, false)
    const { x, z } = cam.position
    const near = roomOf(this.def, x, z)
    const { x: rx, z: rz, hx } = this.def.rooms[near]
    this.extras?.view?.(cam, Math.hypot(x - rx, z - rz) < hx ? near : -1)
    this.look(cam, clear)
  }

  override dispose() {
    this.around?.dispose()
    this.portals?.dispose()
    this.extras?.dispose()
    look.gloom = false
    this.bunches.dispose()
    this.pops.dispose()
    this.mark.dispose()
    this.spare.dispose()
    this.ring.dispose()
    look.peep = false
    super.dispose()
  }
}

/** Tilts the near side of a lens's view until it lies in a plane. */
function sever(cam: T.PerspectiveCamera, plane: T.Plane) {
  const p = plane.clone().applyMatrix4(cam.matrixWorldInverse)
  const { elements: m } = cam.projectionMatrix
  const c = new T.Vector4(p.normal.x, p.normal.y, p.normal.z, p.constant)
  // With the lens almost in the plane there is nothing to leave out.
  if (c.w > -0.12) return
  const q = new T.Vector4(
    (Math.sign(c.x) + m[8]) / m[0],
    (Math.sign(c.y) + m[9]) / m[5],
    -1,
    (1 + m[10]) / m[14],
  )
  c.multiplyScalar(2 / c.dot(q))
  m[2] = c.x
  m[6] = c.y
  m[10] = c.z + 1
  m[14] = c.w
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
}

export function roomOf(def: ArenaDef, x: number, z: number) {
  if (def.rooms.length === 1) return 0
  let best = 0
  let gap = Infinity
  def.rooms.forEach((r, i) => {
    const d = Math.hypot(x - r.x, z - r.z) - r.hx
    if (d < gap) {
      gap = d
      best = i
    }
  })
  return best
}

/** Four karts that wait for GO, for trying out how fast this draws. */
export function battleGrid(def: ArenaDef): Race {
  const race = createRace([0, 1, 2, 3], 1)
  const all = [0, 1, 2, 3]
  initBattle(race, {
    arena: def.key,
    klass: 'gp',
    assists: all.map(() => false),
    autoGas: all.map(() => false),
  })
  return race
}

export { standing }
export type { ArenaFrame }
