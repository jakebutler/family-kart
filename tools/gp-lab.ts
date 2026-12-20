import * as T from 'three'
import { createRace, type Race } from '../packages/sim'
import { compileTrack } from '../packages/gp/track'
import { fallsCourse } from '../packages/gp/courses/falls'
import { setGpTrack } from '../packages/gp/session'
import { initGp, stepGp } from '../packages/gp/race'
import { gpScriptedDrive } from '../packages/gp/testing'
import { hazardPoseLap } from '../packages/gp/hazards'
import { defaultTune } from '../packages/gp/tune'
import { at } from '../packages/gp/track'
import type { GpAtPose } from '../packages/gp/track'
import type { Input } from '../packages/contracts'
import { GpWorld } from '../packages/view/gp'
import type { GpQuality } from '../packages/view/gp'
import { fallsAnchor } from '../packages/view/gp/water'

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

const SHOTS: {
  id: string
  label: string
  s: number
  back: number
  side: number
  up: number
  look: number
}[] = [
  {
    id: 'start',
    label: 'Start / depot',
    s: 8,
    back: 22,
    side: 14,
    up: 7,
    look: 1.4,
  },
  {
    id: 'hairpin',
    label: 'Depot hairpin',
    s: 170,
    back: 20,
    side: -14,
    up: 9,
    look: 1.2,
  },
  {
    id: 'timber',
    label: 'Timber run',
    s: 310,
    back: 16,
    side: 9,
    up: 5.5,
    look: 1.2,
  },
  {
    id: 'ramp',
    label: 'Log ramp',
    s: 412,
    back: 18,
    side: -9,
    up: 7,
    look: 1.6,
  },
  {
    id: 'bridge',
    label: 'Timber bridge',
    s: 450,
    back: 18,
    side: 11,
    up: 6.5,
    look: 1.6,
  },
  {
    id: 'switchback',
    label: 'Switchback',
    s: 600,
    back: 18,
    side: 12,
    up: 8,
    look: 1.6,
  },
  {
    id: 'launch',
    label: 'Glider launch',
    s: 648,
    back: 10,
    side: 7,
    up: 4.5,
    look: 1.4,
  },
  {
    id: 'falls',
    label: 'Mid-glide falls',
    s: 720,
    back: 0,
    side: 0,
    up: 0,
    look: 8,
  },
  {
    id: 'water',
    label: 'Underwater',
    s: 850,
    back: 11,
    side: 0,
    up: 0.9,
    look: 0.2,
  },
  {
    id: 'mill',
    label: 'Mill pond',
    s: 970,
    back: 18,
    side: -12,
    up: 7,
    look: 1.2,
  },
  {
    id: 'home',
    label: 'Home stretch',
    s: 1100,
    back: 18,
    side: 11,
    up: 6.5,
    look: 1.4,
  },
  {
    id: 'chase',
    label: 'Chase seat 0',
    s: 40,
    back: 0,
    side: 0,
    up: 0,
    look: 0,
  },
  {
    id: 'split',
    label: '4-way split',
    s: 80,
    back: 0,
    side: 0,
    up: 0,
    look: 0,
  },
  {
    id: 'orbit',
    label: 'Orbit overview',
    s: 0,
    back: 0,
    side: 0,
    up: 0,
    look: 0,
  },
  {
    id: 'grid0',
    label: 'Grid countdown seat 0',
    s: 0,
    back: 0,
    side: 0,
    up: 0,
    look: 0,
  },
  {
    id: 'grid1',
    label: 'Grid countdown seat 1',
    s: 0,
    back: 0,
    side: 0,
    up: 0,
    look: 0,
  },
  {
    id: 'grid2',
    label: 'Grid countdown seat 2',
    s: 0,
    back: 0,
    side: 0,
    up: 0,
    look: 0,
  },
  {
    id: 'grid3',
    label: 'Grid countdown seat 3',
    s: 0,
    back: 0,
    side: 0,
    up: 0,
    look: 0,
  },
  {
    id: 'pass',
    label: 'Close pass',
    s: 0,
    back: 0,
    side: 0,
    up: 0,
    look: 0,
  },
  {
    id: 'crossing',
    label: 'Railroad crossing',
    s: 78,
    back: 16,
    side: 12,
    up: 6,
    look: 1.4,
  },
  {
    id: 'canyon',
    label: 'Canyon walls',
    s: 300,
    back: 14,
    side: -8,
    up: 5,
    look: 1.4,
  },
  {
    id: 'grandstand',
    label: 'Start grandstand',
    s: 10,
    back: 8,
    side: -18,
    up: 4.5,
    look: 1.6,
  },
  {
    id: 'curtain',
    label: 'Falls curtain',
    s: 792,
    back: 16,
    side: 8,
    up: 5,
    look: 1.6,
  },
  {
    id: 'mist',
    label: 'Mist curtain',
    s: 268,
    back: 14,
    side: 8,
    up: 5,
    look: 1.4,
  },
  {
    id: 'elk',
    label: 'Elk crossing',
    s: 548,
    back: 14,
    side: 10,
    up: 5.5,
    look: 1.4,
  },
  {
    id: 'boost',
    label: 'Boost pad',
    s: 632,
    back: 12,
    side: 6,
    up: 4,
    look: 1.2,
  },
  {
    id: 'downtown',
    label: 'Downtown hairpin',
    s: 160,
    back: 16,
    side: 14,
    up: 6,
    look: 1.6,
  },
]

function chaseCamShot(id: string) {
  return (
    id === 'chase' ||
    id === 'split' ||
    id === 'orbit' ||
    id === 'pass' ||
    id.startsWith('grid')
  )
}

function gridSeat(id: string) {
  if (!id.startsWith('grid')) return -1
  const n = Number(id.slice(4))
  return n >= 0 && n <= 3 ? n : -1
}

const track = compileTrack(fallsCourse)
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

const params = new URLSearchParams(location.search)
let quality = (params.get('quality') as GpQuality) || 'high'
let world = new GpWorld(track, { quality, phone: quality === 'low' })
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: quality !== 'low',
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
})
renderer.autoClear = false
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1))
const cameras = Array.from(
  { length: 4 },
  () => new T.PerspectiveCamera(60, 1, 0.12, 220),
)
const overview = new T.PerspectiveCamera(55, 1, 0.12, 420)
const inputs = new Map<number, Input>()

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
let frameSum = 0
let shot = params.get('shot') || 'chase'
let previewLap = Number(params.get('lap') || '1') || 1

function jumpTo(tick: number) {
  race = boot()
  const target = Math.max(0, tick | 0)
  for (let i = 0; i < target; i++) {
    inputs.clear()
    for (const k of race.karts)
      inputs.set(k.seat, gpScriptedDrive(race, k.seat))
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
    for (const k of probe.karts)
      inputs.set(k.seat, gpScriptedDrive(probe, k.seat))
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
    for (const k of probe.karts)
      inputs.set(k.seat, gpScriptedDrive(probe, k.seat))
    stepGp(probe, inputs)
    const lap = Math.max(1, probe.gp!.leaderLap || 1)
    if (kind === 'curtain' && s < 780 && lap < 2) continue
    const poses = hazardPoseLap(track, probe.tick, true, lap)
    const hit = poses.find((p) => p.kind === kind && p.active)
    if (kind === 'train' && Math.abs(hit?.trainOffset ?? Infinity) > 0.3)
      continue
    if (!hit || (kind === 'elk' && Math.abs(hit.phase - 0.875) > 0.015))
      continue
    const lead = probe.gp!.karts[0]
    if (Math.abs(lead.wrapS - s) < 22) return i + 2
    if (near < 0) near = i + 2
  }
  return near >= 0 ? near : tickForStation(s)
}

function applyShot(id: string) {
  const seat = gridSeat(id)
  if (seat >= 0) jumpGrid(seat)
  else if (id === 'pass') jumpPass()
  else if (id === 'crossing') jumpTo(tickForHazard('train', 78))
  else if (id === 'elk') jumpTo(tickForHazard('elk', 548))
  else if (id === 'mist') jumpTo(tickForHazard('curtain', 268))
  else if (id === 'curtain') jumpTo(tickForStation(792))
  else if (!chaseCamShot(id)) {
    const spec = SHOTS.find((s) => s.id === id)
    if (spec) jumpTo(tickForStation(spec.s || 8))
  }
}

function tickForStation(s: number) {
  const probe = boot()
  for (let i = 0; i < 12000; i++) {
    inputs.clear()
    for (const k of probe.karts)
      inputs.set(k.seat, gpScriptedDrive(probe, k.seat))
    stepGp(probe, inputs)
    const lead = probe.gp!.karts[0]
    if (lead.lap >= 1 && Math.abs(lead.wrapS - s) < 8) return i
  }
  return 600
}

function applyShotCam(cam: T.PerspectiveCamera, id: string, aspect: number) {
  const spec = SHOTS.find((s) => s.id === id)
  if (!spec || chaseCamShot(spec.id)) return false
  at(track, spec.s, 0, pose)
  const rx = Math.cos(pose.yaw)
  const rz = Math.sin(pose.yaw)
  cam.position.set(
    pose.x - pose.tx * spec.back + rx * spec.side,
    pose.y + spec.up,
    pose.z - pose.tz * spec.back + rz * spec.side,
  )
  let lx = pose.x + pose.tx * 10
  let ly = pose.y + spec.look
  let lz = pose.z + pose.tz * 10
  if (id === 'falls') {
    const a = fallsAnchor(track)
    const fx = Math.sin(a.yaw)
    const fz = Math.cos(a.yaw)
    const rx = Math.cos(a.yaw)
    const rz = -Math.sin(a.yaw)
    cam.position.set(a.x + fx * 40 + rx * 26, 13.2, a.z + fz * 40 + rz * 26)
    lx = a.x
    ly = 10.2
    lz = a.z
  }
  if (id === 'water') {
    const k = race.gp!.karts[0]
    cam.position.set(
      k.x - Math.sin(k.yaw) * 10.5 + Math.cos(k.yaw) * 1.6,
      Math.max(k.y + 1.15, -2.35),
      k.z + Math.cos(k.yaw) * 10.5 + Math.sin(k.yaw) * 1.6,
    )
    lx = k.x + Math.sin(k.yaw) * 8
    ly = k.y + 0.45
    lz = k.z - Math.cos(k.yaw) * 8
  }
  if (id === 'start') {
    lx = 0
    ly = 2.2
    lz = -24
  }
  if (id === 'launch') {
    const a = fallsAnchor(track)
    at(track, 644, 2, pose)
    cam.position.set(pose.x - pose.tx * 12, pose.y + 4.8, pose.z - pose.tz * 12)
    lx = a.x * 0.48 + (pose.x + pose.tx * 36) * 0.52
    ly = 8.2
    lz = a.z * 0.48 + (pose.z + pose.tz * 36) * 0.52
  }
  if (id === 'switchback') {
    const a = fallsAnchor(track)
    lx = a.x * 0.55 + lx * 0.45
    ly = 8
    lz = a.z * 0.55 + lz * 0.45
  }
  if (id === 'bridge') {
    at(track, 436, 0, pose)
    cam.position.set(pose.x - pose.tx * 14, pose.y + 3.2, pose.z - pose.tz * 14)
    lx = pose.x + pose.tx * 16
    ly = pose.y + 1.4
    lz = pose.z + pose.tz * 16
  }
  if (id === 'grandstand') {
    at(track, 8, -4, pose)
    cam.position.set(pose.x + pose.tx * 2, pose.y + 2.6, pose.z + pose.tz * 2)
    at(track, 10, -16.8, pose)
    lx = pose.x
    ly = pose.y + 1.8
    lz = pose.z
  }
  if (id === 'elk') {
    at(track, 548, 0, pose)
    cam.position.set(
      pose.x - pose.tx * 8 + rx * 6,
      pose.y + 3.2,
      pose.z - pose.tz * 8 + rz * 6,
    )
    lx = pose.x
    ly = pose.y + 1.2
    lz = pose.z
  }
  if (id === 'crossing') {
    at(track, 78, 0, pose)
    cam.position.set(
      pose.x - pose.tx * 14 - rx * 10,
      pose.y + 5.2,
      pose.z - pose.tz * 14 - rz * 10,
    )
    lx = pose.x
    ly = pose.y + 1.2
    lz = pose.z
  }
  if (id === 'boost') {
    at(track, 632, 0, pose)
    cam.position.set(pose.x - pose.tx * 8, pose.y + 3.4, pose.z - pose.tz * 8)
    lx = pose.x + pose.tx * 4
    ly = pose.y + 0.4
    lz = pose.z + pose.tz * 4
  }
  cam.lookAt(lx, ly, lz)
  cam.fov = id === 'falls' ? 56 : 54
  cam.aspect = aspect
  cam.near = 0.12
  cam.far = 520
  cam.updateProjectionMatrix()
  world.followSky(cam)
  return true
}

function resize() {
  const w = canvas.clientWidth || 1280
  const h = canvas.clientHeight || 720
  renderer.setSize(w, h, false)
}

function draw(now: number) {
  const dt = Math.min(50, now - last)
  last = now
  if (playing) {
    acc += dt
    while (acc >= 1000 / 60) {
      inputs.clear()
      for (const k of race.karts)
        inputs.set(k.seat, gpScriptedDrive(race, k.seat))
      stepGp(race, inputs)
      acc -= 1000 / 60
    }
  }
  world.setPreviewLap(previewLap)
  world.update(race, dt)
  world.setUnderwater((shotSel.value || shot) === 'water')
  const w = canvas.width
  const h = canvas.height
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
      renderer.setScissor(left, bottom, pw, ph)
      renderer.setViewport(left, bottom, pw, ph)
      renderer.render(world.scene, cameras[i])
    }
  } else {
    renderer.setScissor(0, 0, w, h)
    renderer.setViewport(0, 0, w, h)
    const cam = cameras[0]
    if (mode === 'orbit') {
      const fog = world.scene.fog
      if (fog && 'far' in fog) fog.far = 880
      overview.position.set(-36, 118, -40)
      overview.lookAt(-8, 2, 110)
      overview.aspect = w / h
      overview.near = 0.4
      overview.far = 1400
      overview.updateProjectionMatrix()
      world.followSky(overview)
      renderer.render(world.scene, overview)
    } else if (!applyShotCam(cam, mode, w / h)) {
      const seat = Number(camSel.value) || 0
      world.camera(seat, cam, w / h, dt)
      renderer.render(world.scene, cam)
    } else {
      renderer.render(world.scene, cam)
    }
  }
  frames++
  frameSum += dt
  const gp = race.gp!
  const lead = gp.karts[0]
  status.textContent = `${playing ? 'LIVE' : 'PAUSE'}  tick ${race.tick}  lap ${lead.lap}  s ${lead.wrapS.toFixed(0)}`
  readout.textContent = `v ${Math.hypot(lead.vx, lead.vz).toFixed(1)}  draws ${renderer.info.render.calls}  tris ${renderer.info.render.triangles}`
  scrub.value = String(race.tick)
  requestAnimationFrame(draw)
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
  world = new GpWorld(track, { quality, phone: quality === 'low' })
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
      jump: (tick: number) => void
      setShot: (id: string) => void
      setLap: (lap: number) => void
      pause: () => void
      stats: () => { frames: number; avg: number; calls: number; tris: number }
    }
  }
}

window.gpLab = {
  ready: true,
  race: () => race,
  world: () => world,
  renderer,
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
  pause: () => {
    playing = false
  },
  stats: () => ({
    frames,
    avg: frames ? frameSum / frames : 0,
    calls: renderer.info.render.calls,
    tris: renderer.info.render.triangles,
  }),
}

requestAnimationFrame(draw)
