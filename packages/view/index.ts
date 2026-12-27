import { crew } from '../contracts/crew'
import { season } from '../contracts/holiday'
import { sideSparks } from './bumps'
import { districtOf } from './district'
import { GhostKart } from './ghost'
import * as T from 'three'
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
import { arena } from '../battle/session'
import { gpTrack } from '../gp/session'
import type { BattleWorld } from './battle'
import type { Spots } from './battle/spots'
import type { GpQuality, GpWorld, Lease, Pace } from './gp'
import { loadTheme } from './gp/themes'
import type { GpWorldOpts } from './gp'

let gpView: typeof import('./gp') | undefined
let battleView: typeof import('./battle') | undefined
export async function prepareGpView() {
  gpView ??= await import('./gp')
}
export async function prepareBattleView() {
  await prepareGpView()
  battleView ??= await import('./battle')
}

/** Builds what the session shows: a Grand Prix course, or an arena. */
function place(opts: GpWorldOpts): GpWorld {
  const def = arena()
  if (!def) return new gpView!.GpWorld(gpTrack()!, opts)
  return battleView!.BattleWorld.arena(def, opts)
}
/** The same in slices. */
function placing(opts: GpWorldOpts) {
  const def = arena()
  if (!def) return gpView!.GpWorld.steps(gpTrack()!, opts)
  return battleView!.BattleWorld.paced(def, opts)
}
/** Counts the views that were opened. Only the newest is still wanted. */
let newest = 0

const asked = (name: string) => new URLSearchParams(location.search).get(name)

type Shown = number | 'director' | 'finish' | 'fly' | undefined

/** Signs are painted once, so their letters have to be there before. */
async function signFonts() {
  const wanted = ['900 40px "Barlow Condensed"', '400 40px "Racing Sans One"']
  try {
    const all = Promise.all(wanted.map((f) => document.fonts.load(f)))
    await Promise.race([all, new Promise((done) => setTimeout(done, 1500))])
  } catch {
    // They are painted in whatever the computer has.
  }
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
  private festival?: Festival
  private bumps: ReturnType<typeof sideSparks>[] = []
  private poses: ReturnType<typeof buildKart>['animate'][] = []
  caption = ''
  /**
   * Canvas pixels for each CSS pixel. 0 lets a Grand Prix choose for itself.
   * `?scale=1` in the address fixes it, for pictures that must not vary.
   */
  scale = Number(asked('scale')) || 0
  private setStart?: (show: boolean) => void
  /** Pictures that the graphics chip may still be at work on. */
  private fences: WebGLSync[] = []
  private gpWorld?: GpWorld
  /** What this course needs of the uniforms that all worlds share. */
  private rent?: Lease
  private pace?: Pace
  private tier: GpQuality = 'high'
  /** What to show again once a lost graphics context is back. */
  private shown?: Parameters<Track['draw']>
  private gone = false
  private over = false
  private job = 0
  private rescue = 0
  private lastDraw = 0
  private lastTick = 0
  animateGifts?: (tick: number) => void
  /** Built with the Christmas decorations. */
  readonly festive = season.on
  /**
   * A Grand Prix finds the quality that this computer can keep smooth. With
   * `?quality=high`, `medium` or `low` in the address it stays in that tier.
   */
  constructor(
    canvas: HTMLCanvasElement,
    private handset = false,
    quality = asked('quality'),
    later = false,
  ) {
    this.canvas = canvas
    this.renderer = this.openGl(canvas)
    if (gpTrack() || arena()) {
      if (!gpView || (arena() && !battleView))
        throw Error('GP view is not loaded')
      this.pace = new gpView.Pace(handset, quality)
      if (!later) this.openGp(this.pace.first(this.chip))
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
      const { kart, body, wheels, animate } = buildKart(look, season.on)
      this.poses[i] = animate
      this.bumps[i] = sideSparks(kart)
      this.drivers[i] = kart
      this.bodies[i] = body
      this.wheels[i] = wheels
      this.scene.add(kart)
    })
  }
  /**
   * Builds the view in slices, so that phones are answered meanwhile, and finds
   * a quality that suits this computer. Dispose of the old view first. Fails if
   * another one is opened before it is done.
   */
  static async open(canvas: HTMLCanvasElement, handset = false) {
    const mine = ++newest
    const road = gpTrack()
    // Only this course is fetched, and not the other five.
    if (arena()) await prepareBattleView()
    else if (road) await Promise.all([prepareGpView(), loadTheme(road.key)])
    else return new Track(canvas, handset)
    await signFonts()
    if (mine !== newest) throw Error('No longer wanted')
    const track = new Track(canvas, handset, undefined, true)
    try {
      await track.prepare(track.pace!.first(track.chip), mine)
      if (track.pace!.curious) await track.gauge(mine)
    } catch (e) {
      track.dispose()
      throw e
    }
    return track
  }
  private async prepare(tier: GpQuality, mine: number) {
    const job = ++this.job
    const alive = () => mine === newest && job === this.job && !this.over
    this.gone = true
    this.closeGp()
    const world = await gpView!.stroll(placing(this.options(tier)), alive)
    this.settle(world, tier)
    this.rent = gpView!.lease()
    await world.warmly(this.renderer, this.cameras[0], alive)
    this.cold = false
    this.gone = false
  }
  /** Draws the grid a few times to see how long that takes. */
  private async gauge(mine: number) {
    const { breathe, gridOf } = gpView!
    const def = arena()
    const race = def ? battleView!.battleGrid(def) : gridOf(gpTrack()!)
    const each: number[] = []
    // A chip that saves power takes some of them to wake up, so it goes on
    // until they get no faster.
    const calm = () =>
      each.length > 3 &&
      Math.min(...each.slice(-3)) > 0.85 * Math.min(...each.slice(0, -3))
    for (let sum = 0; each.length < 40 && sum < 2500 && !calm();) {
      await breathe()
      const from = performance.now()
      this.gauging = true
      this.draw(race)
      this.gauging = false
      const gl = this.renderer.getContext() as WebGL2RenderingContext
      let ms = 0
      do {
        await breathe()
        if (mine !== newest || this.over) throw Error('No longer wanted')
        ms = performance.now() - from
      } while (
        this.fences.length &&
        ms < 2000 &&
        gl.clientWaitSync(this.fences.at(-1)!, 0, 0) === gl.TIMEOUT_EXPIRED
      )
      sum += ms
      each.push(ms)
    }
    const pace = this.pace!
    pace.measured(Math.min(...each))
    // For the profiler, and for tools/gp-play.mjs.
    performance.mark('gauge', { detail: each })
    if (pace.rung.tier !== this.tier) await this.prepare(pace.rung.tier, mine)
  }
  /** What the browser calls the graphics chip. */
  private get chip() {
    const gl = this.renderer.getContext()
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    return String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '')
  }
  private openGl(canvas: HTMLCanvasElement) {
    const gl = new T.WebGLRenderer({
      canvas,
      // A Grand Prix smooths its edges before the picture reaches the canvas.
      antialias: !this.handset && !gpTrack() && !arena(),
      alpha: false,
      powerPreference: 'high-performance',
    })
    gl.autoClear = false
    // After three's own, so that it is ready when these are called.
    canvas.addEventListener('webglcontextlost', this.lose)
    canvas.addEventListener('webglcontextrestored', this.regain)
    return gl
  }
  private closeGl() {
    this.canvas.removeEventListener('webglcontextlost', this.lose)
    this.canvas.removeEventListener('webglcontextrestored', this.regain)
    this.renderer.dispose()
  }
  private options(quality: GpQuality) {
    return {
      phone: this.handset,
      quality,
      holiday: this.festive,
      reducedMotion:
        typeof matchMedia === 'function' &&
        matchMedia('(prefers-reduced-motion: reduce)').matches,
    }
  }
  private settle(world: GpWorld, tier: GpQuality) {
    this.tier = tier
    this.gpWorld = world
    world.sift = !/apple/i.test(this.chip)
    this.scene = world.scene
    for (const camera of this.cameras) {
      camera.near = 0.12
      camera.far = world.horizon
    }
  }
  /** The room under the tree may hold the light by now, and keeps it. */
  private closeGp() {
    const { gpWorld: world, rent } = this
    this.gpWorld = this.rent = undefined
    if (rent) rent.drop(() => world?.dispose())
    else world?.dispose()
  }
  /** Builds the course at once, or builds it again in another tier. */
  private openGp(tier: GpQuality) {
    this.closeGp()
    this.cold = true
    this.settle(place(this.options(tier)), tier)
    this.rent = gpView!.lease()
  }
  /** The graphics driver took everything away. It mostly gives it back. */
  private lose = (e: Event) => {
    e.preventDefault()
    this.gone = true
    this.fences = []
    clearTimeout(this.rescue)
    this.rescue = window.setTimeout(this.replace, 2500)
  }
  private regain = async () => {
    clearTimeout(this.rescue)
    // Maps that were drawn once are empty now, so the course is built again.
    if (this.gpWorld)
      try {
        await this.prepare(this.tier, newest)
      } catch {
        return
      }
    this.gone = false
    if (this.shown) this.draw(...this.shown)
  }
  /** It did not. A new canvas gets a new context. */
  private replace = () => {
    const old = this.canvas
    const canvas = old.cloneNode() as HTMLCanvasElement
    try {
      const gl = this.openGl(canvas)
      this.closeGl()
      this.renderer = gl
      this.canvas = canvas
      old.replaceWith(canvas)
      void this.regain()
    } catch {
      this.rescue = window.setTimeout(this.replace, 2500)
    }
  }
  dispose() {
    clearTimeout(this.rescue)
    this.gone = this.over = true
    this.pace?.stop()
    this.ghost.dispose()
    this.festival?.dispose()
    this.closeGp()
    if (this.pace) {
      this.closeGl()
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
    const gl = this.renderer.getContext() as WebGL2RenderingContext
    for (const fence of this.fences) gl.deleteSync(fence)
    this.closeGl()
  }
  draw(
    r: Race,
    view?: Shown,
    skipIfBusy = false,
    cue?: FinishCue,
  ): boolean | undefined {
    this.shown = [r, view, false, cue]
    if (this.gone) return false
    // Bound GPU queue depth so a slow renderer can't starve pad messages.
    const context = this.renderer.getContext() as WebGL2RenderingContext
    const { fences } = this
    const done = (f: WebGLSync) =>
      context.clientWaitSync(f, 0, 0) !== context.TIMEOUT_EXPIRED
    while (fences.length && (!skipIfBusy || done(fences[0])))
      context.deleteSync(fences.shift()!)
    // The chip draws one picture while the next is made ready. With only one
    // at a time, a chip that is a little late would show every other one.
    if (fences.length >= (this.handset ? 1 : 2)) {
      this.pace?.hold()
      return false
    }
    this.animateGifts?.(r.tick)
    const mobile = typeof view === 'number'
    const wide = (mobile && this.canvas.clientWidth) || innerWidth
    const tall = (mobile && this.canvas.clientHeight) || innerHeight
    const grid = !skipIfBusy && r.gp?.flow === 'countdown' && !r.tick
    const scale = this.gpWorld
      ? this.steer(r, view, wide, tall, grid)
      : this.scale || 1
    const w = Math.max(1, Math.floor(wide * scale))
    const h = Math.max(1, Math.floor(tall * scale))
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
      const drawn = this.drawGp(r, view, w, h, grid, cue)
      this.sealed(context)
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
    this.sealed(context)
    context.flush()
    return true
  }
  /** Marks the end of a picture, to know later whether it is finished. */
  private sealed(gl: WebGL2RenderingContext) {
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (fence) this.fences.push(fence)
  }
  /** The karts that this picture follows. */
  private subjects(r: Race, view: Shown) {
    return view === 'finish' || view === 'fly'
      ? [r.karts[0]]
      : view === 'director'
        ? [r.karts.find((k) => k.seat === 0) ?? r.karts[0]]
        : r.karts.filter((k) =>
            typeof view === 'number'
              ? k.seat === view
              : !r.views || r.views.includes(k.seat),
          )
  }
  private flown = 0
  /**
   * The look round before a race, so many seconds after its start. Says what
   * one does there, which picture it is, and when it is over.
   */
  fly(r: Race, t: number) {
    const flight = this.gpWorld?.flight
    if (!flight || t >= flight.seconds) return null
    this.flown = t
    this.draw(r, 'fly', true)
    const grid = t >= flight.home
    return { word: flight.word(t), cut: flight.cut(t), grid }
  }
  /** When the look round reaches the grid, or null if there is none. */
  get flies() {
    if (!this.gpWorld || this.gone || arena()) return null
    return this.gpWorld.flight.home
  }
  /** How fast time runs, for what flies and swings: 1, or less. */
  tempo = 1
  /** What the pane of somebody who is out shows, and how. */
  watching(seat: number): string {
    return this.gpWorld?.captions[seat] ?? ''
  }
  /** Where the others are on the pane of a driver in a battle. */
  spots(seat: number): Spots | undefined {
    const world = this.gpWorld as BattleWorld | undefined
    return world?.spots?.[seat]
  }
  /** Somebody who is out wants to see another driver. */
  another(seat: number) {
    this.gpWorld?.another(seat)
  }
  /** The graphics chip took the picture away, and it is not back yet. */
  get dark() {
    return this.gone
  }
  /** Says what the governor chose, for the test page. */
  get picture() {
    const { pace } = this
    if (!pace || this.scale) return ''
    const { tier, scale, trim } = pace.rung
    return ` · ${tier} ${scale * 100}%${trim ? ' −' + trim : ''}`
  }
  /** Only the time that drawing takes is wanted: all has been made ready. */
  private gauging = false
  /** Shaders are not ready yet. */
  private cold = true
  /** Fits the picture to what this computer can keep smooth. */
  private steer(r: Race, view: Shown, w: number, h: number, grid: boolean) {
    const pace = this.pace!
    pace.plan({
      panes: this.subjects(r, view).length,
      w,
      h,
      ratio: devicePixelRatio,
      built: this.tier,
      idle: grid && (!!r.views || view !== undefined),
      racing: r.gp?.flow === 'race' && !this.scale,
    })
    if (grid && !this.scale && pace.rung.tier !== this.tier)
      this.openGp(pace.rung.tier)
    const world = this.gpWorld!
    world.trim = this.scale ? 0 : pace.rung.trim
    // A film has pixels of its own, and is made to fit the canvas afterwards.
    world.fineness = this.scale || !world.filmed ? 1 : pace.rung.scale
    return this.scale || (world.filmed ? pace.full : pace.scale)
  }
  private drawGp(
    r: Race,
    view: Shown,
    w: number,
    h: number,
    grid = false,
    cue?: FinishCue,
  ) {
    const world = this.gpWorld
    if (!world || !r.gp) return false
    this.rent?.claim()
    const now = performance.now()
    const wall = this.lastDraw ? Math.min(50, now - this.lastDraw) : 16
    this.lastDraw = now
    // Cameras follow the karts, so they go by the clock of the race: this page
    // is not called at even times, and the picture would tremble.
    const ran = ((r.tick - this.lastTick) * 1000) / 60
    this.lastTick = r.tick
    const dt = this.tempo === 1 && Math.abs(ran - wall) < 6 ? ran : wall
    const subjects = this.subjects(r, view)
    world.update(r, dt * this.tempo, subjects.length)
    if (this.cold || (grid && !this.gauging))
      world.warm(this.renderer, this.cameras[0])
    this.cold = false
    const finish = view === 'finish'
    const cols = subjects.length === 1 ? 1 : 2,
      rows = subjects.length <= 2 ? 1 : 2
    const width = Math.floor(w / cols),
      height = Math.floor(h / rows)
    const gl = this.renderer
    subjects.forEach((k, i) => {
      const cam = this.cameras[i]
      if (finish) world.finishCamera(cam, width / height, dt)
      else if (view === 'fly') world.fly(cam, this.flown)
      else if (view === 'director') {
        world.hero = cue?.seat ?? -1
        world.direct(cam, width / height, dt)
      } else world.camera(k.seat, cam, width / height, dt)
      cam.aspect = width / height
      cam.updateProjectionMatrix()
      const left = (i % cols) * width,
        bottom = h - (Math.floor(i / cols) + 1) * height
      world.draw(gl, cam, left, bottom, width, height)
    })
    this.caption = world.caption
    return true
  }
}
