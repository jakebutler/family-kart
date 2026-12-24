import type { GpKart } from '../../packages/gp/types'
import { rank, type Race } from '../../packages/sim'
import { battleApi, gpApi, gpArena, gpKey } from './gp-host'
import type { Phase } from '../../packages/contracts'
import {
  music,
  notesBetween,
  notesFor,
  notesOn,
  notesToOpen,
  type Scene,
  stopMusic,
} from './music'
import { contactNoise } from './sound/contacts'
import { Drive, placeIds, raceIds } from './sound/drive'
import {
  type Cue as Where,
  recordEarly,
  setAudible,
  type SoundName,
  soundIds,
  stageOf,
} from './sound/play'
import type { Id } from './sound/render'
import type { Juice } from './sound/sights'
import { everywhere } from './sound/scenery'

// The door between the game and its sounds. The desk, the recordings and the
// engines are in `sound/`, the band is in `music/`.

export { play, type SoundName } from './sound/play'

/** Names from before the sounds had a list of their own. */
const older = {
  pop: 'balloon',
  pickup: 'box',
  Dash: 'boostBig',
  'Catch-up': 'boostBig',
  Swap: 'snatch',
  Bubble: 'launch',
  Ribbon: 'throw',
  Shield: 'shield',
} satisfies Record<string, SoundName>
export type Cue = SoundName | keyof typeof older

/** Plays one sound. See `play` in sound/play.ts for the ways to place it. */
export function cue(ctx: AudioContext, name: Cue, seat = -1, more?: Where) {
  if (document.hidden) return
  stageOf(ctx).play(
    Object.hasOwn(older, name)
      ? older[name as keyof typeof older]
      : (name as SoundName),
    { seat: seat < 0 ? undefined : seat, ...more },
  )
}

/** What the results begin with: a triumph, or a kind word. */
export function fanfare(race: Race): SoundName {
  const first = (k: Race['karts'][number]) =>
    race.battle ? race.battle.winners.includes(k.seat) : rank(race, k) === 1
  const won = race.karts.some(
    (k) => !k.retired && !race.cpu?.includes(k.seat) && first(k),
  )
  return won ? 'win' : 'bravo'
}

/**
 * Starts to record before anybody has touched the page. Browsers allow no sound
 * until then, but the first touch should be answered at once.
 */
export function openStudio() {
  recordEarly([
    ...soundIds(['hello', ...everywhere.slice(0, 6)]),
    ...notesToOpen(),
    ...soundIds(everywhere.slice(6, 24)),
  ])
}
/** Records what every race needs, once somebody has touched the page. */
export function warmAudio(ctx: AudioContext) {
  const stage = stageOf(ctx)
  stage.bank.want(soundIds(everywhere))
  window.addEventListener('blur', () => hush(ctx))
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush(ctx)
  })
}

/**
 * Called for every frame with what the television shows: the band and the race
 * are heard or not as it says.
 */
export function hear(
  ctx: AudioContext,
  race: Race,
  o: {
    phase: Phase
    /** The screen of a cup, if one is up. */
    view?: string
    music: boolean
    on: boolean
  },
) {
  const { phase, view } = o
  const live = o.on && !document.hidden && ctx.state === 'running'
  const racing = phase === 'race' || phase === 'countdown'
  if (live) {
    if (racing && !view) rehearse(ctx, race)
    else foresee(ctx)
  }
  scene = sceneOf(phase, view, !!race.battle)
  // After a race there is a fanfare already, and before the first song a word
  // of welcome.
  let wait = phase === 'results' && view !== 'podium' ? 3.6 : 0
  if (live && !greeted) {
    greeted = true
    if (!racing && scene && /title|menu|choose/.test(scene)) {
      stageOf(ctx).play('hello')
      wait = 1.1
    }
  }
  // Paper over the screen: something is about to be unwrapped.
  if (live && view === 'wrap') stageOf(ctx).mixer.duck(0.4, 0.2)
  music(
    ctx,
    race,
    live && o.music && (phase === 'race' || !!scene),
    scene,
    wait,
  )
  engineSound(ctx, race, live && racing && !view)
}

let greeted = false
let scene: Scene | undefined
/** The song of each screen that the show can put up. */
const screens: Record<string, Scene> = {
  title: 'title',
  lobby: 'menu',
  choose: 'choose',
  intro: 'intro',
  table: 'cup',
  next: 'cup',
  podium: 'podium',
  ceremony: 'podium',
}
function sceneOf(phase: Phase, view = '', battle = false) {
  if (view) return screens[view] ?? scene
  if (phase === 'results') return battle ? 'podium' : 'cup'
  return phase === 'lobby' ? 'menu' : undefined
}

let rehearsed: Race | undefined
let foreseen = ''
/** Records what this race needs, and forgets what the last one did. */
function rehearse(ctx: AudioContext, race: Race) {
  if (rehearsed === race) return
  rehearsed = race
  const notes = notesFor(race)
  const track = race.battle ? null : gpApi()?.gpTrack()
  const sounds = raceIds(race, track)
  foreseen = gpKey()
  // The opening of the song first, then what can happen in the first seconds.
  prepare(ctx, notes.slice(0, 30), [
    ...sounds.slice(0, 40),
    ...notes,
    ...sounds,
  ])
}

/** While the drivers choose their karts, records what the course will need. */
function foresee(ctx: AudioContext) {
  const key = gpKey()
  // What is asked for already goes first.
  if (!key || foreseen === key || stageOf(ctx).bank.wanted.length) return
  foreseen = key
  const track = gpArena() ? null : gpApi()?.gpTrack()
  prepare(ctx, [], [...notesOn(key), ...placeIds(key, track)])
}

function prepare(ctx: AudioContext, first: Id[], rest: Id[]) {
  const { bank } = stageOf(ctx)
  const always = [
    ...soundIds(everywhere),
    ...notesBetween(),
    'clap/concert/0' as const,
  ]
  const all = new Set<Id>([...first, ...rest, ...always])
  bank.keep((id) => all.has(id))
  bank.want(first, true)
  bank.want([...rest, ...always])
}

let drive: Drive | undefined
let contacts: ReturnType<typeof contactNoise> | undefined

/** Called for every frame: the engines, the road and the air of the race. */
export function engineSound(ctx: AudioContext, race: Race, enabled: boolean) {
  if (!enabled || race.done || ctx.state !== 'running' || document.hidden) {
    if (drive) {
      drive.stop()
      drive = undefined
    }
    return
  }
  const stage = stageOf(ctx)
  if (drive?.race !== race) {
    drive?.stop()
    contacts = race.gp ? undefined : contactNoise(race)
    drive = new Drive(stage, race, sources(race))
  }
  drive.update()
  contacts?.((name, o) => stage.play(name, o))
}

let juices: readonly Juice[] | undefined
/** Only the pictures of El Segundo know where the juice is. */
function pour(key?: string) {
  if (key !== 'segundo' || juices) return
  juices = []
  void import('../../packages/view/gp/themes/segundo/larder').then(
    (larder) => (juices = larder.juices),
    () => {},
  )
}

const sources = (race: Race) => {
  const course = () => (race.battle ? null : gpApi()?.gpTrack())
  pour(course()?.key)
  return {
    track: course,
    juices: () => juices,
    ground: () => (race.battle ? gpArena() : null),
    floats: (room: number) => !!battleApi()?.floating(race.battle!, room),
    // Up a loop a kart hardly moves over the map, but its wheels do turn.
    pace: (k: GpKart) => gpApi()!.paceOf(k),
    poses() {
      const track = course()
      const { gp } = race
      return track && gp
        ? gpApi()!.hazardPoseLap(
            track,
            race.tick,
            gp.hazards !== false,
            gp.leaderLap,
            gp.klass,
          )
        : []
    },
  }
}

function hush(ctx: AudioContext) {
  drive?.stop()
  drive = undefined
  stageOf(ctx).stop()
  stopMusic()
}

/** The switch for all sound went off. */
export function silence(ctx: AudioContext) {
  hush(ctx)
}
export { setAudible, type Where }
