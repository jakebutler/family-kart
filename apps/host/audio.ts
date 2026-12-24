import type { GpKart } from '../../packages/gp/types'
import type { Race } from '../../packages/sim'
import { gpApi } from './gp-host'
import type { Phase } from '../../packages/contracts'
import { music, notesBetween, notesFor, stopMusic } from './music'
import { contactNoise } from './sound/contacts'
import { Drive, raceIds } from './sound/drive'
import { groundOf } from './sound/ground'
import {
  type Cue as Where,
  setAudible,
  type SoundName,
  soundIds,
  stageOf,
} from './sound/play'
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

/** Starts to record as soon as somebody has touched the page. */
export function warmAudio(ctx: AudioContext) {
  const stage = stageOf(ctx)
  stage.bank.want(soundIds(everywhere.slice(0, 12)))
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
  if (racing && !view && live) rehearse(ctx, race)
  const won = race.arena || race.battle
  const scene =
    view === 'podium' || (phase === 'results' && won)
      ? 'podium'
      : view || phase === 'results'
        ? 'cup'
        : phase === 'lobby'
          ? 'menu'
          : undefined
  // After a race there is a fanfare already.
  const wait = phase === 'results' && view !== 'podium' ? 3.6 : 0
  music(
    ctx,
    race,
    live && o.music && (phase === 'race' || !!scene),
    scene,
    wait,
  )
  engineSound(ctx, race, live && racing && !view)
}

let rehearsed: Race | undefined
/** Records what this race needs, and forgets what the last one did. */
function rehearse(ctx: AudioContext, race: Race) {
  if (rehearsed === race) return
  rehearsed = race
  const { bank } = stageOf(ctx)
  const notes = notesFor(race)
  const sounds = raceIds(race, race.battle ? null : gpApi()?.gpTrack())
  const later = notesBetween()
  const all = new Set([...notes, ...sounds, ...later, 'clap/concert/0'])
  bank.keep((id) => all.has(id))
  // The opening of the song first, then what can happen in the first seconds.
  bank.want(notes.slice(0, 30), true)
  bank.want([...sounds.slice(0, 40), ...notes, ...sounds, ...later])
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

const sources = (race: Race) => {
  const course = () => (race.battle ? null : gpApi()?.gpTrack())
  return {
    track: course,
    ground: () => groundOf(race),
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
