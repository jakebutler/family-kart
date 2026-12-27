import * as T from 'three'
import { createRace, type Race } from '../packages/sim'
import { compileTrack } from '../packages/gp/track'
import { COURSES } from '../packages/gp/courses'
import { LABS } from '../packages/gp/courses/labs'
import { setGpTrack } from '../packages/gp/session'
import { initGp, stepGp } from '../packages/gp/race'
import { gpScriptedDrive } from '../packages/gp/testing'
import { hazardPoseLap } from '../packages/gp/hazards'
import { defaultTune } from '../packages/gp/tune'
import { at } from '../packages/gp/track'
import type { GpAtPose } from '../packages/gp/track'
import type { Input } from '../packages/contracts'
import { GpWorld } from '../packages/view/gp'
import '../packages/view/gp/all'
import { longest, spent, stroll } from '../packages/view/gp/steps'
import type { GpQuality } from '../packages/view/gp'
import { firstCorner } from '../packages/view/chip'
import { look } from '../packages/view/gp/light'
import { KIND } from '../packages/view/gp/mesh'
import { SKIES } from '../packages/view/gp/skies'
import type { Stage } from '../packages/view/gp/stage'
import { KIND_PAINTS } from './props/kinds'
import { setCrew } from '../packages/contracts/crew'
import { SHOT_LISTS } from './shots'
import { USUAL, type View } from './shots/shot'

const $ = (id: string) => document.getElementById(id)!
const canvas = $('screen') as HTMLCanvasElement
const status = $('status')
const readout = $('readout')
const camSel = $('camera') as HTMLSelectElement
const shotSel = $('shot') as HTMLSelectElement
const lapSel = $('lap') as HTMLSelectElement
const qualSel = $('quality') as HTMLSelectElement
const scrub = $('scrub') as HTMLInputElement
const playBtn = $('play') as HTMLButtonElement

function chaseCamShot(id: string) {
  return !SHOTS.find((s) => s.id === id)?.view
}

function gridSeat(id: string) {
  if (!id.startsWith('grid')) return -1
  const n = Number(id.slice(4))
  return n >= 0 && n <= 3 ? n : -1
}

const params = new URLSearchParams(location.search)
const course = params.get('course') || 'falls'
const { shots: OWN = [], staged: STAGED = {} } = SHOT_LISTS[course] ?? {}
const SHOTS = [...USUAL, ...OWN]
const track = compileTrack({ ...COURSES, ...LABS }[course])
setGpTrack(track)
const pose: GpAtPose = {
  x: 0,
  y: 0,
  z: 0,
  tx: 0,
  ty: 0,
  tz: -1,
  yaw: 0,
  pitch: 0,
  bank: 0,
  leftW: 8,
  rightW: 8,
  i: 0,
  level: 0,
}

let quality = (params.get('quality') as GpQuality) || 'high'

const sky = SKIES[params.get('sky') as keyof typeof SKIES]
const trial = params.get('trial')
const holiday = params.get('holiday') === '1'
const looks = params.get('looks')
if (looks) setCrew(looks.split(',').map(Number))
/** What the governor would leave out: 0, 1 or 2. */
let trim = Number(params.get('trim') || 0) as 0 | 1 | 2
let sift = params.get('sift') !== '0'
/** `?still=1`: draws only when `gpLab.draw` asks. For taking pictures. */
const still = params.get('still') === '1'
let cold = !still

/**
 * `?sky=night` puts that sky on every lap: see `skies.ts`. `?trial=lamps` lines
 * the road with coloured lamps; `?trial=kinds` shows every surface.
 */
function dress({ plot, lamps }: Stage) {
  if (trial === 'lamps') {
    const hues = ['#ffb45a', '#ff4fa3', '#4fd8ff', '#ffd98a', '#8f6bff']
    for (let s = 4; s < track.lapLength; s += 22) {
      const n = Math.round(s / 22)
      const side = n % 2 ? 1 : -1
      const p = at(track, s, side * 9.6, 0)
      const hue = hues[n % hues.length]
      const [b] = plot.at(s)
      b.kind = KIND.metal
      b.tube('#5b6270', p.x, p.y - 1, p.z, 0.16, p.x, p.y + 6, p.z, 0.1, 6)
      b.glow = 1
      b.lump(hue, p.x, p.y + 6.2, p.z, 0.55, 0.55, 0.55, n, 1)
      b.glow = 0
      b.kind = KIND.plain
      lamps.add(p.x, p.y + 6.2, p.z, hue, 17, 1.6)
    }
  }
  if (trial === 'kinds') {
    const names = Object.keys(KIND) as (keyof typeof KIND)[]
    names.forEach((name, i) => {
      const s = 14 + Math.floor(i / 2) * 9
      const p = at(track, s, i % 2 ? 4.6 : -4.6, 0)
      const [b] = plot.at(s)
      b.kind = KIND[name]
      b.phase = 0.3
      const paint = KIND_PAINTS[name]
      b.box(paint, p.x, p.y + 0.15, p.z, 7, 0.4, 7)
      b.box(paint, p.x, p.y + 2.2, p.z, 3, 4, 3, { y: 0.5 })
      b.lump(paint, p.x + 2.4, p.y + 1.2, p.z + 1.6, 1, 1, 1, i, 1)
      b.kind = KIND.plain
      b.phase = 0
    })
  }
}

let world = new GpWorld(track, {
  quality,
  phone: quality === 'low',
  holiday,
  dress,
  sky,
})
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
})
renderer.autoClear = false
firstCorner(renderer.getContext())
// Count every pass of a frame together.
renderer.info.autoReset = false
const cameras = Array.from(
  { length: 4 },
  () => new T.PerspectiveCamera(60, 1, 0.12, 220),
)
const overview = new T.PerspectiveCamera(55, 1, 0.12, 420)
const inputs = new Map<number, Input>()

// Finer surfaces take a machine without a graphics chip a minute to paint.
const skin = Number(params.get('skin'))
if (skin && look.skin) look.skin = Math.min(look.skin, skin)

function boot(holdGrid = false): Race {
  const race = createRace([0, 1, 2, 3], 1)
  initGp(race, track, {
    klass: 'gp',
    laps: 3,
    hazards: true,
    tune: defaultTune(),
    liveTune: false,
    assists: [false, false, false, false],
    autoGas: [true, true, true, true],
  })
  if (holdGrid) return race
  const empty = new Map<number, Input>()
  for (let i = 0; i < 180; i++) stepGp(race, empty)
  return race
}

let race = boot()
let playing = params.get('pause') !== '1'
let acc = 0
let last = performance.now()
let frames = 0
let next = 0
let frameSum = 0
let shot = params.get('shot') || 'chase'
let previewLap = Number(params.get('lap') || '1') || 1

/** Up or down on seat 0's stick, over whatever the script does. */
let pitch: number | null = null

function autopilot(on: typeof race, seat: number): Input {
  const input = gpScriptedDrive(on, seat)
  return pitch === null || seat ? input : { ...input, pitch }
}

function jumpTo(tick: number) {
  race = boot()
  const target = Math.max(0, tick | 0)
  for (let i = 0; i < target; i++) {
    inputs.clear()
    for (const k of race.karts) inputs.set(k.seat, autopilot(race, k.seat))
    stepGp(race, inputs)
  }
  world.update(race, 16)
}

function jumpGrid(seat: number) {
  race = boot(true)
  const empty = new Map<number, Input>()
  for (let i = 0; i < 90; i++) stepGp(race, empty)
  camSel.value = String(seat)
  playing = false
  playBtn.textContent = 'Play'
  world.update(race, 16)
}

function findClosePass() {
  const probe = boot()
  let best = { steps: 495, seat: 3, d: 99 }
  for (let i = 0; i < 900; i++) {
    inputs.clear()
    for (const k of probe.karts) inputs.set(k.seat, autopilot(probe, k.seat))
    stepGp(probe, inputs)
    if (probe.tick < 400) continue
    const gp = probe.gp!
    for (const self of gp.karts) {
      const fx = Math.sin(self.yaw)
      const fz = -Math.cos(self.yaw)
      const cx = self.x - fx * 5.35
      const cy = self.y + 2.45
      const cz = self.z - fz * 5.35
      for (const other of gp.karts) {
        if (other.seat === self.seat) continue
        const d = Math.hypot(other.x - cx, other.y + 0.75 - cy, other.z - cz)
        if (d < best.d) best = { steps: i + 1, seat: self.seat, d }
      }
    }
  }
  return best
}

function jumpPass() {
  const hit = findClosePass()
  jumpTo(hit.steps)
  camSel.value = String(hit.seat)
  playing = false
  playBtn.textContent = 'Play'
}

function tickForHazard(kind: string, s: number) {
  const probe = boot()
  let near = -1
  for (let i = 0; i < 16000; i++) {
    inputs.clear()
    for (const k of probe.karts) inputs.set(k.seat, autopilot(probe, k.seat))
    stepGp(probe, inputs)
    const lap = Math.max(1, probe.gp!.leaderLap || 1)
    if ((kind === 'curtain' || kind === 'bigfoot') && lap < 2) continue
    const poses = hazardPoseLap(track, probe.tick, true, lap)
    const hit = poses.find(
      (p) =>
        (p.kind === kind || p.look === kind) &&
        p.active &&
        Math.abs(p.s - s) < 12,
    )
    if (kind === 'train' && Math.abs(hit?.trainOffset ?? Infinity) > 0.3)
      continue
    if (!hit || (kind === 'elk' && !hit.active)) continue
    const lead = probe.gp!.karts[0]
    if (Math.abs(lead.wrapS - s) < 22) return i + 2
    if (near < 0) near = i + 2
  }
  return near >= 0 ? near : tickForStation(s)
}

function applyShot(id: string) {
  const seat = gridSeat(id)
  const staged = STAGED[id]
  const spec = SHOTS.find((s) => s.id === id)
  if (seat >= 0) jumpGrid(seat)
  else if (id === 'pass') jumpPass()
  else if (staged) jumpTo(tickForHazard(...staged))
  else if (spec?.s) jumpTo(tickForStation(spec.s))
}

function tickForStation(s: number) {
  const probe = boot()
  for (let i = 0; i < 12000; i++) {
    inputs.clear()
    for (const k of probe.karts) inputs.set(k.seat, autopilot(probe, k.seat))
    stepGp(probe, inputs)
    const lead = probe.gp!.karts[0]
    if (lead.lap >= 1 && Math.abs(lead.wrapS - s) < 8) return i
  }
  return 600
}

let free: { s: number; view: View } | null = null

function applyShotCam(cam: T.PerspectiveCamera, id: string, aspect: number) {
  if (free) {
    aim(cam, free.s, free.view, aspect)
    return true
  }
  const spec = SHOTS.find((s) => s.id === id)
  const view = spec?.view
  if (!view) return false
  aim(cam, spec.s, view, aspect)
  return true
}

function aim(cam: T.PerspectiveCamera, s: number, view: View, aspect: number) {
  at(track, s, 0, pose)
  cam.position.set(
    pose.x - pose.tx * view.back + Math.cos(pose.yaw) * view.side,
    pose.y + view.up,
    pose.z - pose.tz * view.back + Math.sin(pose.yaw) * view.side,
  )
  at(track, s + (view.ahead ?? 10), view.lat ?? 0, pose)
  cam.lookAt(pose.x, pose.y + (view.look ?? 1.4), pose.z)
  cam.fov = 58
  cam.aspect = aspect
  cam.near = 0.12
  cam.far = 520
  cam.updateProjectionMatrix()
  world.followSky(cam)
}

function resize() {
  const w = canvas.clientWidth || 1280
  const h = canvas.clientHeight || 720
  const k = Math.min(2, devicePixelRatio || 1)
  renderer.setSize(Math.round(w * k), Math.round(h * k), false)
}

function draw(now: number) {
  const dt = Math.min(50, now - last)
  last = now
  if (playing) {
    acc += dt
    while (acc >= 1000 / 60) {
      inputs.clear()
      for (const k of race.karts) inputs.set(k.seat, autopilot(race, k.seat))
      stepGp(race, inputs)
      acc -= 1000 / 60
    }
  }
  world.setPreviewLap(previewLap)
  // At once: nobody wants to wait here for the weather to blend.
  world.applyLap(previewLap)
  world.trim = trim
  world.sharp = params.get('sharp') !== '0'
  world.sift = sift
  world.update(race, dt, (shotSel.value || shot) === 'split' ? 4 : 1)
  if (cold) world.warm(renderer, cameras[0])
  cold = false
  const w = canvas.width
  const h = canvas.height
  renderer.info.reset()
  renderer.setScissorTest(false)
  renderer.setClearColor(0x11213d)
  renderer.clear()
  renderer.setScissorTest(true)
  const mode = shotSel.value || shot
  if (mode === 'split') {
    const cols = 2
    const rows = 2
    const pw = Math.floor(w / cols)
    const ph = Math.floor(h / rows)
    for (let i = 0; i < 4; i++) {
      world.camera(i, cameras[i], pw / ph, dt)
      const left = (i % cols) * pw
      const bottom = h - (Math.floor(i / cols) + 1) * ph
      world.draw(renderer, cameras[i], left, bottom, pw, ph)
    }
  } else {
    const cam = cameras[0]
    if (mode === 'orbit') {
      const mx = (world.bounds.x0 + world.bounds.x1) / 2
      const mz = (world.bounds.z0 + world.bounds.z1) / 2
      const size = world.bounds.x1 - world.bounds.x0
      overview.position.set(mx, size * 0.8 + 60, mz + size * 0.8 + 60)
      overview.lookAt(mx, 0, mz)
      overview.fov = 55
      overview.aspect = w / h
      overview.near = 1
      overview.far = 1400
      overview.updateProjectionMatrix()
      world.applyViewFog(false)
      const fog = world.scene.fog as T.Fog
      const { near, far } = fog
      world.followSky(overview, 900)
      world.draw(renderer, overview, 0, 0, w, h)
      fog.near = near
      fog.far = far
    } else if (mode === 'map') {
      const { x0, x1, z0, z1 } = world.bounds
      const mx = (x0 + x1) / 2
      const mz = (z0 + z1) / 2
      const tall = Math.max(z1 - z0 + 60, ((x1 - x0 + 60) * h) / w)
      // Far away through a long lens: almost flat.
      overview.fov = 14
      overview.position.set(mx, tall / 2 / Math.tan((7 * Math.PI) / 180), mz)
      overview.up.set(0, 0, -1)
      overview.lookAt(mx, 0, mz)
      overview.up.set(0, 1, 0)
      overview.aspect = w / h
      overview.near = 100
      overview.far = 6000
      overview.updateProjectionMatrix()
      world.applyViewFog(false)
      world.followSky(overview, 6000)
      renderer.render(world.scene, overview)
    } else if (!applyShotCam(cam, mode, w / h)) {
      const seat = Number(camSel.value) || 0
      world.camera(seat, cam, w / h, dt)
      world.draw(renderer, cam, 0, 0, w, h)
    } else {
      world.draw(renderer, cam, 0, 0, w, h)
    }
  }
  frames++
  frameSum += dt
  const gp = race.gp!
  const lead = gp.karts[0]
  status.textContent = `${playing ? 'LIVE' : 'PAUSE'}  tick ${race.tick}  lap ${lead.lap}  s ${lead.wrapS.toFixed(0)}`
  readout.textContent = `v ${Math.hypot(lead.vx, lead.vz).toFixed(1)}  draws ${renderer.info.render.calls}  tris ${renderer.info.render.triangles}`
  scrub.value = String(race.tick)
  if (!still) next = requestAnimationFrame(draw)
}

function fillShots() {
  for (const s of SHOTS) {
    const o = document.createElement('option')
    o.value = s.id
    o.textContent = s.label
    shotSel.append(o)
  }
}

fillShots()
shotSel.value = SHOTS.some((s) => s.id === shot) ? shot : 'chase'
if (![...shotSel.options].some((o) => o.value === 'orbit')) {
  const o = document.createElement('option')
  o.value = 'orbit'
  o.textContent = 'Orbit overview'
  shotSel.append(o)
}
lapSel.value = String(previewLap)
qualSel.value = quality
playBtn.textContent = playing ? 'Pause' : 'Play'
scrub.max = '12000'

playBtn.onclick = () => {
  playing = !playing
  playBtn.textContent = playing ? 'Pause' : 'Play'
}
$('jump').onclick = () => {
  applyShot(shotSel.value)
}
scrub.oninput = () => jumpTo(Number(scrub.value))
lapSel.onchange = () => {
  previewLap = Number(lapSel.value) || 1
}
qualSel.onchange = () => {
  quality = qualSel.value as GpQuality
  world.dispose()
  cold = true
  world = new GpWorld(track, {
    quality,
    phone: quality === 'low',
    holiday,
    dress,
    sky,
  })
}
shotSel.onchange = () => {
  shot = shotSel.value
  applyShot(shot)
}

const startTick = Number(params.get('tick') || '')
if (Number.isFinite(startTick) && params.get('tick')) jumpTo(startTick)
else if (shot !== 'chase' && shot !== 'split' && shot !== 'orbit') {
  applyShot(shot)
}

resize()
addEventListener('resize', resize)
world.update(race, 16)

declare global {
  interface Window {
    gpLab: {
      ready: boolean
      race: () => Race
      world: () => GpWorld
      renderer: T.WebGLRenderer
      /** Draws so many frames now, and waits until they are done. */
      draw: (n: number) => Promise<void>
      rush: (n: number) => void
      trim: (n: 0 | 1 | 2) => void
      sift: (on: boolean) => void
      jump: (tick: number) => void
      setShot: (id: string) => void
      setLap: (lap: number) => void
      /** Puts the camera anywhere, or gives it back with null. */
      look: (s: number | null, view?: View) => void
      /** Drives seat 0 on to a station, then holds still. Returns its place. */
      drive: (s: number) => string
      /** Stations and where they are on the map, 0 to 1 across and down. */
      labels: () => { s: number; x: number; y: number; name?: string }[]
      /** Holds seat 0's stick up (1) or down (-1), or lets go with null. */
      stick: (lift: number | null) => void
      pause: () => void
      /** One pane, or four. */
      pane: (n: number) => void
      /** Builds the course once more, as the game does, and times it. */
      build: () => Promise<{
        ms: number
        slow: { name: string; ms: number }[]
        scenery: number
      }>
      /** What took how many milliseconds to build. */
      spent: () => [string, number][]
      stats: () => { frames: number; avg: number; calls: number; tris: number }
    }
  }
}

window.gpLab = {
  ready: true,
  race: () => race,
  world: () => world,
  renderer,
  draw: async (n) => {
    const px = new Uint8Array(4)
    const gl = renderer.getContext()
    for (let i = 0; i < n; i++) {
      draw(last + 16)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
      await new Promise((r) => setTimeout(r))
    }
  },
  /** So many pictures in a row, without a wait for any of them. */
  rush: (n) => {
    for (let i = 0; i < n; i++) draw(last + 16)
  },
  trim: (n) => (trim = n),
  sift: (on) => (sift = on),
  jump: jumpTo,
  setShot: (id: string) => {
    shot = id
    shotSel.value = id
    applyShot(id)
  },
  setLap: (lap: number) => {
    previewLap = lap
    lapSel.value = String(lap)
  },
  drive: (s) => {
    playing = false
    for (let i = 0; i < 9000; i++) {
      const lead = race.gp!.karts[0]
      const ahead = (s - lead.wrapS + track.lapLength) % track.lapLength
      if (lead.lap >= 1 && ahead < 3) break
      inputs.clear()
      for (const k of race.karts) inputs.set(k.seat, autopilot(race, k.seat))
      stepGp(race, inputs)
      // The camera and the scenery follow, as they would in a race.
      if (i % 2 === 0) world.update(race, 33)
      if (i % 2 === 0) world.camera(0, cameras[0], 16 / 9, 33)
    }
    const k = race.gp!.karts[0]
    const ride = track.rides?.[k.ride ?? -1]?.kind ?? k.mode
    return `lap ${k.lap} s ${k.wrapS.toFixed(0)} ${ride} ${Math.hypot(k.vx, k.vz).toFixed(1)} m/s`
  },
  labels: () => {
    const out: { s: number; x: number; y: number; name?: string }[] = []
    const v = new T.Vector3()
    const add = (s: number, name?: string) => {
      const p = at(track, s, 0, pose)
      v.set(p.x, p.y, p.z).project(overview)
      out.push({ s, x: v.x / 2 + 0.5, y: 0.5 - v.y / 2, name })
    }
    for (let s = 0; s < track.lapLength; s += 20) add(s)
    for (const q of track.sections) add((q.s0 + q.s1) / 2, q.name)
    return out
  },
  stick: (lift) => {
    pitch = lift
  },
  look: (s, view) => {
    free = s === null || !view ? null : { s, view }
  },
  pause: () => {
    playing = false
  },
  pane: (n) => {
    shot = n > 1 ? 'split' : 'chase'
    shotSel.value = shot
  },
  build: async () => {
    // Shared pictures go with it, so nothing may be drawn after this. Drawing
    // would take turns with the work, too, and spoil the time.
    cancelAnimationFrame(next)
    const from = performance.now()
    const spare = await stroll(
      GpWorld.steps(track, { quality, phone: quality === 'low', holiday }),
    )
    const ms = Math.round(performance.now() - from)
    const slow = longest.toSorted((a, b) => b.ms - a.ms).slice(0, 4)
    const scenery = spare.scenery.total
    spare.dispose()
    return { ms, slow, scenery }
  },
  spent: () => [...spent].toSorted((a, b) => b[1] - a[1]),
  stats: () => ({
    frames,
    avg: frames ? frameSum / frames : 0,
    calls: renderer.info.render.calls,
    tris: renderer.info.render.triangles,
  }),
}

if (!still) requestAnimationFrame(draw)
