import * as T from 'three'
import { crew } from '../../contracts/crew'
import { groundHeight, project, segmentIndex } from '../../gp/track'
import type { GpKart, GpTrack } from '../../gp/types'
import type { Race } from '../../sim'
import {
  blankChase,
  type ChaseState,
  frameChase,
  frameFinish,
  frameGrid,
  HORIZON,
  kartOccludesCam,
  underwater,
} from './chase'
import { stageCast } from './cast'
import { Decals, DECAL } from './decals'
import { buildFx } from './fx'
import { cheerOf } from '../mood'
import { buildGpKart, type KartView, poseKart } from './karts'
import { disposeObject } from './mesh'
import { buildPickups } from './pickups'
import { plotCourse, plotFestive } from './plot'
import { capsOf, type GpQuality } from './quality'
import { Shells } from './shells'
import { nearestSample, sightBin } from './sight'
import { SIGHTS } from './sights'
import { Signs } from './signs'
import { buildSky, SkyMix, WATER_FOG } from './sky'
import type { RoadSurface } from './surface'
import type { Theme } from './theme'
import { buildWater, poolAt } from './water'
import { clock, dropGrain, Scenery } from './world'

export type GpWorldOpts = {
  phone?: boolean
  quality?: GpQuality
  reducedMotion?: boolean
  /** Show the Christmas decorations. */
  holiday?: boolean
}

export class GpWorld {
  readonly scene = new T.Scene()
  readonly horizon = HORIZON
  readonly track: GpTrack
  readonly theme: Theme
  /** The corners of the course. */
  readonly bounds: { x0: number; x1: number; z0: number; z1: number }
  private caps
  readonly scenery: Scenery
  private festive: Scenery | null = null
  private surface: RoadSurface
  private sky
  private water
  private hazards
  private pickups
  private decals = new Decals(260)
  private shells = new Shells(48)
  private fx
  private signs: T.Mesh
  private karts: KartView[] = []
  private holiday = false
  private chase: ChaseState[] = [0, 1, 2, 3].map(blankChase)
  private hemi = new T.HemisphereLight()
  private sun = new T.DirectionalLight()
  private fog = new T.Fog('#ffffff', 10, 200)
  private haze = new T.Color()
  private deep = WATER_FOG
  private mix: SkyMix
  private frustum = new T.Frustum()
  private matrix = new T.Matrix4()
  /** Holds a kart with its wings, or with the eagle above it. */
  private ball = new T.Sphere(new T.Vector3(), 6)
  private previewLap = 0
  private reduced = false
  private time = 0
  private race: Race | null = null
  private under = false
  private split = false
  /** Cameras served in the last frame, and so far in this one. */
  private panes = 0
  private served = 0

  constructor(track: GpTrack, opts: GpWorldOpts = {}) {
    this.track = track
    this.caps = capsOf(!!opts.phone, opts.quality)
    this.reduced = !!opts.reducedMotion
    this.holiday = !!opts.holiday
    const { phone } = this.caps
    // Everything is placed in world space, so three need not walk the scene.
    this.scene.matrixWorldAutoUpdate = false
    this.scene.fog = this.fog
    this.scene.add(this.hemi, this.sun)

    const signs = new Signs()
    const { plot, stage, theme, surface } = plotCourse(track, this.caps, signs)
    this.theme = theme
    this.bounds = stage.land
    this.surface = surface
    this.mix = new SkyMix(theme.sky.laps)
    this.deep = theme.water?.fog ?? WATER_FOG
    this.scenery = new Scenery(plot, this.caps.detail, phone, SIGHTS[track.key])
    const trim = opts.holiday && plotFestive(stage, theme)
    if (trim) {
      this.festive = new Scenery(trim, this.caps.detail, phone)
      this.scene.add(this.festive.mesh)
    }
    this.signs = signs.build()
    this.water = buildWater(stage, theme, SIGHTS[track.key]?.water)
    this.sky = buildSky(this.mix, theme.sky.horizon)
    this.hazards = stageCast(track, theme.cast(stage, phone))
    this.pickups = buildPickups(track, phone, this.holiday)
    this.fx = buildFx(track, this.caps, theme, this.decals, this.shells)
    this.scene.add(
      this.scenery.mesh,
      this.signs,
      this.water.mesh,
      this.sky.mesh,
      this.hazards.root,
      this.pickups.root,
      this.decals.mesh,
      this.shells.mesh,
      this.fx.motes.mesh,
    )
    this.seat(crew)
    this.scene.updateMatrixWorld(true)
    this.weather(1, 0)
  }

  /** Puts these drivers in their karts. Those who stay are left alone. */
  private seat(looks: readonly number[]) {
    looks.forEach((look, i) => {
      const old = this.karts[i]
      if (old?.look === look) return
      if (old)
        for (const mesh of old.rig.meshes) {
          mesh.removeFromParent()
          mesh.geometry.dispose()
        }
      const k = buildGpKart(look, this.caps.phone, this.holiday)
      this.karts[i] = k
      k.rig.addTo(this.scene)
    })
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

  update(race: Race, frameMs: number) {
    const gp = race.gp
    if (!gp) return
    this.seat(race.looks ?? crew)
    const fresh = !this.race || race.tick < this.race.tick
    this.race = race
    const dt = Math.min(0.05, Math.max(0.001, frameMs / 1000))
    this.time += dt
    const t = this.time
    clock.uTime.value = t
    const lap = Math.max(1, gp.leaderLap || 1)
    this.weather(this.previewLap || lap, fresh ? 0 : dt)

    if (this.served) this.panes = this.served
    this.served = 0
    const panes =
      this.panes ||
      race.karts.filter((k) => !race.views || race.views.includes(k.seat))
        .length
    this.split = panes > 2 && !this.caps.phone
    this.decals.begin()
    this.shells.begin()
    for (const k of gp.karts) {
      const view = this.karts[k.seat]
      if (!view) continue
      view.cheer = cheerOf(race, k.seat)
      poseKart(view, k, race.tick, t, dt, this.surface)
      this.decals.owner = k.seat
      this.shadow(k)
    }
    this.decals.owner = -1
    const frame = {
      tick: Math.max(0, race.tick - 1),
      on: gp.hazards !== false && !gp.school,
      lap,
      t,
      dt,
    }
    const poses = this.hazards.update(frame, gp.klass)
    const loose = gp.projectiles ?? []
    this.pickups.update(t, gp.boxes, gp.coins, gp.karts, loose, this.decals)
    this.fx.update(
      gp.karts,
      loose,
      poses,
      gp.recent ?? gp.events ?? [],
      race.tick,
      t,
      dt,
      this.mix.rain,
      frame,
    )
    this.decals.end()
    this.shells.end()
  }

  /** A soft shadow straight below, on the road or on the river. */
  private shadow(k: GpKart) {
    const { track } = this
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
    } else {
      const i = segmentIndex(track, k.wrapS)
      const hit = project(track, k.x, k.y, k.z, i, track.samples[i].level)
      y = groundHeight(track, hit, k.y)
      if (k.y > 0 && poolAt(track, hit.s)) y = Math.max(y, 0.04)
    }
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
      Math.max(0.28, 0.72 - high * 0.03),
    )
  }

  /** Notes what this camera has in view. */
  private aim(cam: T.PerspectiveCamera) {
    cam.updateMatrixWorld()
    this.frustum.setFromProjectionMatrix(
      this.matrix.multiplyMatrices(
        cam.projectionMatrix,
        cam.matrixWorldInverse,
      ),
    )
  }

  /** Karts at full detail near the lens; rivals in the way step aside. */
  private showKarts(self: GpKart, cam: T.PerspectiveCamera, chasing: boolean) {
    const gp = this.race!.gp!
    const { x: cx, y: cy, z: cz } = cam.position
    const grid =
      gp.flow === 'countdown' || gp.flow === 'flyover' || gp.flow === 'sting'
    const fx = Math.sin(self.yaw)
    const fz = -Math.cos(self.yaw)
    const hide = clock.uHide.value.set(1, 1, 1, 1)
    this.aim(cam)
    for (const view of this.karts) view.rig.show(-1)
    for (const k of gp.karts) {
      const view = this.karts[k.seat]
      if (!view) continue
      const d = Math.hypot(k.x - cx, k.y - cy, k.z - cz)
      if (k.seat !== self.seat) {
        const behind = grid && (k.x - self.x) * -fx + (k.z - self.z) * -fz > 1
        if (d > this.fog.far) continue
        if (
          chasing &&
          (behind ||
            kartOccludesCam(cx, cy, cz, self.x, self.y, self.z, k.x, k.y, k.z))
        )
          continue
      }
      hide.setComponent(k.seat, 0)
      this.ball.center.set(k.x, k.y + 1, k.z)
      if (!this.frustum.intersectsSphere(this.ball)) continue
      // A smaller pane shows the same detail from nearer by.
      const [full, fair] = this.split ? [14, 28] : [16, 34]
      view.rig.show(k.seat === self.seat || d < full ? 0 : d < fair ? 1 : 2)
    }
  }

  /** Chooses what this camera draws. Call last, just before rendering. */
  private look(cam: T.PerspectiveCamera, clear = 0, near?: number) {
    const pane = this.served++ % 4
    const { x, y, z } = cam.position
    const i = nearestSample(this.track, x, y, z, near)
    this.applyViewFog(underwater(this.track, this.track.samples[i].s, y))
    // An overview from far above looks through the haze.
    if (clear) {
      this.fog.near = clear * 0.8
      this.fog.far = clear
    }
    this.aim(cam)
    const far = this.fog.far
    const { detail } = this.caps
    const bin = clear ? -1 : sightBin(this.track, i, x, y, z)
    // Haze hides nothing from the sky behind it, so hills stay to the horizon.
    const horizon = this.under || bin < 0 ? far : cam.far
    // Off the course the list says nothing. A lone view can afford it all.
    const whole = this.split ? detail : Infinity
    this.scenery.view(cam, horizon, whole, bin, pane)
    this.festive?.view(cam, horizon, detail, -1, pane)
    this.water.view(cam, far, this.under ? 1 : 0, bin)
    this.hazards.view(cam, this.frustum, far, detail)
    this.pickups.view(cam, far)
    this.sky.mesh.visible = !this.under
    this.signs.visible = !this.under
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
    this.showKarts(k, cam, true)
    this.look(cam, 0, k.wrapS)
  }

  finishCamera(cam: T.PerspectiveCamera, aspect: number, _frameMs: number) {
    const k = this.race?.gp?.karts[0]
    if (!k) return
    frameFinish(cam, k, this.time, aspect)
    this.showKarts(k, cam, true)
    this.look(cam, 0, k.wrapS)
  }

  /** For a camera placed by hand. `clear` is how far it sees, if not usual. */
  followSky(cam: T.PerspectiveCamera, clear = 0) {
    const k = this.race?.gp?.karts[0]
    if (k) this.showKarts(k, cam, false)
    this.look(cam, clear)
  }

  applyViewFog(under: boolean | number) {
    this.under = Number(under) > 0.5
    const { mix } = this
    if (this.under) {
      this.fog.color.copy(this.haze)
      this.fog.near = this.deep.near
      this.fog.far = this.deep.far
      this.hemi.intensity = mix.hemiPower * 0.92
      this.sun.intensity = mix.sunPower * 0.5
    } else {
      this.fog.color.copy(mix.fog)
      this.fog.near = mix.near
      this.fog.far = mix.far
      this.hemi.intensity = mix.hemiPower
      this.sun.intensity = mix.sunPower
    }
    this.scene.background = this.fog.color
  }

  applyLap(lap: number) {
    this.weather(lap, 0)
  }

  /** Moves the sky toward this lap's weather; at once when `dt` is 0. */
  private weather(lap: number, dt: number) {
    const { mix } = this
    if (!mix.step(lap, dt || 1, !dt)) return
    this.haze.set(this.deep.color).lerp(mix.fog, 0.12)
    this.hemi.color.copy(mix.hemiSky)
    this.hemi.groundColor.copy(mix.hemiGround)
    this.sun.color.copy(mix.sun)
    this.sun.position.copy(mix.dir).multiplyScalar(100)
    this.sun.updateMatrixWorld()
    clock.uRain.value = mix.rain
    clock.uSky.value.copy(mix.horizon)
    this.water.tint(mix.sun)
    this.sky.refresh()
  }

  dispose() {
    disposeObject(this.scene)
    this.scenery.dispose()
    this.festive?.dispose()
    dropGrain()
  }
}

export type { GpQuality }
export { capsOf }
