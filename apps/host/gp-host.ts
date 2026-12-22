import type { Input, Status } from '../../packages/contracts'
import type { Race } from '../../packages/sim'
import type { Cue } from './effects'
import { gpAllowed } from './gp-flag'

type GpApi = typeof import('../../packages/gp')
type GpTune = import('../../packages/gp/types').GpTune
type GpClass = import('../../packages/gp/types').GpClass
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

export async function enterGp() {
  if (!gpAllowed()) return false
  const gp = await loadGp()
  gp.setGpTrack(gp.compileTrack(gp.fallsCourse))
  session = true
  return true
}

export function leaveGp() {
  session = false
  api?.setGpTrack(null)
}

export function gpName() {
  return api?.gpTrack()?.name ?? 'Snoqualmie Falls GP'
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
  const brake = keys.has('ArrowDown')
  return {
    steer:
      Number(keys.has('ArrowRight') || keys.has('KeyD')) -
      Number(keys.has('ArrowLeft') || keys.has('KeyA')),
    brake,
    gas: up,
    drift: keys.has('Space') || keys.has('ShiftLeft') || keys.has('ShiftRight'),
    look: keys.has('KeyC'),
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
    drift?: boolean
    look?: boolean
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
    drift: !!m.drift,
    look: !!m.look,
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
  drift?: boolean
  look?: boolean
}) {
  return !!(m.steer || m.brake || m.gas || m.drift || m.look)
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
  snap: 'charge',
  spark: 'charge',
  tier: 'boost',
  mt: 'boost',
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
  itemFire: 'Dash',
  bounce: 'bump',
  explode: 'pop',
  horn: 'pop',
  bolt: 'Catch-up',
  starOn: 'boost',
  jay: 'jet',
  rescue: 'gravel',
  lap: 'go',
  finalLap: 'go',
  spin: 'pop',
  squash: 'bump',
  waterIn: 'splash',
  waterOut: 'splash',
  glideOn: 'boost',
  finish: 'finish',
  pie: 'pop',
  crash: 'bump',
}

export function drainGp(race: Race, play: (name: Cue, seat?: number) => void) {
  const events = race.gp?.events
  if (!events) return
  for (let i = 0; i < events.length; i++) {
    const e = events[i]
    const cue = CUE[e.kind]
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
  const spark = (k?.driftTier ?? 0) as 0 | 1 | 2 | 3
  return {
    engine: 'gp',
    courseKey: 'falls',
    course: gpName(),
    party: true,
    gp: {
      lap: Math.max(1, k?.lap || 1),
      laps: race.gp?.laps ?? 3,
      coins: k?.coins ?? 0,
      item: k?.item ?? null,
      itemCount: k?.itemCount ?? 0,
      roulette: k?.rouletteTicks ?? 0,
      spark: spark > 3 ? 3 : spark,
      wrongWay: (k?.wrongWayTicks ?? 0) > 40,
      gliding: k?.mode === 'glide',
      swimming: k?.mode === 'swim',
      leaderLap: race.gp?.leaderLap,
    },
    driving: {
      charge: k?.driftCharge ?? 0,
      burst: k?.boostTicks ?? 0,
      position: rank,
      percent: Math.max(
        0,
        Math.min(100, Math.round(100 * gpProgress(race, seat))),
      ),
      ms: Math.floor((race.tick * 1000) / 60),
    },
  }
}

export function gpKart(race: Race, seat: number) {
  return race.gp?.karts.find((k) => k.seat === seat)
}

export function gpSamples() {
  return api?.gpTrack()?.samples ?? []
}
