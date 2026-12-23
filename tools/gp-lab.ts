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
import { KIND } from '../packages/view/gp/mesh'
import { LAP_SKY, NIGHT_SKY } from '../packages/view/gp/sky'
import type { Plot } from '../packages/view/gp/world'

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

type View = {
  /** Metres behind the station, right of the centreline and above the road. */
  back: number
  side: number
  up: number
  /** Where to look: metres ahead, right and above the road there. */
  ahead?: number
  lat?: number
  look?: number
}
type Shot = { id: string; label: string; s: number; view?: View }

const from = (
  id: string,
  label: string,
  s: number,
  view: [back: number, side: number, up: number],
  aim: [ahead: number, lat: number, look: number] = [10, 0, 1.4],
): Shot => ({
  id,
  label,
  s,
  view: {
    back: view[0],
    side: view[1],
    up: view[2],
    ahead: aim[0],
    lat: aim[1],
    look: aim[2],
  },
})
/** The race camera of a driver who is passing station `s`. */
const ride = (id: string, label: string, s = 0): Shot => ({ id, label, s })

const SHOTS: Shot[] = [
  from('start', 'Start / depot', 8, [26, 9, 6], [22, -6, 3]),
  from('hairpin', 'Depot hairpin', 118, [16, 10, 9], [18, 0, 1]),
  from('timber', 'Timber run', 190, [18, 5, 5]),
  from('ramp', 'Log ramp', 366, [18, -7, 6]),
  from('bridge', 'Timber trestle', 440, [20, 24, 7], [20, 0, 0]),
  from('switchback', 'Rock climb', 560, [18, 5, 7], [20, -2, 3]),
  from('launch', 'Glider launch', 640, [14, 3, 5.4], [60, 0, -4]),
  from('falls', 'Mid-glide falls', 724, [0, 10, 20], [74, -14, 17]),
  from('water', 'Underwater', 806, [12, 3, 3], [14, -2, 3]),
  from('mill', 'Sawmill', 1000, [18, -7, 7], [30, 0, 2]),
  from('home', 'Home stretch', 1090, [18, 9, 7]),
  ride('chase', 'Chase seat 0'),
  ride('split', '4-way split'),
  ride('orbit', 'Orbit overview'),
  ride('grid0', 'Grid countdown seat 0'),
  ride('grid1', 'Grid countdown seat 1'),
  ride('grid2', 'Grid countdown seat 2'),
  ride('grid3', 'Grid countdown seat 3'),
  ride('pass', 'Close pass'),
  from('crossing', 'Railroad crossing', 66, [22, -7, 6], [4, 0, 1.4]),
  from('canyon', 'Gorge walls', 860, [8, 5, 11], [30, 0, 5]),
  from('grandstand', 'Start grandstand', 1184, [2, 4, 2.6], [4, -17, 2]),
  from('curtain', 'Mill flume', 1010, [14, 3, 4], [16, 0, 2]),
  from('mist', 'Steam vents', 232, [16, 4, 4]),
  from('elk', 'Elk crossing', 514, [16, 4, 4], [2, 0, 1.4]),
  from('boost', 'Boost pad', 632, [10, 0, 4], [4, 0, 0]),
  from('downtown', 'Downtown hairpin', 128, [10, 11, 6], [8, -20, 3]),
  from('overpass', 'Overpass', 34, [18, 4, 7], [24, 8, 4]),
  from('cedars', 'Giant cedars', 226, [12, 2, 5], [26, 0, 5]),
  from('logs', 'Rolling logs', 316, [16, 3, 4], [10, 0, 1]),
  from('bigfoot', 'Bigfoot', 596, [14, -2, 4], [0, 3, 2]),
  from('saw', 'Saw shed', 1048, [18, 1, 3.4], [2, 0, 1.6]),
  from('dock', 'Landing dock', 906, [14, 9, 9], [30, 6, 2]),
  ride('glide', 'Gliding past the falls', 740),
  ride('dive', 'Swimming', 830),
]

function chaseCamShot(id: string) {
  return !SHOTS.find((s) => s.id === id)?.view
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

/** `?night=1` puts lamps along the road; `?kinds=1` shows every surface. */
function dress(plot: Plot) {
  if (params.get('night')) {
    LAP_SKY.fill(NIGHT_SKY)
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
      plot.lamps.add(p.x, p.y + 6.2, p.z, hue, 17, 1.6)
    }
  }
  if (params.get('kinds')) {
    const paints: Record<string, string> = {
      road: '#5b5f70',
      leaf: '#4fae3c',
      rock: '#8d7a63',
      wood: '#b07a45',
      plain: '#e8523f',
      snow: '#f2f7ff',
      wet: '#4a4e5e',
      brick: '#b4563c',
      tile: '#2f9fb0',
      metal: '#b9c2cc',
      glass: '#ffd98a',
      sand: '#e7cf96',
      foam: '#5fb8c8',
      stucco: '#f0dcc0',
      gloss: '#e23b3b',
    }
    Object.entries(KIND).forEach(([name, kind], i) => {
      const s = 14 + Math.floor(i / 2) * 9
      const p = at(track, s, i % 2 ? 4.6 : -4.6, 0)
      const [b] = plot.at(s)
      b.kind = kind
      b.phase = 0.3
      b.box(paints[name], p.x, p.y + 0.15, p.z, 7, 0.4, 7)
      b.box(paints[name], p.x, p.y + 2.2, p.z, 3, 4, 3, { y: 0.5 })
      b.lump(paints[name], p.x + 2.4, p.y + 1.2, p.z + 1.6, 1, 1, 1, i, 1)
      b.kind = KIND.plain
      b.phase = 0
    })
  }
}

let world = new GpWorld(track, { quality, phone: quality === 'low', dress })
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
})
renderer.autoClear = false
// Count every pass of a frame together.
renderer.info.autoReset = false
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
      (p) => p.kind === kind && p.active && Math.abs(p.s - s) < 12,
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

const STAGED: Record<string, [kind: string, s: number]> = {
  crossing: ['train', 66],
  elk: ['elk', 514],
  mist: ['curtain', 232],
  logs: ['log', 326],
  bigfoot: ['bigfoot', 596],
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
  world.update(race, dt)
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
      overview.position.set(190, 330, 330)
      overview.lookAt(200, 0, 20)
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
  world = new GpWorld(track, { quality, phone: quality === 'low', dress })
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
      /** Puts the camera anywhere, or gives it back with null. */
      look: (s: number | null, view?: View) => void
      /** Holds seat 0's stick up (1) or down (-1), or lets go with null. */
      stick: (lift: number | null) => void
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
  stick: (lift) => {
    pitch = lift
  },
  look: (s, view) => {
    free = s === null || !view ? null : { s, view }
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
