import type { GpKart } from '../../packages/gp/types'
import type { Race } from '../../packages/sim'
import { gpApi } from './gp-host'
import { music, stopMusic } from './music'
import { contactNoise } from './sound/contacts'
import { Drive } from './sound/drive'
import {
  type Cue as Where,
  setAudible,
  type SoundName,
  soundIds,
  stageOf,
} from './sound/play'
import { everywhere } from './sound/scenery'

// The door between the game and its sounds. The desk, the recordings and the
// engines are in `sound/`, the band is in `music.ts`.

export { music }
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
  const course = () => gpApi()?.gpTrack()
  return {
    track: course,
    // Up a loop a kart hardly moves over the map, but its wheels do turn.
    pace: (k: GpKart) => gpApi()?.paceOf(k) ?? Math.hypot(k.vx, k.vz),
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
  stopMusic(ctx)
}

/** The switch for all sound went off. */
export function silence(ctx: AudioContext) {
  hush(ctx)
}
export { setAudible, type Where }
