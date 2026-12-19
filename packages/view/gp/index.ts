import * as T from 'three'
import type { Race } from '../../sim'
import type { GpTrack } from '../../gp/types'
import { buildCourse } from './course'
import { buildLandmarks } from './props'
import { buildFlora } from './flora'
import { buildSky, LAP_SKY, WATER_FOG } from './sky'
import { buildWater } from './water'
import { buildHazards } from './hazards'
import { buildGpKart, poseKart, type KartView } from './karts'
import { buildPickups } from './pickups'
import { buildFx } from './fx'
import { buildLife } from './life'
import {
  blankChase,
  frameChase,
  frameFinish,
  frameGrid,
  kartOccludesCam,
  type ChaseState,
} from './chase'
import { capsOf, type GpQuality } from './quality'
import { disposeObject } from './mesh'

export type GpWorldOpts = {
  phone?: boolean
  quality?: GpQuality
  reducedMotion?: boolean
}

export class GpWorld {
  readonly scene = new T.Scene()
  readonly track: GpTrack
  private caps
  private course
  private flora!: T.Group
  private sky
  private water
  private hazards
  private pickups
  private fx
  private life
  private karts: KartView[] = []
  private chase: ChaseState[] = [
    blankChase(),
    blankChase(),
    blankChase(),
    blankChase(),
  ]
  private glide = [0, 0, 0, 0]
  private prop = [0, 0, 0, 0]
  private hemi: T.HemisphereLight
  private sun: T.DirectionalLight
  private fog: T.Fog
  private previewLap = 0
  private reduced = false
  private time = 0
  private lastCam = new T.Vector3()
  private race: Race | null = null
  private under = false

  constructor(track: GpTrack, opts: GpWorldOpts = {}) {
    this.track = track
    this.caps = capsOf(!!opts.phone, opts.quality)
    this.reduced = !!opts.reducedMotion
    const pal = LAP_SKY[0]
    this.fog = new T.Fog(pal.fog, pal.near, pal.far)
    this.scene.fog = this.fog
    this.scene.background = new T.Color(pal.horizon)
    this.hemi = new T.HemisphereLight(pal.hemiSky, pal.hemiGround, 2.0)
    this.sun = new T.DirectionalLight(pal.sun, 2.25)
    this.sun.position.set(-45, 100, -35)
    this.scene.add(this.hemi, this.sun)
    this.sky = buildSky()
    this.scene.add(this.sky.mesh)
    this.course = buildCourse(track)
    this.scene.add(this.course.root)
    this.scene.add(buildLandmarks(track))
    this.flora = buildFlora(track, this.caps)
    this.scene.add(this.flora)
    this.water = buildWater(track, this.caps)
    this.scene.add(this.water.root)
    this.hazards = buildHazards(track)
    this.scene.add(this.hazards.root)
    this.pickups = buildPickups(track)
    this.scene.add(this.pickups.root)
    this.fx = buildFx(this.caps)
    this.scene.add(this.fx.root)
    this.life = buildLife(track)
    this.scene.add(this.life.root)
    for (let i = 0; i < 4; i++) {
      const k = buildGpKart(i)
      this.karts.push(k)
      this.scene.add(k.root)
    }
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
    this.race = race
    const dt = Math.min(0.05, Math.max(0.001, frameMs / 1000))
    this.time += dt
    const lap = this.previewLap || Math.max(1, gp.leaderLap || 1)
    this.applyLap(lap)
    const t = this.time
    for (let i = 0; i < gp.karts.length && i < 4; i++) {
      const k = gp.karts[i]
      const view = this.karts[k.seat] ?? this.karts[i]
      const wantGlide = k.mode === 'glide' ? 1 : 0
      const wantProp = k.inWater ? 1 : 0
      this.glide[k.seat] +=
        (wantGlide - this.glide[k.seat]) * Math.min(1, dt * 6)
      this.prop[k.seat] += (wantProp - this.prop[k.seat]) * Math.min(1, dt * 8)
      poseKart(view, k, race.tick, t, this.glide[k.seat], this.prop[k.seat])
      view.root.visible = true
    }
    this.hazards.update(
      race.tick,
      gp.hazards ?? true,
      Math.max(1, gp.leaderLap || 1),
      t,
    )
    this.pickups.update(t, gp.boxes, gp.coins)
    this.water.update(t, lap, false, gp.karts)
    this.course.setWet(lap)
    this.life.update(t)
    this.life.root.visible = !this.under
    this.hazards.root.visible = !this.under
    this.pickups.root.visible = !this.under
    this.fx.update(
      gp.karts,
      gp.projectiles ?? [],
      t,
      lap,
      this.lastCam.x,
      this.lastCam.y,
      this.lastCam.z,
      gp.events,
      gp.boxes,
      gp.coins,
    )
    this.fx.snapshot()
    void dt
  }

  private restorePane() {
    for (const view of this.karts) view.root.visible = true
    this.fx.restore()
  }

  private cullPane(
    seat: number,
    cam: T.PerspectiveCamera,
    selfX: number,
    selfY: number,
    selfZ: number,
  ) {
    this.restorePane()
    const gp = this.race?.gp
    if (!gp) return
    const hidden: { x: number; y: number; z: number }[] = []
    const cx = cam.position.x
    const cy = cam.position.y
    const cz = cam.position.z
    const self = gp.karts.find((k) => k.seat === seat) ?? gp.karts[0]
    const grid =
      gp.flow === 'countdown' || gp.flow === 'flyover' || gp.flow === 'sting'
    const fx = self ? Math.sin(self.yaw) : 0
    const fz = self ? -Math.cos(self.yaw) : -1
    for (const other of gp.karts) {
      if (other.seat === seat) continue
      const behind =
        grid && (other.x - selfX) * -fx + (other.z - selfZ) * -fz > 1
      if (
        !behind &&
        !kartOccludesCam(
          cx,
          cy,
          cz,
          selfX,
          selfY,
          selfZ,
          other.x,
          other.y,
          other.z,
        )
      )
        continue
      const view = this.karts[other.seat]
      if (view) view.root.visible = false
      hidden.push({ x: other.x, y: other.y, z: other.z })
    }
    this.fx.hideNear(cx, cy, cz, 2.8, hidden)
  }

  camera(
    seat: number,
    cam: T.PerspectiveCamera,
    aspect: number,
    frameMs: number,
  ) {
    const race = this.race
    const gp = race?.gp
    if (!gp) return
    const k = gp.karts.find((x) => x.seat === seat) ?? gp.karts[0]
    if (!k) return
    const dt = Math.min(0.05, Math.max(0.001, frameMs / 1000))
    const grid =
      gp.flow === 'countdown' || gp.flow === 'flyover' || gp.flow === 'sting'
    if (grid) frameGrid(cam, k, this.chase[seat] ?? this.chase[0], aspect)
    else
      frameChase(
        cam,
        k,
        gp.tune,
        this.chase[seat] ?? this.chase[0],
        dt,
        aspect,
        this.reduced,
        this.time,
      )
    this.lastCam.copy(cam.position)
    this.cullPane(k.seat, cam, k.x, k.y, k.z)
    this.pickups.hideNear(cam.position.x, cam.position.y, cam.position.z)
    this.applyViewFog(!!k.inWater)
    this.sky.follow(cam, this.fog.far)
    this.water.followCam(cam)
  }

  followSky(cam: T.PerspectiveCamera) {
    this.restorePane()
    this.lastCam.copy(cam.position)
    this.sky.follow(cam, this.fog.far)
    this.water.followCam(cam)
    this.pickups.hideNear(cam.position.x, cam.position.y, cam.position.z)
  }

  applyViewFog(under: boolean) {
    this.under = under
    if (under) {
      this.fog.color.set(WATER_FOG.color)
      this.fog.near = WATER_FOG.near
      this.fog.far = WATER_FOG.far
      this.scene.background = this.fog.color
      this.flora.visible = false
      this.life.root.visible = false
      this.pickups.root.visible = false
      this.hazards.root.visible = false
      this.sky.setVisible(false)
      this.hemi.intensity = 1.15
      this.sun.intensity = 0.55
      this.water.update(
        this.time,
        this.previewLap || 1,
        true,
        this.race?.gp?.karts,
      )
      return
    }
    this.flora.visible = true
    this.life.root.visible = true
    this.pickups.root.visible = true
    this.hazards.root.visible = true
    this.sky.setVisible(true)
    this.hemi.intensity = 2.0
    this.sun.intensity = 2.25
    const lap = this.previewLap || Math.max(1, this.race?.gp?.leaderLap || 1)
    this.applyLap(lap)
  }

  finishCamera(cam: T.PerspectiveCamera, aspect: number, frameMs: number) {
    const gp = this.race?.gp
    if (!gp) return
    const k = gp.karts[0]
    if (!k) return
    void frameMs
    frameFinish(cam, k, this.time, aspect)
    this.lastCam.copy(cam.position)
    this.cullPane(k.seat, cam, k.x, k.y, k.z)
    this.applyViewFog(!!k.inWater)
    this.sky.follow(cam, this.fog.far)
    this.water.followCam(cam)
  }

  applyLap(lap: number) {
    const pal = LAP_SKY[Math.max(0, Math.min(2, lap - 1))]
    this.fog.color.set(pal.fog)
    this.fog.near = pal.near
    this.fog.far = pal.far
    this.scene.background = new T.Color(pal.horizon)
    this.hemi.color.set(pal.hemiSky)
    this.hemi.groundColor.set(pal.hemiGround)
    this.sun.color.set(pal.sun)
    this.sky.setLap(lap)
  }

  dispose() {
    disposeObject(this.scene)
  }
}

export type { GpQuality }
export { capsOf }
