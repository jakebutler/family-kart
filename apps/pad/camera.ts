import { el, type Status } from '../../packages/contracts'
import { crew } from '../../packages/contracts/crew'
import { courseReceiver } from '../../packages/contracts/course'
import { mixTurn } from '../../packages/gp/rides/turn'
import { createRace, setRoute, type Race } from '../../packages/sim'
import { trialTrack } from '../../packages/sim/trial'
import { raceHud, resetHud } from './hud'
import type { Track } from '../../packages/view'
import { colorOf } from '../../packages/view/battle/colors'
import type { GpTrack, GpView, GpViewMsg } from '../../packages/gp/types'
import type { ArenaKey } from '../../packages/battle/types'

type View = { t: 'view'; epoch: number; race: Race | null }
type Snapshot = { time: number; race: Race }

// This is strictly a presentation buffer. Never advance the simulation on a phone.
// Aim one packet behind (12 Hz) and keep the most recent position on late packets.
function interpolate(samples: Snapshot[], now: number): Race {
  const at = now - delayMs
  while (samples.length > 1 && samples[1].time <= at) samples.shift()
  const [a, b] = samples
  if (!b || at <= a.time) return a.race
  const mix = (at - a.time) / (b.time - a.time)
  if (a.race.battle && blendBattle) return blendBattle(a.race, b.race, mix)
  const lerp = (x: number, y: number) => x + (y - x) * mix
  const result: Race = {
    ...a.race,
    tick: lerp(a.race.tick, b.race.tick),
    karts: a.race.karts.map((k, i) => {
      const next = b.race.karts[i]
      if (!next || next.seat !== k.seat || k.resets !== next.resets) return k
      return {
        ...k,
        s: lerp(k.s, next.s),
        x: lerp(k.x, next.x),
        v: lerp(k.v, next.v),
        turn: lerp(k.turn, next.turn),
      }
    }),
  }
  if (a.race.ghost && b.race.ghost) {
    const g = a.race.ghost,
      h = b.race.ghost
    result.ghost = {
      ...g,
      s: lerp(g.s, h.s),
      x: lerp(g.x, h.x),
      turn: lerp(g.turn, h.turn),
    }
  }
  if (a.race.gp && b.race.gp) {
    result.gp = {
      ...a.race.gp,
      karts: a.race.gp.karts.map((k, i) => {
        const next = b.race.gp!.karts[i]
        if (!next || next.seat !== k.seat) return k
        const resetA = a.race.karts.find((d) => d.seat === k.seat)?.resets
        const resetB = b.race.karts.find((d) => d.seat === k.seat)?.resets
        if (resetA !== resetB) return k
        const yaw = next.yaw - k.yaw
        return {
          ...k,
          x: lerp(k.x, next.x),
          y: lerp(k.y, next.y),
          z: lerp(k.z, next.z),
          yaw: k.yaw + Math.atan2(Math.sin(yaw), Math.cos(yaw)) * mix,
          pitch: lerp(k.pitch, next.pitch),
          roll: lerp(k.roll, next.roll),
          // Not across the line.
          wrapS:
            Math.abs(next.wrapS - k.wrapS) < 60
              ? lerp(k.wrapS, next.wrapS)
              : k.wrapS,
          ...(k.ride !== undefined &&
            k.ride === next.ride && {
              rideU: lerp(k.rideU ?? 0, next.rideU ?? 0),
            }),
          ...((k.flat || next.flat) && mixTurn(k, next, mix)),
        }
      }),
    }
    const balls = b.race.gp.balls
    if (balls)
      result.gp.balls = a.race.gp.balls?.map((from, i) => {
        const to = balls[i]
        // One that was thrown back in is not dragged across the pitch.
        if (
          !to?.live ||
          !from.live ||
          Math.hypot(to.x - from.x, to.z - from.z) > 9
        )
          return from
        return {
          ...from,
          x: lerp(from.x, to.x),
          y: lerp(from.y, to.y),
          z: lerp(from.z, to.z),
        }
      })
  }
  return result
}

let blendBattle: ((a: Race, b: Race, mix: number) => Race) | undefined
const canvas = el<HTMLCanvasElement>('chase')
/** The marks of a battle over this phone's own picture. */
let Marks: typeof import('../shared/battle-aims').Aims | undefined
let marks: InstanceType<NonNullable<typeof Marks>> | undefined
/** They keep off the thumbs and the names. */
function thumbs(em: number) {
  const { height, right } = controller.getBoundingClientRect()
  const box = (id: string) => el(id).getBoundingClientRect()
  const [stick, item, brake] = ['stick', 'item', 'brake'].map(box)
  const mirrored = stick.left > item.left
  const top = (height * 0.23) / em
  const [l, r] = [
    [stick.top, stick.right],
    [Math.min(item.top, brake.top), right - Math.min(item.left, brake.left)],
  ]
  // The other way round it is much the same, so the larger of both will do.
  const high = (height - Math.min(l[0], r[0])) / em
  const wide = Math.max(l[1], r[1]) / em
  return {
    item: top,
    top,
    radar: mirrored ? high : (height - r[0]) / em,
    wide: mirrored ? wide : r[1] / em,
    feed: mirrored ? high : (height - l[0]) / em,
    news: mirrored ? wide : l[1] / em,
    gap: 3,
    inset: 2,
  }
}
function mark(race: Race, seat: number) {
  const { battle } = race
  if (!battle || !Marks) return
  marks ??= new Marks(controller, thumbs)
  marks.show(track!.spots(seat), {
    colors: (race.looks ?? crew).map(colorOf),
    balloons: battle.drivers.map((d) => d.balloons),
  })
}
const controller = el('controller')
const toggle = el<HTMLButtonElement>('camera')
const label = el('viewLabel')
const samples: Snapshot[] = []
let receive = courseReceiver()
let route: Parameters<typeof setRoute>[0] = null
let status: Status | undefined
let track: Track | undefined
let pending = false
let failed = false
let controlsOnly = false
/** What the player chose by hand: controls only or the race view. */
let chosen: boolean | undefined
let gpTrackLocal: GpTrack | null = null
let gpBase: Race | null = null
let applyGpView:
  ((base: Race, view: GpView, track: GpTrack | null) => Race) | undefined
let leaveGp = () => {}
let warmed = false
let frame = 0
// Start each session with a light grid preview. Limit GPU work if a handset
// struggles with a chase camera. Input and snapshots keep their own clocks.
let lastRender = 0,
  lastDraw = 0,
  consecutiveSlow = 0,
  consecutiveFast = 0,
  quality = 0.74
function adapt(now: number) {
  if (lastDraw) {
    const ms = now - lastDraw
    consecutiveSlow = ms > 64 ? consecutiveSlow + 1 : 0
    consecutiveFast = ms < 46 ? consecutiveFast + 1 : 0
    if (consecutiveSlow >= 5 && quality > 0.61) {
      quality = 0.61
      consecutiveSlow = 0
    } else if (consecutiveFast >= 80 && quality < 0.94) {
      quality = quality < 0.7 ? 0.74 : 0.94
      consecutiveFast = 0
    }
  }
  lastDraw = now
}
let lastWidth = 0
let lastHeight = 0
let version = 0
let delayMs = 75
let lastCame = 0

function racing() {
  return (
    status &&
    (!status.finished || status.mode === 'battle') &&
    (status.phase === 'race' || status.phase === 'countdown')
  )
}
function show(active = false, option = '') {
  if (active !== controller.classList.contains('live')) {
    controller.classList.toggle('live', active)
    toggle.setAttribute('aria-pressed', String(active))
  }
  if (label.textContent !== option) {
    label.textContent = option
    toggle.hidden = !option
    controller.classList.toggle('has-camera', !!option)
  }
}
/** The race's clock on this phone's own: when its first step was, about. */
let start = NaN
/**
 * When a picture was meant to come. Some take longer over the air than others,
 * and at the time that they came karts would seem to speed up and slow down.
 */
function timeOf(tick: number, came: number) {
  const meant = came - (tick * 1000) / 60
  // After a pause or a stall the clocks begin anew.
  if (!(Math.abs(meant - start) < 200)) start = meant
  start += (meant - start) * 0.1
  const at = start + (tick * 1000) / 60
  const time = Math.max(came - 40, Math.min(came + 10, at))
  return Math.max(samples.at(-1)?.time ?? 0, time)
}
function stop() {
  cancelAnimationFrame(frame)
  frame = 0
  samples.length = 0
  delayMs = 75
  resetHud()
  show()
}
function dispose() {
  version++
  pending = warmed = false
  track?.dispose()
  marks?.dispose()
  marks = undefined
  track = undefined
  gpTrackLocal = null
  gpBase = null
}
function fail() {
  failed = true
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  show(false, racing() ? 'Retry view' : '')
  dispose()
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  fail()
})
let revived = 0
canvas.addEventListener('webglcontextrestored', () => {
  // A phone that keeps losing it is out of memory, so do not insist.
  if (!failed || revived++ > 2) return
  failed = false
  schedule()
})

let warn = () => {}
/** `busy` runs before this phone stands still to build a course. */
export function onBusy(busy: () => void) {
  warn = busy
}
async function open() {
  const request = version
  pending = true
  if (racing()) show(false, 'Loading…')
  try {
    const view = await import('../../packages/view')
    if (version !== request) return
    if (!status) {
      pending = false
      return
    }
    if (status.engine === 'gp') {
      const gp = await import('../../packages/gp')
      if (version !== request) return
      const key = status.courseKey ?? ''
      if (status.mode === 'battle') {
        const battle = await import('../../packages/battle')
        if (version !== request) return
        warn()
        if (!battle.ARENA_KEYS.includes(key as ArenaKey))
          throw Error('Unknown arena')
        gp.setGpTrack(null)
        battle.setArena(key as ArenaKey)
        blendBattle = battle.blendBattle
        Marks = (await import('../shared/battle-aims')).Aims
        leaveGp = () => battle.setArena(null)
      } else {
        warn()
        const course = gp.COURSES[key]
        // A phone that still runs yesterday's page may not know a new course.
        if (!course) throw Error('Unknown course')
        gpTrackLocal = gp.compileTrack(course)
        // The host leaves the item boxes out of a time trial.
        if (status.mode === 'trial') gpTrackLocal = trialTrack(gpTrackLocal)
        gp.setGpTrack(gpTrackLocal)
        leaveGp = () => gp.setGpTrack(null)
      }
      applyGpView = gp.applyGpView
      const opened = await view.Track.open(canvas, true)
      if (version !== request) {
        opened.dispose()
        return
      }
      track = opened
    } else {
      leaveGp()
      setRoute(route, status.party)
      track = new view.Track(canvas, true)
    }
    pending = false
    schedule()
  } catch {
    if (version === request) fail()
  }
}
function render(now: number) {
  frame = 0
  if (!track || !status || !samples.length || document.hidden) return
  const playing = racing()
  if (playing && now - samples[samples.length - 1].time > 1000) {
    samples.length = 0
    resetHud()
    show(false, 'View paused')
    return
  }
  if (playing && now - lastRender < 30) {
    schedule()
    return
  }
  lastRender = now
  const race = interpolate(samples, now)
  const driver = race.karts.find((k) => k.seat === status?.seat)
  if (!driver) return
  try {
    // No devicePixelRatio multiplier. Limit fill rate on tablets and big phones.
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    // The grid is static. Keep receiving snapshots but don't enqueue
    // duplicate draws while the other renderer warms up on the TV.
    if (
      status.phase === 'countdown' &&
      controller.classList.contains('live') &&
      width === lastWidth &&
      height === lastHeight
    ) {
      schedule()
      return
    }
    // A Grand Prix finds its own size.
    track.scale =
      status.engine === 'gp' ? 0 : Math.min(quality, 780 / Math.max(width, 1))
    if (!track.draw(race, status.seat, true)) {
      schedule()
      return
    }
    mark(race, status.seat)
    if (status.phase === 'race') adapt(now)
    else lastDraw = 0
    lastWidth = width
    lastHeight = height
    warmed = true
    if (playing) {
      show(true, status.finished ? 'Results' : 'Controls')
      schedule()
    }
  } catch {
    fail()
  }
}
function schedule() {
  if (!samples.length || !status || document.hidden) return
  if (!racing() && (status.phase !== 'lobby' || warmed)) return
  if (controlsOnly || failed) {
    show(false, racing() ? (failed ? 'Retry view' : 'Race view') : '')
    return
  }
  if (pending || frame) return
  if (!track) void open()
  else frame = requestAnimationFrame(render)
}

toggle.onclick = () => {
  if (failed) {
    failed = false
    controlsOnly = false
  } else controlsOnly = !controlsOnly
  chosen = controlsOnly
  if (controlsOnly) {
    cancelAnimationFrame(frame)
    frame = 0
    show(false, 'Race view')
  } else schedule()
}

/** Whom this phone's own picture shows once its driver is out. */
export const watched = () =>
  (status &&
    controller.classList.contains('live') &&
    track?.watching(status.seat)) ||
  ''
/** Shows the next driver on this phone's own picture. */
export const watchNext = () => {
  if (status) track?.another(status.seat)
}

/** Everything that decides which world this phone has to build. */
const worldOf = (s: Status) =>
  s.engine === 'gp'
    ? ['gp', s.courseKey, s.mode === 'trial', s.holiday].join()
    : [s.engine, s.party, s.holiday].join()

export function cameraState(next?: Status) {
  if (next && status && worldOf(status) !== worldOf(next)) {
    stop()
    dispose()
    failed = false
  }
  // In a Grand Prix the driver watches the TV, unless the TV has no pane for
  // each kart. Then this phone is the only place to see your own.
  if (next) controlsOnly = chosen ?? (next.engine === 'gp' && !next.shared)
  if (next && status?.mode !== next.mode) warmed = false
  // The grid and the live race share one scene. Keep the last grid image
  // during this transition so the buttons don't jump under a held thumb.
  // Incoming packets are still checked against the new epoch below.
  const starting =
    next?.phase === 'race' &&
    status?.phase === 'countdown' &&
    status.gen === next.gen
  if (
    !next ||
    status?.gen !== next.gen ||
    (!starting && status.epoch !== next.epoch) ||
    (next.finished && next.mode !== 'battle')
  )
    stop()
  status = next
}

export function cameraMessage(data: object & { t: unknown }) {
  if (data.t === 'course') {
    const next = receive(data)
    if (next !== undefined && JSON.stringify(route) !== JSON.stringify(next)) {
      stop()
      dispose()
      route = next
    }
    return
  }
  if (data.t !== 'view' || !status) return
  const packet = data as View | GpViewMsg
  const { epoch } = packet
  // On a direct line one may overtake another.
  const newest = samples.at(-1)?.race.tick ?? 0
  const { tick } = packet.race ?? {}
  if (tick !== undefined && tick < newest && newest - tick < 60) return
  let race = (packet as View).race
  if (
    status.engine === 'gp' &&
    packet.race &&
    'gpView' in packet.race &&
    packet.race.gpView
  ) {
    gpBase ??= createRace(
      packet.race.karts.map((k) => k.seat),
      packet.race.seed,
    )
    race = applyGpView
      ? applyGpView(gpBase, packet.race.gpView, gpTrackLocal)
      : gpBase
    gpBase = race
  }
  if (epoch !== status.epoch) return
  if (!race) {
    stop()
    return
  }
  if (!racing() && status.phase !== 'lobby') return
  if (
    !Array.isArray(race.karts) ||
    !race.karts.some((k) => k.seat === status?.seat)
  )
    return
  const came = performance.now()
  const prev = samples.at(-1)
  if (prev) {
    const gap = came - lastCame
    if (gap > 300 || prev.race.tick > race.tick) samples.length = 0
    else delayMs = Math.max(35, Math.min(100, delayMs * 0.85 + gap * 0.15))
  }
  // Without the picture this phone knows no places. The host tells it instead.
  if (!race.battle && (status.engine !== 'gp' || race.gp))
    raceHud(
      status,
      race,
      race.gp ? race.gp.laps * race.gp.lapLength : (route?.length ?? 320),
    )
  lastCame = came
  samples.push({ time: timeOf(race.tick, came), race })
  if (samples.length > 5) samples.shift()
  schedule()
}
export function closeCamera() {
  cameraState()
  dispose()
  route = null
  receive = courseReceiver()
  failed = false
}
