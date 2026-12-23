import type { Input, Status } from '../../packages/contracts'
import { buildOf } from '../../packages/contracts/crew'
import { raceMs, rank, type Race } from '../../packages/sim'
import type { Cue } from './effects'
import { trialTrack } from '../../packages/sim/trial'
import { gpCourses, gpOn, isGpKey } from './gp-courses'

type GpApi = typeof import('../../packages/gp')
type GpTune = import('../../packages/gp/types').GpTune
type GpClass = import('../../packages/gp/types').GpClass
type GpTrack = import('../../packages/gp/types').GpTrack
type Skill = 'easy' | 'normal' | 'hard'

let api: GpApi | undefined
let session = false
let pendingTune: GpTune | undefined
let liveTune = false
let klass: GpClass = 'rally'

export function gpSession() {
  return session
}

export function gpApi() {
  return api
}

export async function loadGp() {
  api ??= await import('../../packages/gp')
  return api
}

// Built courses, so that a cup or a rematch does not build one twice.
const built = new Map<string, GpTrack>()

/**
 * Loads a Grand Prix course. False if this key is not one, or GP is off. A time
 * trial runs on the same road without item boxes.
 */
export async function enterGp(key: string, trial = false) {
  if (!gpOn(key)) return false
  const gp = await loadGp()
  if (!gp.isGpCourse(key)) return false
  const track = built.get(key) ?? gp.compileTrack(gp.COURSES[key])
  built.set(key, track)
  gp.setGpTrack(trial ? trialTrack(track) : track)
  session = true
  return true
}

export function leaveGp() {
  session = false
  api?.setGpTrack(null)
}

export function gpKey() {
  return api?.gpTrack()?.key ?? ''
}

export function gpName() {
  const key = gpKey()
  return isGpKey(key) ? gpCourses[key].name : 'Grand Prix'
}

export function gpHash() {
  return api?.gpTrack()?.hash ?? ''
}

export function setGpClass(next: GpClass) {
  klass = next
}

export function gpClass() {
  return klass
}

export function setPendingTune(tune: GpTune | undefined, live = false) {
  pendingTune = tune
  liveTune = live
}

export function gpPendingTune() {
  return pendingTune
}

export function gpLiveTune() {
  return liveTune
}

export function configureGp(
  race: Race,
  hazards: boolean,
  autoGas: boolean[] = [false, false, false, false],
  skill: Skill = 'easy',
) {
  if (!api || !session) return
  const track = api.gpTrack()
  if (!track) return
  const kid = klass === 'picnic'
  api.initGp(race, track, {
    klass,
    laps: 3,
    hazards,
    tune: pendingTune ?? api.defaultTune(),
    liveTune,
    assists: [kid, kid, kid, kid],
    autoGas: autoGas.slice(),
    cornering: skill === 'hard' ? 2 : skill === 'normal' ? 1 : 0,
    builds: race.looks?.map(buildOf),
  })
}

export function gpCpu(race: Race, seat: number, skill: Skill): Input {
  return api?.gpBot(race, seat, skill) ?? { steer: 0, brake: false, gas: false }
}

export function stepGpHost(race: Race, inputs: ReadonlyMap<number, Input>) {
  api?.stepGp(race, inputs)
}

const HELP = 'kart:gpHelp'
let keyHelp = false
try {
  keyHelp = localStorage.getItem(HELP) === '1'
} catch {}

/** Steering help for one driver. The picnic class always has it. */
export function gpSetHelp(race: Race, seat: number, on: boolean) {
  const { gp } = race
  if (!gp) return
  gp.assists ??= [false, false, false, false]
  gp.assists[seat] = on || gp.klass === 'picnic'
}

/** Switches steering help for whoever drives with the keyboard. */
export function gpToggleKeyHelp() {
  keyHelp = !keyHelp
  try {
    localStorage.setItem(HELP, keyHelp ? '1' : '')
  } catch {}
  return keyHelp
}

// Gas held through a takeoff is not a wish to climb. Let go once first.
let gasSinceRoad = true

export function gpKeyboard(
  race: Race,
  seat: number,
  keys: Set<string>,
  use: boolean,
): Input {
  gpSetHelp(race, seat, keyHelp)
  const mode = gpKart(race, seat)?.mode
  const aloft = mode === 'glide' || mode === 'swim'
  const up = keys.has('ArrowUp') || keys.has('KeyW')
  if (!aloft) gasSinceRoad = true
  else if (!up) gasSinceRoad = false
  const climb = keys.has('KeyR') || (aloft && up && !gasSinceRoad)
  const brake = keys.has('ArrowDown') || keys.has('Space')
  return {
    steer:
      Number(keys.has('ArrowRight') || keys.has('KeyD')) -
      Number(keys.has('ArrowLeft') || keys.has('KeyA')),
    brake,
    gas: up,
    climb,
    pitch: climb ? 1 : brake ? -1 : 0,
    use,
    itemHold: keys.has('KeyX'),
  }
}

export function gpPadInput(
  m: {
    steer: number
    brake: boolean
    gas?: boolean
    pitch?: number
    itemHold?: boolean
    climb?: boolean
    tilt?: boolean
  },
  use: boolean,
): Input {
  return {
    steer: m.steer,
    brake: m.brake,
    gas: !!m.gas,
    pitch: m.brake ? -1 : (m.pitch ?? (m.climb ? 1 : 0)),
    itemHold: !!m.itemHold,
    climb: !!m.climb,
    tilt: !!m.tilt,
    use,
  }
}

export function gpNeedsNeutral(m: {
  steer: number
  brake: boolean
  gas?: boolean
}) {
  return !!(m.steer || m.brake || m.gas)
}

export function gpGoLabel(race: Race) {
  const t = race.gp?.countdownTick ?? 0
  if ((race.gp?.flow ?? 'countdown') === 'race' || t >= 180) return 'GO!'
  if (t >= 120) return '1'
  if (t >= 60) return '2'
  return '3'
}

export function gpCountShown(race: Race) {
  const t = race.gp?.countdownTick ?? 0
  if (t >= 180) return 0
  if (t >= 120) return 1
  if (t >= 60) return 2
  return 3
}

const CUE: Record<string, Cue> = {
  hop: 'charge',
  land: 'bump',
  corner: 'corner',
  stunt: 'stunt',
  wide: 'skid',
  ring: 'ring',
  trick: 'boost',
  trickLand: 'boost',
  pad: 'boost',
  rocket: 'boost',
  burnout: 'gravel',
  wall: 'bump',
  scrape: 'scrape',
  bump: 'body',
  coin: 'pickup',
  box: 'pickup',
  rouletteStop: 'pickup',
  explode: 'pop',
  horn: 'honk',
  struck: 'clash',
  starOn: 'boost',
  jay: 'jet',
  rescue: 'gravel',
  lap: 'go',
  finalLap: 'go',
  spin: 'pop',
  squash: 'bump',
  snatch: 'Swap',
  leap: 'splash',
  waterIn: 'splash',
  waterOut: 'splash',
  glideOn: 'boost',
  finish: 'finish',
  crash: 'bump',
}

/** Each item has a voice of its own, in the order of GP_ITEMS. */
const FIRE: (Cue | undefined)[] = [
  'Ribbon',
  'launch',
  'Dash',
  'Shield',
  undefined,
  'launch',
  'Catch-up',
  undefined,
]

export function drainGp(race: Race, play: (name: Cue, seat?: number) => void) {
  const events = race.gp?.events
  if (!events) return
  for (let i = 0; i < events.length; i++) {
    const e = events[i]
    const cue = e.kind === 'itemFire' ? FIRE[e.a] : CUE[e.kind]
    if (cue) play(cue, e.seat)
  }
}

export function gpProgress(race: Race, seat: number) {
  return api?.progress01(race, seat) ?? 0
}

export function gpSpan(race: Race) {
  return api?.raceSpan(race) ?? 3450
}

export function gpViewMsg(race: Race, epoch: number) {
  return api?.buildGpViewMsg(race, epoch) ?? { t: 'view', epoch, race: null }
}

export function fillGpStatus(
  race: Race,
  seat: number,
  rank: number,
): Pick<
  Status,
  'engine' | 'courseKey' | 'gp' | 'driving' | 'party' | 'course'
> {
  const k = race.gp?.karts.find((x) => x.seat === seat)
  return {
    engine: 'gp',
    courseKey: gpKey(),
    course: gpName(),
    party: true,
    gp: {
      lap: Math.max(1, k?.lap || 1),
      laps: race.gp?.laps ?? 3,
      coins: k?.coins ?? 0,
      item: k?.item ?? null,
      roulette: k?.rouletteTicks ?? 0,
      wrongWay: (k?.wrongWayTicks ?? 0) > 40,
      gliding: k?.mode === 'glide',
      swimming: k?.mode === 'swim',
      leaderLap: race.gp?.leaderLap,
    },
    driving: {
      charge: 0,
      burst: k?.boostTicks ?? 0,
      position: rank,
      percent: Math.max(
        0,
        Math.min(100, Math.round(100 * gpProgress(race, seat))),
      ),
      ms: Math.floor(raceMs(race)),
    },
  }
}

/** Changes whenever a phone should hear from the host again. */
export function gpNews(race: Race, seat: number) {
  const k = gpKart(race, seat)
  const kart = race.karts.find((k) => k.seat === seat)
  return (
    k &&
    kart && [
      k.item,
      k.rouletteTicks > 0,
      k.coins,
      k.lap,
      k.mode,
      rank(race, kart),
    ]
  )?.join()
}

export function gpKart(race: Race, seat: number) {
  return race.gp?.karts.find((k) => k.seat === seat)
}

/** Is this driver's kart too fast for the tight bend ahead? */
export function gpMustBrake(race: Race, seat: number) {
  const k = gpKart(race, seat)
  const track = api?.gpTrack()
  if (!api || !track || !k || !race.gp) return false
  return !race.gp.assists?.[seat] && api.mustBrake(track, race.gp, k, 1.05)
}

export function gpSamples() {
  return api?.gpTrack()?.samples ?? []
}
