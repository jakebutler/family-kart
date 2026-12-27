import { compiled } from './compile'
import * as T from 'three'
import { crew, names } from '../../contracts/crew'
import { inBall } from '../../gp/rides/ball'
import { locate } from '../../gp/rides/mag'
import { groundHeight, project, segmentIndex } from '../../gp/track'
import { Flyover } from './flyover'
import type { GpKart, GpTrack } from '../../gp/types'
import { initGp } from '../../gp/race'
import { defaultTune } from '../../gp/tune'
import { createRace, type Race } from '../../sim'
import {
  blankChase,
  type ChaseState,
  frameChase,
  frameFinish,
  frameGrid,
  HORIZON,
  coverOf,
  kartOccludesCam,
  leaving,
  shownAt,
  underwater,
} from './chase'
import { stageCast } from './cast'
import { Daylight } from './daylight'
import { spanAt } from './course'
import { Decals, DECAL } from './decals'
import { type Place, STILL, Surroundings } from './env'
import { buildFx } from './fx'
import { Acting } from './acting'
import { fading, scanAt } from './coat'
import { GpGhost } from './ghost'
import { Grass } from './grass'
import { posed } from './doll'
import { gpKartSteps, type KartView, poseKart, showKart } from './karts'
import type { Trim } from './governor'
import type { Lamps } from './lamps'
import { lean } from './lean'
import { lit, look } from './light'
import { disposeObject, pen } from './mesh'
import { buildPickups } from './pickups'
import { plotFestive, plotSteps } from './plot'
import { blankFinishing, Finish, type Work } from './post'
import {
  capsOf,
  type Film,
  type GpQuality,
  type PaneFilm,
  paneFilm,
} from './quality'
import { AHEAD, CAST_REACH, CASTS, SunShadow } from './shadow'
import { Shells } from './shells'
import { nearestSample } from './sight'
import { Signs } from './signs'
import { skinsOf } from './skins'
import { buildSky, type LapSky, SkyMix, WATER_FOG, within } from './sky'
import {
  type Alive,
  patiently,
  rush,
  type Run,
  type Steps,
  stroll,
} from './steps'
import { notePipes } from './pipes'
import { courseStage, roams } from './course-stage'
import { Director, SHOTS, type Star } from './director'
import { rollOut } from './rollout'
import type { RoadSurface } from './surface'
import type { Stage } from './stage'
import type { Theme } from './theme'
import { ballHeart, buildToys } from './toys'
import { poolAt } from './land'
import { buildWater } from './water'
import { Scenery } from './scenery'
import { CHUNK, fineOf, reachOf } from './tiles'
import { clock, dropGrain, sceneryMaterial, Sieve, SPARE } from './world'
import { Clones } from './clones'

/**
 * Pixels along the film of each of three or four panes, against a pane that is
 * alone. The finish sharpens them, so that is hard to see.
 */
const SMALL = 0.85
const ALL: Work = { bloom: 4, shade: true, air: true, mirror: true }

export type GpWorldOpts = {
  phone?: boolean
  quality?: GpQuality
  reducedMotion?: boolean
  /** Adds to the course before it is built: a trial prop, or lamps. */
  dress?: (stage: Stage) => void
  /** One sky for every lap, in place of the theme's. */
  sky?: LapSky
  /** Show the Christmas decorations. */
  holiday?: boolean
}

const asStar = ({ seat, x, y, z, vx, vy, vz, yaw }: GpKart): Star => ({
  seat,
  x,
  y,
  z,
  vx,
  vy,
  vz,
  yaw,
  room: 0,
})

export class GpWorld {
  readonly scene = new T.Scene()
  readonly horizon = HORIZON
  readonly track: GpTrack
  theme!: Theme
  /** The corners of the course. */
  bounds!: { x0: number; x1: number; z0: number; z1: number }
  protected caps
  scenery!: Scenery
  protected festive: Scenery | null = null
  protected clones!: Clones
  protected surface!: RoadSurface
  protected sky!: ReturnType<typeof buildSky>
  protected water!: ReturnType<typeof buildWater>
  protected hazards!: ReturnType<typeof stageCast>
  protected pickups!: ReturnType<typeof buildPickups>
  protected toys!: ReturnType<typeof buildToys>
  /** Hazards that somebody ran into, and when. */
  protected struck = new Map<number, number>()
  protected boarded = new Map<number, number>()
  /** Ticks of the last goal in each net, and all goals of each seat. */
  protected scored = new Map<number, number>()
  protected tally = [0, 0, 0, 0]
  protected decals!: Decals
  protected shells!: Shells
  protected fx!: ReturnType<typeof buildFx>
  protected signs!: T.Group
  /** Does the course have a place where nothing of the rest is seen? */
  private worlds = false
  protected karts: KartView[] = []
  protected holiday = false
  protected ghost: GpGhost | null = null
  protected chase: ChaseState[] = [0, 1, 2, 3].map(blankChase)
  /** How much of each rival a pane shows: seat of the pane, seat of the rival. */
  private thin = [0, 1, 2, 3].map(() => ({
    at: 0,
    of: [1, 1, 1, 1],
    stays: [true, true, true, true],
  }))
  protected day!: Daylight
  protected fog = new T.Fog('#ffffff', 10, 200)
  protected haze = new T.Color()
  protected deep = WATER_FOG
  /** The sky of this lap, and what one place makes of it. */
  protected mix!: SkyMix
  protected here!: SkyMix
  private hereKey = ''
  protected frustum = new T.Frustum()
  protected matrix = new T.Matrix4()
  /** Holds a kart with its wings, or with the eagle above it. */
  protected ball = new T.Sphere(new T.Vector3(), 6)
  protected toward = new T.Vector3()
  protected changing = false
  protected lap = 1
  protected previewLap = 0
  protected reduced = false
  protected time = 0
  protected race: Race | null = null
  protected under = false
  protected split = false
  /** Cameras served in the last frame, and so far in this one. */
  protected panes = 0
  protected acting = new Acting()
  /** Where an X-ray tunnel begins and ends, if there is one. */
  private xray?: readonly [number, number]
  protected served = 0
  protected lamps!: Lamps
  protected grass: Grass | null = null
  protected shadows: SunShadow | null = null
  protected env: Surroundings | null = null
  /** Goes over the last camera's choice once more. */
  protected again = () => {}
  /** Draws all that shiny things mirror at once, for pictures. */
  sharp = false
  /**
   * Finds out what hides what before anything is painted. Apple's chips do that
   * by themselves, and would only draw all shapes twice.
   */
  sift = true
  private sieve = new Sieve()
  /** Pixels along the film of a pane, against those on the canvas. */
  fineness = 1
  /** Is the picture made on a film first? */
  get filmed() {
    return !!this.finish
  }
  /** 0..1: how fast the edges of the next pane streak past. */
  protected streak = 0
  protected rushes = [0, 0, 0, 0]
  protected finish: Finish | null = null
  protected film = blankFinishing()
  /** Whom the pane shows and how, when that is worth saying. */
  caption = ''
  /** The same for the pane of each seat, once its driver only watches. */
  captions: string[] = []
  /** How much of the film's work is left out to keep the game smooth. */
  trim: Trim = 0
  /** What each pane gets of it in this frame. */
  protected share: PaneFilm | null = null
  /** Frames since the shadows of the scenery were last drawn. */
  protected still = 99
  protected subject = new T.Vector3()
  /** Where on the lap the last camera was. */
  protected station = 0

  constructor(track: GpTrack, opts: GpWorldOpts = {}, run: Run = rush) {
    this.track = track
    this.caps = capsOf(!!opts.phone, opts.quality)
    this.reduced = !!opts.reducedMotion
    this.holiday = !!opts.holiday
    const { phone, film } = this.caps
    look.fine = !!film
    look.skin = film?.skin ?? 0
    // Everything is placed in world space, so three need not walk the scene.
    this.scene.matrixWorldAutoUpdate = false
    this.scene.fog = this.fog
    run(this.raise(track, opts, phone, film))
  }

  /**
   * The same in slices, with time for the browser in between. Nothing else may
   * be built or drawn from this folder until it is done.
   */
  static steps(track: GpTrack, opts: GpWorldOpts = {}): Steps<GpWorld> {
    return patiently((run) => new GpWorld(track, opts, run))
  }

  /** Builds everything. */
  protected *raise(
    track: GpTrack,
    opts: GpWorldOpts,
    phone: boolean,
    film: Film | null,
  ): Steps<void> {
    // Models that move are as round as the scenery.
    pen.fine = fineOf(this.caps)
    const signs = new Signs()
    const plan = yield* plotSteps(track, this.caps, signs)
    const { plot, stage, theme, surface } = plan
    this.theme = theme
    this.worlds = !!theme.sky.places?.some((p) => p.apart)
    this.bounds = stage.land
    this.surface = surface
    this.mix = new SkyMix(opts.sky ? [opts.sky] : theme.sky.laps)
    this.here = new SkyMix(this.mix.laps)
    this.day = new Daylight(this.here, !!film)
    this.scene.add(this.day.hemi, this.day.sun)
    this.deep = theme.water?.fog ?? WATER_FOG
    this.lamps = plot.lamps
    plot.rooms = theme.rooms ?? []
    opts.dress?.(stage)
    // Christmas lights shine on the course too, so they come before the lamps.
    const trim = opts.holiday && (yield* plotFestive(stage, theme))
    yield 'decks'
    yield* plot.lamps.paint()
    yield 'lamps'
    this.scenery = yield* patiently((run) => new Scenery(plot, phone, run))
    yield 'scenery'
    if (trim) {
      trim.rooms = plot.rooms
      this.festive = yield* patiently((run) => new Scenery(trim, phone, run))
      this.scene.add(this.festive.mesh)
    }
    const stamps = [...this.scenery.stamps, ...(this.festive?.stamps ?? [])]
    this.clones = yield* patiently(
      (run) =>
        new Clones(
          stamps,
          this.caps,
          (fading) => sceneryMaterial(true, fading ? 'CLONE_FADING' : 'CLONED'),
          run,
        ),
    )
    this.scene.add(this.clones.group)
    this.signs = signs.build(
      this.worlds
        ? (x, y, z) =>
            plot.seenFrom(
              Math.floor(
                track.samples[nearestSample(track, x, y, z)].s / CHUNK,
              ),
            )
        : undefined,
    )
    yield 'signs'
    this.water = buildWater(stage, theme)
    this.sky = buildSky(this.here, theme.sky.horizon)
    yield 'water'
    const cast = theme.cast(stage, phone)
    this.hazards = stageCast(track, 'actors' in cast ? cast : yield* cast)
    yield 'cast'
    this.pickups = buildPickups(track, phone, this.holiday)
    this.toys = buildToys(track, theme.toys, phone)
    // Karts choose for themselves.
    pen.fine = 0
    this.decals = new Decals(320)
    this.shells = new Shells(phone ? 48 : 96)
    this.fx = buildFx(track, this.caps, theme, this.decals, this.shells)
    if (film) {
      const { solid } = this.scenery
      yield 'effects'
      this.grass = yield* patiently(
        (run) =>
          new Grass(
            solid,
            track,
            plot.turf,
            film.grass,
            run,
            this.scenery.wards,
          ),
      )
      this.scene.add(this.grass.mesh)
      const floor = new T.Box2()
      for (const p of track.samples)
        floor.expandByPoint(new T.Vector2(p.x, p.z))
      floor.expandByScalar(48)
      this.shadows = new SunShadow(
        solid,
        floor,
        film.sun,
        film.near,
        film.mid,
        this.scenery.cast,
      )
      if (this.festive) this.shadows.also(this.festive.solid, this.festive.cast)
      for (const c of this.clones.casters())
        this.shadows.also(c.geo, c.cull, true)
      this.env = new Surroundings(track, film.env, (s, y) =>
        underwater(track, s, y),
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
    )
    const { hemi, sun } = this.day
    for (const o of [this.scenery, this.festive, this.water, this.sky])
      o?.mesh.layers.enable(STILL)
    for (const o of [this.signs, hemi, sun]) o.layers.enable(STILL)
    // Three looks all shaders up again whenever the number of lights changes,
    // so the map of moving shadows, which needs none, gets them too.
    for (const o of [hemi, sun]) o.layers.enable(CASTS)
    this.xray = theme.xray
    if (theme.xray) scanAt(track, theme.xray)
    for (const [i, look] of crew.entries()) {
      yield* this.sitting(look, i)
      yield 'kart'
    }
    this.scene.updateMatrixWorld(true)
    this.weather(1, 0)
  }

  /** Puts these drivers in their karts. Those who stay are left alone. */
  protected seat(looks: readonly number[]) {
    looks.forEach((look, i) => this.sit(look, i))
  }
  protected sit(look: number, i: number) {
    rush(this.sitting(look, i))
  }
  protected *sitting(look: number, i: number): Steps<void> {
    const old = this.karts[i]
    if (old?.look === look) return
    old?.rig.dispose()
    const k = yield* gpKartSteps(
      look,
      this.caps.quality,
      this.holiday,
      false,
      !!this.xray,
    )
    this.karts[i] = k
    k.rig.addTo(this.scene)
  }

  setPreviewLap(lap: number) {
    this.previewLap = lap
  }

  setReducedMotion(on: boolean) {
    this.reduced = on
  }

  setUnderwater(on: boolean) {
    this.applyViewFog(on)
  }

  /** `panes` is how many cameras will be served, if that is known. */
  update(played: Race, frameMs: number, panes = 0) {
    const race = rollOut(played, this.track)
    const gp = race.gp
    if (!gp) return
    this.seat(race.looks ?? crew)
    const fresh = !this.race || race.tick < this.race.tick
    this.race = race
    const dt = Math.min(0.05, Math.max(0.001, frameMs / 1000))
    this.time += dt
    const t = this.time
    clock.uTime.value = t
    // A preview shows the hazards of its lap too, not only the weather.
    const lap = this.previewLap || Math.max(1, gp.leaderLap || 1)
    this.lap = lap
    this.weather(lap, fresh ? 0 : dt)

    if (this.served) this.panes = this.served
    this.served = 0
    posed.clear()
    const many =
      panes ||
      this.panes ||
      race.karts.filter((k) => !race.views || race.views.includes(k.seat))
        .length
    this.split = many > 2 && !this.caps.phone
    this.plan()
    this.decals.begin()
    this.shells.begin()
    this.acting.update(race, gp, this.track)
    for (const k of gp.karts) {
      const view = this.karts[k.seat]
      if (!view) continue
      view.part = this.acting.of(k.seat)
      poseKart(view, k, race.tick, t, dt, this.surface, this.track)
      if (this.xray) {
        const [s0, s1] = this.xray
        view.rig.scan(k.wrapS > s0 - 9 && k.wrapS < s1 + 9)
      }
      notePipes(k.seat, view)
      this.decals.owner = k.seat
      this.shadow(k)
      this.beam(k, view)
    }
    this.decals.owner = -1
    this.ghost = GpGhost.show(
      this.ghost,
      this.scene,
      race,
      t,
      dt,
      this.surface,
      this.caps.phone,
    )
    if (fresh) {
      this.struck.clear()
      this.boarded.clear()
      this.scored.clear()
      this.tally.fill(0)
    }
    for (const e of gp.recent ?? gp.events)
      if (e.kind === 'flipper' || e.kind === 'bumper')
        this.struck.set(e.b, e.tick)
      else if (e.kind === 'enter') this.boarded.set(e.b, e.tick)
      else if (e.kind === 'goal' && this.scored.get(e.a) !== e.tick) {
        this.scored.set(e.a, e.tick)
        this.tally[e.seat]++
      }
    const frame = {
      tick: Math.max(0, race.tick - 1),
      on: gp.hazards !== false && !gp.school,
      lap,
      t,
      dt,
      boarded: (ride: number) =>
        (race.tick - (this.boarded.get(ride) ?? -Infinity)) / 60,
      goals: gp.goals,
      scored: (goal: number) =>
        (race.tick - (this.scored.get(goal) ?? -Infinity)) / 60,
      tally: this.tally,
      struck: (id: number) => {
        const since = race.tick - (this.struck.get(id) ?? -99)
        return Math.max(0, 1 - since / 20)
      },
    }
    const poses = this.hazards.update(frame, gp.klass)
    const loose = gp.projectiles ?? []
    this.toys.update(
      gp,
      t,
      dt,
      (k, out) => ballHeart(this.track, k, out),
      this.decals,
    )
    this.pickups.update(
      t,
      gp.boxes,
      gp.coins,
      gp.karts,
      loose,
      this.decals,
      lap,
    )
    this.fx.update(
      gp.karts,
      loose,
      poses,
      gp.recent ?? gp.events ?? [],
      race.tick,
      t,
      dt,
      this.mix.rain,
      this.mix.snow,
      frame,
    )
    this.decals.end()
    this.shells.end()
  }

  /** Decides what each pane gets of the film's work. */
  protected plan() {
    const { film } = this.caps
    this.still++
    if (!film) return
    this.share = paneFilm(film, this.split, this.trim)
    lit.uSoft.value = this.share.soft ? 1 : 0
    // A quarter of the screen shows the same thing at half the size.
    if (this.split) lit.uPlain.value.set(24, 40)
    else lit.uPlain.value.set(60, 100)
    lit.uSmall.value = this.split ? 2 : 1
    lit.uCalm.value = this.split ? 1 : 0
    // Four karts throw up dust and sparks in each other's views too.
    const more = this.caps.more ?? 1
    this.fx.motes.more = this.split ? Math.ceil(more / 2) : more
    this.fx.weather.share = this.split ? 0.5 : 1
    if (!this.share.moving) lit.uNear.value = 0
  }

  /** Points a kart's headlights. They only show at night: see `showKarts`. */
  protected beam(k: GpKart, view: KartView) {
    if (k.flat) {
      const { position, quaternion } = view.root
      const from = this.toward.set(0, 0.62, -1).applyQuaternion(quaternion)
      const { x, y, z } = from.add(position)
      lit.uBeam.value[k.seat].set(x, y, z, 0)
      lit.uBeamTo.value[k.seat].set(0, -0.09, -1).applyQuaternion(quaternion)
      lit.uBeamTo.value[k.seat].normalize()
      return
    }
    const nose = view.root.rotation.x - 0.09
    const x = Math.sin(k.yaw)
    const z = -Math.cos(k.yaw)
    const { x: px, y, z: pz } = view.root.position
    lit.uBeam.value[k.seat].set(px + x, y + 0.62, pz + z, 0)
    lit.uBeamTo.value[k.seat]
      .set(x * Math.cos(nose), Math.sin(nose), z * Math.cos(nose))
      .normalize()
  }

  /** A soft shadow straight below, on the road or on the river. */
  protected shadow(k: GpKart) {
    const { track } = this
    if (k.flat && k.mode !== 'rescue') {
      const { up } = locate(track, k, k.wrapS)
      lean(k)
      this.blot(k, k.y - up, Math.max(0, up), 0, 0)
      lean(null)
      return
    }
    let y = this.surface.height(k.x, k.z, k.y)
    let pitch = 0
    let bank = 0
    if (Number.isFinite(y)) {
      const sin = Math.sin(k.yaw)
      const cos = Math.cos(k.yaw)
      const f = this.surface.height(k.x + sin, k.z - cos, y)
      const b = this.surface.height(k.x - sin, k.z + cos, y)
      const r = this.surface.height(k.x + cos * 0.7, k.z + sin * 0.7, y)
      const l = this.surface.height(k.x - cos * 0.7, k.z - sin * 0.7, y)
      if (Number.isFinite(f - b)) pitch = Math.atan2(f - b, 2)
      if (Number.isFinite(r - l)) bank = Math.atan2(r - l, 1.4)
      if (inBall(track, k)) y += 0.08
    } else {
      const i = segmentIndex(track, k.wrapS)
      const hit = project(track, k.x, k.y, k.z, i, track.samples[i].level)
      if (spanAt(this.theme, hit.s)?.open) return
      y = groundHeight(track, hit, k.y)
      if (k.y > 0 && poolAt(track, hit.s)) y = Math.max(y, 0.04)
    }
    this.blot(k, y, Math.max(0, k.y - y), pitch, bank)
  }

  private blot(
    k: GpKart,
    y: number,
    high: number,
    pitch: number,
    bank: number,
  ) {
    const round = inBall(this.track, k)
    const size = 1 + high * 0.05
    this.decals.add(
      DECAL.shadow,
      k.x,
      y + 0.05,
      k.z,
      k.yaw,
      (round ? 1.3 : 1.15) * size,
      (round ? 1.3 : 1.55) * size,
      pitch,
      bank,
      // The sun draws the true shadow. This one is for contact, and for where
      // a kart in the air will land.
      Math.max(0.28, 0.72 - high * 0.03) *
        (this.share?.moving ? Math.min(1, 0.55 + high * 0.2) : 1),
      Math.max(0, 1 - high * 2.5),
    )
  }

  /** Notes what this camera has in view. */
  protected aim(cam: T.PerspectiveCamera) {
    cam.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(
      this.matrix.multiplyMatrices(
        cam.projectionMatrix,
        cam.matrixWorldInverse,
      ),
    )
  }

  /** Karts at full detail near the lens; rivals in the way step aside. */
  protected showKarts(
    self: GpKart,
    cam: T.PerspectiveCamera,
    chasing: boolean,
  ) {
    const gp = this.race!.gp!
    const { x: cx, y: cy, z: cz } = cam.position
    const grid =
      gp.flow === 'countdown' || gp.flow === 'flyover' || gp.flow === 'sting'
    const fx = Math.sin(self.yaw)
    const fz = -Math.cos(self.yaw)
    const hide = clock.uHide.value.set(1, 1, 1, 1)
    clock.uMine.value = self.seat + 1
    this.aim(cam)
    for (const view of this.karts) view.rig.show(-1)
    const thin = this.thin[self.seat] ?? this.thin[0]
    const now = clock.uTime.value
    const dt = Math.abs(now - thin.at)
    thin.at = now
    for (const k of gp.karts) {
      const view = this.karts[k.seat]
      if (!view) continue
      const d = Math.hypot(k.x - cx, k.y - cy, k.z - cz)
      // A light from behind the lens would look like a lamp on the camera.
      const beam = lit.uBeam.value[k.seat]
      beam.w = 0
      if (k.seat !== self.seat) {
        const up = this.chase[self.seat]?.mag
          ? this.chase[self.seat].up
          : undefined
        const behind = grid && (k.x - self.x) * -fx + (k.z - self.z) * -fz > 1
        if (d > this.fog.far) continue
        if (chasing && behind) continue
        const hidden =
          chasing &&
          kartOccludesCam(cx, cy, cz, self.x, self.y, self.z, k.x, k.y, k.z, up)
        const stays =
          !chasing ||
          (!hidden && shownAt(coverOf(cam, view.root), thin.stays[k.seat]))
        thin.stays[k.seat] = stays
        thin.of[k.seat] = leaving(thin.of[k.seat], stays, dt)
      } else thin.of[k.seat] = 1
      const left = thin.of[k.seat]
      view.rig.fade(left)
      if (left < 0.03) continue
      hide.setComponent(k.seat, 1 - left)
      cam.getWorldDirection(this.toward)
      const ahead =
        (k.x - cx) * this.toward.x +
        (k.y - cy) * this.toward.y +
        (k.z - cz) * this.toward.z
      beam.w = 2.4 * T.MathUtils.clamp((ahead - 1) / 3, 0, 1)
      this.ball.center.set(k.x, k.y + 1, k.z)
      if (!this.frustum.intersectsSphere(this.ball)) continue
      const own = k.seat === self.seat
      // A quarter of the screen has fewer pixels than the finest have corners.
      const fine = this.split
        ? own || d < 22
          ? 2
          : 4
        : d < 7 || own
          ? 0
          : d < 11
            ? 1
            : d < 28
              ? 2
              : 4
      // Three metres for its size.
      showKart(view, fine, d < CAST_REACH + 3, this.split)
    }
  }

  /** Chooses what this camera draws. Call last, just before rendering. */
  protected look(cam: T.PerspectiveCamera, clear = 0, near?: number) {
    this.again = () => {
      this.served--
      this.look(cam, clear, near)
    }
    const pane = this.served++ % 4
    const { x, y, z } = cam.position
    const i = nearestSample(this.track, x, y, z, near)
    this.breathe(near ?? this.track.samples[i].s, cam.position)
    this.applyViewFog(underwater(this.track, this.track.samples[i].s, y))
    const { gp } = this.race ?? {}
    this.grass?.update(this.here.hemiSky, this.day.skyPower, gp?.karts ?? [])
    // An overview from far above looks through the haze.
    if (clear) {
      this.fog.near = clear * 0.8
      this.fog.far = clear
      lit.uHazeAt.value.setX(this.fog.near).setY(clear)
    }
    this.aim(cam)
    const far = this.fog.far
    const { detail } = this.caps
    // Haze hides nothing from the sky behind it, so hills stay to the horizon.
    const horizon = this.under || clear ? far : cam.far
    const reach = reachOf(this.caps, this.split)
    const room = this.scenery.roomAt(this.track.samples[i].s)
    this.scenery.view(cam, horizon, reach, room)
    this.clones.view(cam, this.frustum, horizon, pane, this.split, room)
    if (this.grass && !this.under)
      this.grass.view(cam, this.frustum, pane, this.share?.grass, room)
    else if (this.grass) this.grass.mesh.visible = false
    this.festive?.view(cam, horizon, reach, room)
    this.water.view(cam, far, this.under ? 1 : 0)
    this.water.mesh.visible = this.away < 0.95 && !this.dry
    // What moves about in another world would show as specks far off.
    const apart = this.away > 0.05
    const span = apart ? [y - 130, Infinity] : [-Infinity, y + 110]
    this.hazards.view(
      cam,
      this.frustum,
      far,
      // Few of its pixels are left in a quarter of the screen.
      this.split ? 8 : detail,
      1,
      this.worlds ? span : undefined,
      this.split,
    )
    this.pickups.view(cam, apart ? Math.min(far, 170) : far, this.split)
    this.toys.view(cam, apart ? Math.min(far, 150) : far, this.split)
    this.sky.mesh.visible = !this.under
    this.signs.visible = !this.under
    this.readable(room)
    this.env?.use(this.track.samples[i].s, pane)
    this.station = this.track.samples[i].s
  }

  /** One side of the still world round a place, for shiny things to mirror. */
  protected shot(gl: T.WebGLRenderer, eye: T.PerspectiveCamera, at: Place) {
    this.breathe(at.s, at.pos)
    this.applyViewFog(at.under)
    const { x, y, z } = at.pos
    const far = Math.min(this.fog.far, 170)
    const plain = { near: 0, far: 30 }
    const room = this.scenery.roomAt(at.s)
    this.scenery.view(eye, far, plain, room)
    this.festive?.view(eye, far, plain, room)
    this.aim(eye)
    this.clones.view(eye, this.frustum, far, SPARE, true, room)
    this.water.view(eye, far, at.under ? 1 : 0)
    this.water.mesh.visible = this.away < 0.95 && !this.dry
    this.sky.mesh.visible = this.signs.visible = !at.under
    this.readable(room)
    this.sky.disc(false)
    gl.render(this.scene, eye)
    this.sky.disc(true)
  }

  /** Leaves out the signs that nobody can see from this room. */
  private readable(room: number) {
    for (const o of this.signs.children)
      o.visible = !room || !!(o.userData.rooms & room)
  }

  /** How much of a world apart the lens sees: from there no sea shows. */
  private away = 0
  private dry = false

  /** Gives the next picture the air of the place that it is taken from. */
  protected breathe(s: number, eye: T.Vector3) {
    const { places } = this.theme.sky
    if (!places) return this.sky.eye(eye, 0)
    const { lapLength } = this.track
    const lap = Math.max(1, this.lap)
    const near = places.flatMap((p, i) => {
      const u = +within(p, s, eye.y, lapLength).toFixed(2)
      return u ? [{ p, u, i }] : []
    })
    this.away = near.find(({ p }) => p.apart)?.u ?? 0
    this.dry = near.some(({ p }) => p.dry)
    this.sky.eye(eye, this.away)
    const key = near.map(({ i, u }) => i + ':' + u).join() + '|' + lap
    if (key === this.hereKey) return
    this.hereKey = key
    this.here.like(this.mix)
    const { last, part } = this.mix
    for (const { p, u } of near) {
      if (typeof p.air !== 'function') {
        this.here.toward(p.air, u)
        continue
      }
      const air = p.air(lap)
      if (part >= 1) {
        this.here.toward(air, u)
        continue
      }
      // A new lap changes a place as slowly as it does the sky, for those who
      // are still far behind whoever began it.
      const empty = !Object.keys(air).length
      this.here.toward(p.air(last), empty ? u * (1 - part) : u)
      this.here.toward(air, u * part)
    }
    this.day.refresh()
    this.sky.refresh()
  }

  /** Does a little for what shiny things mirror, or all of it if `sharp`. */
  private mirror(gl: T.WebGLRenderer) {
    const { env } = this
    if (!env) return
    const shot = (eye: T.PerspectiveCamera, at: Place) => this.shot(gl, eye, at)
    if (this.sharp) {
      this.shadows?.refresh(gl, this.mix.dir)
      env.now(gl, shot, this.station)
    } else if (this.served > 1 || !env.tick(gl, shot)) return
    this.again()
  }

  /**
   * Draws what `camera`, `finishCamera` or `followSky` just set up into one part
   * of the canvas, given in pixels from its lower left corner. Call it once for
   * each pane.
   */
  draw(
    gl: T.WebGLRenderer,
    cam: T.PerspectiveCamera,
    left: number,
    bottom: number,
    w: number,
    h: number,
  ) {
    const { film } = this.caps
    if (!film || !Finish.supported(gl)) {
      gl.setScissor(left, bottom, w, h)
      gl.setViewport(left, bottom, w, h)
      gl.render(this.scene, cam)
      return
    }
    this.finish ??= this.lab(film)
    this.skin(gl)
    this.limber(gl)
    this.mirror(gl)
    this.shade(gl, cam)
    const k = Math.min(1, this.fineness) * (this.split ? SMALL : 1)
    const pane = (this.served + 3) % 4
    this.finish.begin(gl, Math.round(w * k), Math.round(h * k), pane)
    this.paint(gl, cam)
    const { film: f, under, deep } = this
    this.day.grade(f, under)
    f.wobble = under && !this.reduced ? 0.0022 : 0
    f.time = this.time
    f.rush = this.reduced ? 0 : this.streak
    f.cut = this.sharp
    const hot = this.reduced ? [] : this.hot(cam)
    f.heat = hot.map((h) => h.at)
    // Whose exhaust it is stays sharp too.
    f.hot = hot.map((h) => h.far + 2.6)
    if (under) this.finish.breeze(0.024, deep.far * 0.8, 0, 0.02, true)
    else this.day.breeze(this.finish)
    this.finish.end(gl, cam, left, bottom, w, h, f, this.share!, pane)
    f.focus = 0
  }

  /** What stands still and can hide something. */
  private get hiding() {
    const all = [this.scenery.mesh, this.clones.group.children].flat()
    if (this.festive) all.push(this.festive.mesh)
    return all as T.Mesh[]
  }

  /** Draws the scene as `cam` sees it, and what is hidden only roughly. */
  private paint(gl: T.WebGLRenderer, cam: T.PerspectiveCamera) {
    const { scene } = this
    if (!this.sift) return gl.render(scene, cam)
    const back = scene.background
    this.sieve.lend(this.hiding, back as T.Color, (bare) =>
      gl.render(bare, cam),
    )
    // That has cleared the film already.
    scene.background = null
    gl.render(scene, cam)
    scene.background = back
  }

  /** Where on this pane the air shimmers. */
  private hot(cam: T.PerspectiveCamera) {
    const tall = Math.tan(T.MathUtils.degToRad(cam.fov / 2))
    return this.fx.heats
      .flatMap(({ x, y, z, size, k }) => {
        const at = this.subject
          .set(x, y, z)
          .applyMatrix4(cam.matrixWorldInverse)
        const far = -at.z
        if (far < 1.5 || far > 60) return []
        const r = size / far / tall / 2
        at.applyMatrix4(cam.projectionMatrix)
        if (Math.abs(at.x) > 1.3 || Math.abs(at.y) > 1.3) return []
        const [u, v] = [at.x / 2 + 0.5, at.y / 2 + 0.5]
        return [{ at: new T.Vector4(u, v, r, Math.min(1, k)), far }]
      })
      .sort((a, b) => b.at.z - a.at.z)
      .slice(0, 4)
  }

  private lab(film: Film) {
    // Things that let light through leave the share of ambient light alone.
    this.scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      for (const m of [o.material].flat() as T.Material[])
        if (m.transparent && m.blending === T.NormalBlending)
          Object.assign(m, {
            blending: T.CustomBlending,
            blendSrc: T.SrcAlphaFactor,
            blendDst: T.OneMinusSrcAlphaFactor,
            blendSrcAlpha: T.ZeroFactor,
            blendDstAlpha: T.OneMinusSrcAlphaFactor,
          })
    })
    return new Finish(film.samples, film.bloom, film.rich)
  }

  /**
   * Hands over how everybody stands before a pane begins. A chip that
   * draws in tiles must put a half-done picture away for each new texture and
   * fetch it again, and there are up to twenty of them in a pane.
   */
  private limber(gl: T.WebGLRenderer) {
    for (const { boneTexture } of posed)
      if (boneTexture) gl.initTexture(boneTexture)
    posed.clear()
  }

  /** Surfaces of `skins.ts`, in case nobody has asked for them before. */
  private skin(gl: T.WebGLRenderer) {
    const skins = skinsOf(gl, look.skin)
    if (!skins.done) rush(skins.paint(gl))
    lit.uSkin.value = skins.skin.texture
    lit.uTone.value = skins.tone.texture
  }

  /** The fine shadows of what stands still round this lens. */
  protected nearby(gl: T.WebGLRenderer, cam: T.PerspectiveCamera) {
    cam.getWorldDirection(this.subject)
    const pane = (this.served + 3) % 4
    const { position } = cam
    this.shadows!.close(gl, pane, position, this.subject, this.split)
  }

  /** Brings the shadows up to date for the pane that comes next. */
  protected shade(gl: T.WebGLRenderer, cam: T.PerspectiveCamera) {
    if (!this.shadows) return
    // While the sun moves from one lap to the next, a few times a second will
    // do for all the shadows of the scenery.
    if (
      this.still > (this.split || this.trim ? 7 : 4) &&
      this.shadows.refresh(gl, this.mix.dir)
    )
      this.still = 0
    this.nearby(gl, cam)
    if (this.share?.moving === false) return
    // What moves is most worth a shadow a little ahead of the lens.
    cam.getWorldDirection(this.subject)
    this.subject.y *= 0.5
    this.subject.normalize().multiplyScalar(AHEAD).add(cam.position)
    this.shadows.follow(gl, this.scene, this.mix.dir, this.subject)
  }

  /**
   * Makes every shader, buffer and texture that a race may ask for, so that
   * none of them holds up a frame later. Call it while nobody drives, before
   * the panes are drawn. Later calls cost next to nothing.
   */
  warm(gl: T.WebGLRenderer, cam: T.PerspectiveCamera) {
    this.aside(gl)
    // All shaders at once: drivers build them side by side.
    gl.compile(this.scene, cam)
    this.sieve.lend(this.hiding, null, (bare) => gl.compile(bare, cam))
    rush(this.rehearse(gl, cam))
  }

  /** The same without holding up the browser. Draw nothing until it is done. */
  async warmly(gl: T.WebGLRenderer, cam: T.PerspectiveCamera, alive: Alive) {
    const film = this.aside(gl)
    const skins = film && skinsOf(gl, look.skin)
    const all = Promise.all([
      skins && skins.ready(gl),
      film && this.env?.ready(gl),
      compiled(gl, this.scene, cam),
      this.outlined(gl, cam),
      film && this.finish!.ready(gl),
      this.shadows?.ready(gl),
    ])
    alive.leave?.()
    await all
    if (!alive()) throw Error('No longer wanted')
    alive.enter?.()
    if (skins) await stroll(skins.paint(gl), alive)
    await stroll(this.rehearse(gl, cam), alive)
  }

  /** Has the driver build what `sift` needs, and waits for it. */
  private outlined(gl: T.WebGLRenderer, cam: T.PerspectiveCamera) {
    let wait: Promise<void> | undefined
    this.sieve.lend(this.hiding, null, (bare) => {
      wait = compiled(gl, bare, cam)
    })
    return wait
  }

  /** Points the renderer at a few pixels: enough for a driver to get ready. */
  protected aside(gl: T.WebGLRenderer) {
    const { film } = this.caps
    gl.setScissor(0, 0, 16, 16)
    gl.setViewport(0, 0, 16, 16)
    if (!film || !Finish.supported(gl)) return false
    this.finish ??= this.lab(film)
    this.finish.begin(gl, 16, 16)
    return true
  }

  /** Pictures of another make than the film of a pane that things go into. */
  protected others(): T.WebGLRenderTarget[] {
    return []
  }

  /** Draws each thing once, even what no driver has met yet. */
  protected *rehearse(
    gl: T.WebGLRenderer,
    cam: T.PerspectiveCamera,
  ): Steps<void> {
    const { scene } = this
    const undo: (() => void)[] = []
    const cast: T.Object3D[] = []
    scene.traverse((o) => {
      const { visible, frustumCulled } = o
      o.visible = true
      o.frustumCulled = false
      undo.push(() => Object.assign(o, { visible, frustumCulled }))
      if (o instanceof T.Sprite) cast.push(o)
      if (!(o instanceof T.Mesh)) return
      cast.push(o)
      const geo = o.geometry as T.InstancedBufferGeometry
      if (o instanceof T.InstancedMesh && !o.count) {
        o.count = 1
        undo.push(() => (o.count = 0))
      }
      if (geo.isInstancedBufferGeometry && !geo.instanceCount) {
        geo.instanceCount = 1
        undo.push(() => (geo.instanceCount = 0))
      }
      if (Array.isArray(o.material) && !geo.groups.length) {
        geo.addGroup(0, 3, 0)
        undo.push(() => geo.clearGroups())
      }
    })
    const film = this.aside(gl)
    if (film) {
      this.skin(gl)
      yield 'rehearsal'
      this.shadows?.refresh(gl, this.mix.dir)
      yield 'first sun map'
      this.shade(gl, cam)
      yield 'first shadows'
      this.aside(gl)
    }
    if (this.sift && film) {
      const near = this.hiding
      for (const o of near) o.visible = true
      this.sieve.lend(near, null, (bare) => gl.render(bare, cam))
      yield 'first outlines'
    }
    for (const o of cast) o.visible = false
    const faded = new Set<string>()
    const main = gl.getRenderTarget()
    const others = main ? this.others() : []
    const known = new Set<string>()
    /** The first of each surface goes into every kind of picture. */
    const shoot = (mark: string) => {
      gl.render(scene, cam)
      if (known.has(mark)) return
      known.add(mark)
      for (const t of others) {
        gl.setRenderTarget(t)
        gl.render(scene, cam)
      }
      if (others.length) gl.setRenderTarget(main)
    }
    for (const o of cast) {
      o.visible = true
      // Whoever comes too near to a lens fades. All coats of a kind are one
      // shader, so one of each will do.
      const { material: mat } = o as T.Mesh<T.BufferGeometry, T.Material>
      // Three calls a thing that is drawn many times over a mesh as well.
      const make = o instanceof T.InstancedMesh ? 'many ' : o.type
      shoot(make + [mat].flat()[0].uuid)
      const fade = fading.get(mat)
      const kind = fade && make + mat.customProgramCacheKey()
      if (kind && !mat.transparent && !faded.has(kind)) {
        faded.add(kind)
        fade(true)
        shoot(kind)
        fade(false)
      }
      o.visible = false
      yield 'first ' + o.type
    }
    for (const t of others) t.dispose()
    if (this.finish) this.finish.end(gl, cam, 0, 0, 16, 16, this.film, ALL)
    gl.setRenderTarget(null)
    for (const f of undo) f()
  }

  camera(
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
    if (this.spectate(seat, cam, aspect, dt)) return
    const state = this.chase[seat] ?? this.chase[0]
    if (gp.flow === 'countdown' || gp.flow === 'flyover' || gp.flow === 'sting')
      frameGrid(cam, k, state, aspect)
    else
      frameChase(
        cam,
        k,
        gp.tune,
        state,
        dt,
        aspect,
        this.reduced,
        this.time,
        this.track,
      )
    const fast = k.boostTicks > 0 ? Math.min(1, Math.hypot(k.vx, k.vz) / 30) : 0
    const old = this.rushes[seat] ?? 0
    this.streak = this.rushes[seat] =
      old + (fast - old) * (1 - Math.exp(-dt * (fast > old ? 9 : 3)))
    this.showKarts(k, cam, true)
    this.look(cam, 0, k.wrapS)
  }

  private spectators: { director: Director; since: number }[] = []

  /**
   * Over the line, a pane first turns round its driver and then follows those
   * who still race, from changing angles.
   */
  private spectate(
    seat: number,
    cam: T.PerspectiveCamera,
    aspect: number,
    dt: number,
  ) {
    const race = this.race!
    const home = race.karts.find((k) => k.seat === seat)
    this.captions[seat] = ''
    if (!home || home.finish === null || race.karts.length < 2) {
      if (this.spectators[seat]) this.spectators[seat].since = 0
      return false
    }
    const me = race.gp!.karts.find((k) => k.seat === seat)!
    const left = this.racing()
    const { since } = this.spectator(seat)
    const cheer = since < 3.4 || !left.length
    if (cheer && !roams(me)) {
      this.spectator(seat).since += dt
      return false
    }
    return this.roam(seat, cam, aspect, dt, left, cheer ? me : undefined)
  }

  private spectator(n: number) {
    return (this.spectators[n] ??= {
      director: new Director(
        courseStage(this.track, () => this.race!.gp!.karts),
        n,
      ),
      since: 0,
    })
  }

  /** Those who are still on their way. */
  private racing() {
    const { karts, gp } = this.race!
    return gp!.karts.filter((k) => {
      const o = karts.find((r) => r.seat === k.seat)!
      return o.finish === null && !o.retired
    })
  }

  /** Lets director `n` choose the picture. False if there is nobody to see. */
  private roam(
    n: number,
    cam: T.PerspectiveCamera,
    aspect: number,
    dt: number,
    karts: readonly GpKart[],
    final?: GpKart,
  ) {
    const one = this.spectator(n)
    const { director } = one
    if (!one.since) director.reset()
    one.since += dt
    const followed = karts.find((k) => k.seat === director.seat)
    let k = followed
    let how: string = SHOTS.chase
    const { reduced, time } = this
    if (final || !followed || roams(followed)) {
      const seen = director.frame(cam, {
        stars: karts.map(asStar),
        t: time,
        dt,
        aspect,
        taken: this.spectators.flatMap((s, i) =>
          s?.since && i !== n ? [s.director.seat] : [],
        ),
        final: final && asStar(final),
        faces: n === 4 && this.hero >= 0,
        reduced,
      })
      if (!seen) return false
      k = this.race!.gp!.karts.find((o) => o.seat === seen.seat)!
      how = director.caption
    } else {
      // Where a lens cannot go by itself the usual one takes over.
      const { tune } = this.race!.gp!
      const state = this.chase[n % 4]
      frameChase(
        cam,
        followed,
        tune,
        state,
        dt,
        aspect,
        reduced,
        time,
        this.track,
      )
    }
    if (!final) this.captions[n] = names[k!.seat] + ' · ' + how
    this.streak = 0
    if (n < 4) this.rushes[n] = 0
    this.showKarts(k!, cam, false)
    this.look(cam, 0, k!.wrapS)
    return true
  }

  finishCamera(cam: T.PerspectiveCamera, aspect: number, _frameMs: number) {
    const k = this.race?.gp?.karts[0]
    if (!k) return
    frameFinish(cam, k, this.time, aspect)
    this.streak = 0
    this.film.focus = 8
    this.film.soft = 1
    this.showKarts(k, cam, true)
    this.look(cam, 0, k.wrapS)
  }

  /** One picture for everybody, for a TV without panes. */
  direct(cam: T.PerspectiveCamera, aspect: number, frameMs: number) {
    const gp = this.race?.gp
    const dt = Math.min(0.05, Math.max(0.001, frameMs / 1000))
    // A highlight is about one of them.
    const star = gp?.karts.find((k) => k.seat === this.hero)
    const cast = star ? [star] : this.racing()
    if ((star || gp?.flow === 'race') && this.roam(4, cam, aspect, dt, cast)) {
      this.caption = this.captions[4]
      return
    }
    if (this.spectators[4]) this.spectators[4].since = 0
    this.camera(gp?.karts[0]?.seat ?? 0, cam, aspect, frameMs)
    this.caption = SHOTS.chase
  }

  /** The only one that the picture for everybody follows, or -1. */
  hero = -1
  private flyover?: Flyover
  /** The look round before the race. */
  get flight() {
    return (this.flyover ??= new Flyover(
      this.track,
      this.reduced,
      this.theme.reel,
    ))
  }
  fly(cam: T.PerspectiveCamera, t: number) {
    const karts = this.race?.gp?.karts
    if (!karts?.length) return
    this.flight.aim(cam, t, karts)
    this.streak = 0
    cam.updateMatrixWorld()
    this.showKarts(karts[0], cam, false)
    this.look(cam)
  }

  /** Somebody who only watches would like to see another driver. */
  another(seat: number) {
    this.spectators[seat]?.director.next(this.racing().map(asStar))
  }

  /** For a camera placed by hand. `clear` is how far it sees, if not usual. */
  followSky(cam: T.PerspectiveCamera, clear = 0) {
    this.streak = 0
    const k = this.race?.gp?.karts[0]
    if (k) this.showKarts(k, cam, false)
    this.look(cam, clear)
  }

  applyViewFog(under: boolean | number) {
    this.under = Number(under) > 0.5
    const mix = this.here
    if (this.under) {
      this.fog.color.copy(this.haze)
      this.fog.near = this.deep.near
      this.fog.far = this.deep.far
    } else {
      this.fog.color.copy(mix.fog)
      this.fog.near = mix.near
      this.fog.far = mix.far
    }
    this.day.power(this.under)
    this.scene.background = this.fog.color
    lit.uHaze.value.copy(this.fog.color)
    lit.uHazeAt.value.setX(this.fog.near).setY(this.fog.far)
  }

  applyLap(lap: number) {
    this.weather(lap, 0)
  }

  /** Moves the sky toward this lap's weather; at once when `dt` is 0. */
  protected weather(lap: number, dt: number) {
    const { mix, env } = this
    if (!mix.step(lap, dt || 1, !dt)) {
      // The new sky has settled, so everything mirrors it.
      if (this.changing && env) env.age++
      this.changing = false
      return
    }
    this.changing = !!dt
    if (!dt && env) env.age++
    if (!dt) this.still = 99
    this.haze.set(this.deep.color).lerp(mix.fog, 0.12)
    this.here.like(mix)
    this.hereKey = ''
    this.day.refresh()
    this.water.tint(mix.sun)
    this.sky.refresh()
  }

  dispose() {
    this.ghost?.dispose()
    disposeObject(this.scene)
    this.scenery.dispose()
    this.clones.dispose()
    this.grass?.dispose()
    this.shadows?.dispose()
    this.env?.dispose()
    this.finish?.dispose()
    this.lamps.dispose()
    this.festive?.dispose()
    for (const b of lit.uBeam.value) b.w = 0
    dropGrain()
  }
}

export type { GpQuality }
export { capsOf }
export { lease, type Lease } from './lease'
export { Pace } from './pace'
export { breathe, longest, stroll } from './steps'

/** Four karts that wait on the grid, for trying out how fast this draws. */
export function gridOf(track: GpTrack): Race {
  const race = createRace([0, 1, 2, 3], 1)
  const all = [0, 1, 2, 3]
  initGp(race, track, {
    klass: 'gp',
    laps: 3,
    hazards: true,
    tune: defaultTune(),
    liveTune: false,
    assists: all.map(() => false),
    autoGas: all.map(() => false),
  })
  return race
}
