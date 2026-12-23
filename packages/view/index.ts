import { crew } from '../contracts/crew'
import { season } from '../contracts/holiday'
import { sideSparks } from './bumps'
import { districtOf } from './district'
import { GhostKart } from './ghost'
import * as T from 'three'
import { ArenaView } from './arena'
import { Festival } from './festival2'
import { gifts } from './gifts'
import { giftRows } from '../sim'
import { buildCourse } from './course'
import { batch, box } from './geometry'
import { course, pose, LENGTH, RADIUS, type Race, type Kart } from '../sim'
import { buildKart, dropKart } from './kart'
import { cheerOf } from './mood'
import { buildRoad } from './road'
import { skyline } from './sky'
import { forest } from './trees'
import { pennants } from './festival'
import {
  direct,
  frameCamera,
  finishShot,
  frameFinish,
  type FinishCue,
} from './camera'

import { arch, checkpoint } from './arch'
import { gpTrack } from '../gp/session'
import type { GpWorld } from './gp'

let GpWorldClass: typeof GpWorld | undefined
export async function prepareGpView() {
  GpWorldClass ??= (await import('./gp')).GpWorld
}

export class Track {
  canvas: HTMLCanvasElement
  scene = new T.Scene()
  renderer: T.WebGLRenderer
  cameras = Array.from(
    { length: 4 },
    () => new T.PerspectiveCamera(61, 1, 0.1, 250),
  )
  private looks: number[] = []
  drivers: T.Group[] = []
  bodies: T.Group[] = []
  wheels: T.Group[] = []
  private sky = skyline()
  private ghost = new GhostKart(this.scene)
  private arena?: ArenaView
  private festival?: Festival
  private bumps: ReturnType<typeof sideSparks>[] = []
  private poses: ReturnType<typeof buildKart>['animate'][] = []
  caption = ''
  scale = 1
  private setStart?: (show: boolean) => void
  private fence: WebGLSync | null = null
  private gpWorld?: GpWorld
  private lastDraw = 0
  animateGifts?: (tick: number) => void
  /** Built with the Christmas decorations. */
  readonly festive = season.on
  /** `quality` is for a Grand Prix: 'medium' helps a slower computer. */
  constructor(
    canvas: HTMLCanvasElement,
    handset = false,
    quality: 'high' | 'medium' | 'low' = handset ? 'low' : 'high',
  ) {
    this.canvas = canvas
    const gp = gpTrack()
    this.renderer = new T.WebGLRenderer({
      canvas,
      // A Grand Prix smooths its edges before the picture reaches the canvas.
      antialias: !handset && !gp,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.autoClear = false
    if (gp) {
      if (!GpWorldClass) throw Error('GP view is not loaded')
      this.gpWorld = new GpWorldClass(gp, {
        phone: handset,
        quality,
        holiday: season.on,
        reducedMotion:
          typeof matchMedia === 'function' &&
          matchMedia('(prefers-reduced-motion: reduce)').matches,
      })
      this.scene = this.gpWorld.scene
      for (const camera of this.cameras) {
        camera.near = 0.12
        camera.far = this.gpWorld.horizon
      }
      return
    }
    const scene = this.scene
    scene.background = new T.Color(0x2a7fe8)
    scene.add(this.sky)
    const area = districtOf(course)
    scene.fog =
      area === 'forest'
        ? new T.Fog(0xc6e9dd, 17, 94)
        : area === 'retro'
          ? new T.Fog(0xffaeaf, 32, 131)
          : new T.Fog(0xc9f3ff, 42, 153)
    // Stop drawing districts past opaque fog. Scale the entire panorama
    // relative to the camera eye so its apparent size stays constant.
    if (area === 'forest' || area === 'retro' || area === 'airport') {
      const far = scene.fog.far + 18
      this.sky.scale.setScalar(far / 174)
      for (const camera of this.cameras) camera.far = far
    }
    scene.add(new T.HemisphereLight(0xfffafa, 0xacc6ff, 2.0))
    const sun = new T.DirectionalLight(
      area === 'retro' ? 0xffc490 : 0xfff3d8,
      2.25,
    )
    sun.position.set(-45, 100, -35)
    scene.add(sun)
    const group = new T.Group()
    scene.add(group)
    if (giftRows.length) this.animateGifts = gifts(scene, giftRows)
    if (course) {
      buildCourse(group, course)
    } else {
      box(group, '#bde3fa', 0, -0.12, 0, 550, 0.2, 550)
      scene.add(buildRoad())
      for (let i = 0; i < LENGTH; i++) {
        for (const side of [-1, 1]) {
          if (i % 2 === 0) {
            const p = pose(i + 1, side * 6.5)
            const length = 2 * (pose(i).curve ? 1 - (side * 6.5) / RADIUS : 1)
            box(
              group,
              i % 8 < 4 ? '#286bd6' : '#f9fdff',
              p.x,
              0.38,
              p.z,
              0.66,
              0.76,
              length - 0.014,
            ).rotation.y = -p.yaw
            box(
              group,
              '#263e76',
              p.x,
              0.09,
              p.z,
              0.74,
              0.18,
              length,
            ).rotation.y = -p.yaw
          }
          if (i % 8 === 0 && pose(i).curve && side === -1) {
            const p = pose(i, -6.45)
            const sign = new T.Group()
            group.add(sign)
            sign.position.set(p.x, 1.43, p.z)
            sign.rotation.y = -p.yaw + 0.45
            box(sign, '#162346', 0, 0, 0, 2.3, 1.2, 0.16)
            for (const a of [-1, 1])
              for (const off of [-0.56, 0.38])
                box(
                  sign,
                  '#ffcf25',
                  off,
                  a * 0.2,
                  0.11,
                  0.63,
                  0.235,
                  0.07,
                ).rotation.z = -a * 0.72
          }
        }
      }
      arch(group)
      for (const s of [80, 160, 240]) checkpoint(group, s)
      forest(group)
      pennants(group)
      batch(group)
    }
    const banner = group.getObjectByName('race-gate') as
      T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial> | undefined
    this.setStart = banner?.material.userData.setStart
    this.festival = new Festival(scene, course)
    this.seat(crew)
  }
  /** Puts these drivers in their karts. Those who stay are left alone. */
  private seat(looks: readonly number[]) {
    looks.forEach((look, i) => {
      if (this.looks[i] === look) return
      this.looks[i] = look
      const old = this.drivers[i]
      if (old) dropKart(old)
      const { kart, body, wheels, animate } = buildKart(look, false, season.on)
      this.poses[i] = animate
      this.bumps[i] = sideSparks(kart)
      this.drivers[i] = kart
      this.bodies[i] = body
      this.wheels[i] = wheels
      this.scene.add(kart)
    })
  }
  dispose() {
    this.ghost.dispose()
    this.arena?.dispose()
    this.festival?.dispose()
    this.gpWorld?.dispose()
    if (this.gpWorld) {
      this.renderer.dispose()
      return
    }
    const geometries = new Set<T.BufferGeometry>()
    const materials = new Set<T.Material>()
    const maps = new Set<T.Texture>()
    this.scene.traverse((m) => {
      if (m instanceof T.InstancedMesh) m.dispose()
      if (!(m instanceof T.Mesh)) return
      geometries.add(m.geometry)
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        materials.add(mat)
        if (mat.map) maps.add(mat.map)
      }
    })
    for (const item of [...geometries, ...materials, ...maps]) item.dispose()
    if (this.fence)
      (this.renderer.getContext() as WebGL2RenderingContext).deleteSync(
        this.fence,
      )
    this.renderer.dispose()
  }
  draw(
    r: Race,
    view?: number | 'director' | 'finish',
    skipIfBusy = false,
    cue?: FinishCue,
  ) {
    // Bound GPU queue depth so a slow renderer can't starve pad messages.
    const context = this.renderer.getContext() as WebGL2RenderingContext
    if (this.fence) {
      if (
        skipIfBusy &&
        context.clientWaitSync(this.fence, 0, 0) === context.TIMEOUT_EXPIRED
      )
        return false
      context.deleteSync(this.fence)
      this.fence = null
    }
    this.animateGifts?.(r.tick)
    const mobile = typeof view === 'number'
    const w = Math.max(
      1,
      Math.floor(
        ((mobile && this.canvas.clientWidth) || innerWidth) * this.scale,
      ),
    )
    const h = Math.max(
      1,
      Math.floor(
        ((mobile && this.canvas.clientHeight) || innerHeight) * this.scale,
      ),
    )
    const gl = this.renderer
    if (this.canvas.width !== w || this.canvas.height !== h)
      gl.setSize(w, h, false)
    gl.setScissorTest(false)
    gl.setClearColor(0x11213d)
    gl.clear()
    gl.setScissorTest(true)
    this.caption = ''
    if (!r.karts.length) return
    if (this.gpWorld || r.gp) {
      const drawn = this.drawGp(r, view, w, h)
      this.fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0)
      context.flush()
      return drawn
    }
    if (r.arena) {
      this.arena ??= new ArenaView(gl)
      const drawn = this.arena.draw(r, view === 'finish' ? 'director' : view)
      this.caption = this.arena.caption
      this.fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0)
      context.flush()
      return drawn
    }
    this.setStart?.(!r.karts.some((k) => k.s > LENGTH / 2))
    this.festival?.update(r)
    this.ghost.update(r)
    const broadcast = view === 'director' ? direct(r) : undefined
    const finish = view === 'finish' ? finishShot(r, cue) : undefined
    if (broadcast) this.caption = broadcast.caption
    const subjects = finish
      ? [finish.driver]
      : broadcast
        ? [broadcast.driver]
        : mobile
          ? r.karts.filter((k) => k.seat === view)
          : r.karts.filter((k) => !r.views || r.views.includes(k.seat))
    this.seat(r.looks ?? crew)
    this.drivers.forEach((d) => (d.visible = false))
    for (const k of r.karts) {
      const pos = pose(k.s, k.x),
        d = this.drivers[k.seat]
      this.poses[k.seat](
        r.tick,
        k.v,
        k.turn,
        !!(k.drift?.burst || k.gift.ticks),
        { joy: cheerOf(r, k.seat) },
      )
      d.visible = true
      d.position.set(pos.x, 0, pos.z)
      d.rotation.y =
        -pos.yaw -
        k.turn * 0.23 +
        (k.drift?.charge || 0) * 0.004 * (k.drift?.slide || 0)
      const lean = this.bumps[k.seat](r.tick, k)
      this.bodies[k.seat].rotation.z = -k.turn * 0.08 + lean * 0.105
      d.position.y = Math.abs(lean) * 0.062
      this.wheels[k.seat].rotation.y = -k.turn * 0.1
    }
    const cols = subjects.length === 1 ? 1 : 2,
      rows = subjects.length <= 2 ? 1 : 2
    const width = Math.floor(w / cols),
      height = Math.floor(h / rows)
    subjects.forEach((k: Kart, i) => {
      // Ghost karts share a road. Cull a passing kart if it would sit between
      // this camera and its own driver, or merge both silhouettes.
      for (const other of r.karts) {
        const delta = ((other.s - k.s + 1.5 * LENGTH) % LENGTH) - LENGTH / 2
        const chase = !broadcast || broadcast.angle === 'Chase'
        const occluding = finish
          ? Math.abs(delta) < 2.35 && Math.abs(other.x - k.x) < 1.68
          : chase &&
            delta > -6.5 &&
            delta < 1.7 &&
            Math.abs(other.x - k.x) < 1.72
        this.drivers[other.seat].visible = other === k || !occluding
      }
      const cam = this.cameras[i]
      if (!finish) frameCamera(cam, k, broadcast)
      cam.fov =
        61 +
        Math.max(0, k.v - 13) * 0.48 +
        Math.min(1, (k.drift?.burst || k.gift.ticks || 0) / 14) * 3
      if (finish) frameFinish(cam, finish)
      this.sky.position.set(
        cam.position.x,
        cam.position.y + 33 * this.sky.scale.y,
        cam.position.z,
      )
      cam.aspect = width / height
      cam.updateProjectionMatrix()
      const left = (i % cols) * width,
        bottom = h - (Math.floor(i / cols) + 1) * height
      gl.setScissor(left, bottom, width, height)
      gl.setViewport(left, bottom, width, height)
      gl.render(this.scene, cam)
    })
    this.fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0)
    context.flush()
    return true
  }
  private drawGp(
    r: Race,
    view: number | 'director' | 'finish' | undefined,
    w: number,
    h: number,
  ) {
    const world = this.gpWorld
    if (!world || !r.gp) return false
    const now = performance.now()
    const dt = this.lastDraw ? Math.min(50, now - this.lastDraw) : 16
    this.lastDraw = now
    world.update(r, dt)
    const mobile = typeof view === 'number'
    const finish = view === 'finish'
    const broadcast = view === 'director'
    const subjects = finish
      ? [r.karts[0]]
      : broadcast
        ? [r.karts.find((k) => k.seat === 0) ?? r.karts[0]]
        : mobile
          ? r.karts.filter((k) => k.seat === view)
          : r.karts.filter((k) => !r.views || r.views.includes(k.seat))
    if (broadcast) this.caption = 'Chase'
    const cols = subjects.length === 1 ? 1 : 2,
      rows = subjects.length <= 2 ? 1 : 2
    const width = Math.floor(w / cols),
      height = Math.floor(h / rows)
    const gl = this.renderer
    subjects.forEach((k, i) => {
      const cam = this.cameras[i]
      if (finish) world.finishCamera(cam, width / height, dt)
      else world.camera(k.seat, cam, width / height, dt)
      cam.aspect = width / height
      cam.updateProjectionMatrix()
      const left = (i % cols) * width,
        bottom = h - (Math.floor(i / cols) + 1) * height
      world.draw(gl, cam, left, bottom, width, height)
    })
    return true
  }
}
