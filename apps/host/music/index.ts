import { season } from '../../../packages/contracts/holiday'
import { course, HZ, LENGTH, type Race } from '../../../packages/sim'
import { gpApi } from '../gp-host'
import { stageOf } from '../sound/play'
import { Band, type Cues, songIds } from './band'
import type { Song } from './score'
import { scenes, songs } from './songs'

// Which song plays, and what the band hears of the race.

/** Screens with music of their own. */
export type Scene = 'menu' | 'cup' | 'podium'

/** The practice circuits borrow a tune. */
const borrowed = [songs.falls, songs.lindsay, songs.francisco, songs.longbeach]

/** What a battle tells: see packages/battle/types.ts. */
type Battle = {
  arena: keyof typeof songs
  drivers: { seat: number; balloons: number; out: number; gone: boolean }[]
  sudden: number
  cat: { mood: string }
}
const battleOf = (race: Race) => (race as Race & { battle?: Battle }).battle

function songOf(race: Race, scene?: Scene): Song {
  if (scene === 'cup' && season.on) return scenes.deck
  if (scene) return scenes[scene]
  const battle = battleOf(race)
  if (battle) return songs[battle.arena] ?? songs.park
  if (race.arena) return songs.park
  const key = race.gp ? gpApi()?.gpTrack()?.key : undefined
  if (key && key in songs) return songs[key as keyof typeof songs]
  let sum = 0
  for (const c of course?.name ?? '') sum += c.charCodeAt(0)
  return borrowed[sum % borrowed.length]
}

const quiet: Cues = {
  last: false,
  lead: false,
  star: false,
  later: false,
  hot: false,
  noel: false,
  ahead: () => '',
}

/** Follows a race for the band. */
function follow(race: Race, song: Song, ctx: AudioContext): () => Cues {
  const cues: Cues = { ...quiet }
  const human = (seat: number) => !race.cpu?.includes(seat)
  const battle = battleOf(race)
  if (battle)
    return () => {
      const inn = battle.drivers.filter((d) => !d.gone && d.out < 0)
      const left = inn.reduce((n, d) => n + d.balloons, 0)
      const most = Math.max(...inn.map((d) => d.balloons))
      const awake = battle.cat.mood === 'awake'
      cues.noel = season.on
      cues.last = battle.sudden >= 0
      cues.hot = left <= inn.length * 1.5
      cues.lead =
        inn.length > 1 &&
        inn.filter((d) => d.balloons === most).length === 1 &&
        inn.some((d) => d.balloons === most && human(d.seat))
      cues.star = !!race.gp?.karts.some((k) => human(k.seat) && k.starTicks > 0)
      cues.ahead = () => (awake && song.stretches?.[0].play) || ''
      return cues
    }
  if (race.arena)
    return () => {
      const inn = Object.values(race.arena!.drivers).filter(
        (d) => !d.withdrawn && d.balloons,
      )
      const left = inn.reduce((n, d) => n + d.balloons, 0)
      cues.noel = season.on
      cues.hot = left <= inn.length * 1.5
      cues.last = race.tick >= 95 * HZ
      return cues
    }

  const track = race.gp ? gpApi()?.gpTrack() : null
  const sections = (track?.sections ?? []).flatMap((s) => {
    const name = `${s.name} ${s.key}`.toLowerCase()
    const found = song.stretches?.find((x) => x.words.test(name))
    return found ? [{ ...s, play: found.play }] : []
  })
  const lap = track?.lapLength ?? 1
  const known = race.karts.map(() => ({ s: 0, t: 0, v: 0 }))
  return () => {
    const { gp } = race
    const now = ctx.currentTime
    cues.noel = season.on
    let best = -1
    let front = -1
    let star = false
    race.karts.forEach((k, i) => {
      const kart = gp?.karts.find((g) => g.seat === k.seat)
      if (k.retired) return
      if (front < 0 || k.s > race.karts[front].s) front = i
      if (!human(k.seat) || k.finish !== null) return
      if (best < 0 || k.s > race.karts[best].s) best = i
      star ||= !!kart && kart.starTicks > 0
      // Metres along the lap each second, whatever way the road points.
      const was = known[i]
      if (now - was.t > 0.4) {
        was.v = Math.min(60, Math.max(0, (k.s - was.s) / (now - was.t)))
        was.s = k.s
        was.t = now
      }
    })
    cues.star = star
    cues.lead = best >= 0 && best === front && race.karts.length > 1
    if (best < 0) return cues
    const first = race.karts[best]
    if (!gp) {
      cues.last = first.s >= LENGTH * 0.72
      return cues
    }
    const kart = gp.karts.find((g) => g.seat === first.seat)
    cues.later = (kart?.lap ?? 0) > 1
    cues.last = gp.leaderLap >= gp.laps
    cues.place = stageOf(ctx).ears.find((e) => e.seat === first.seat)?.strip
      .place
    cues.ahead = (seconds) => {
      if (!kart) return ''
      const s = (kart.wrapS + known[best].v * seconds + lap) % lap
      const on = sections.find((x) =>
        x.s0 <= x.s1 ? s >= x.s0 && s < x.s1 : s >= x.s0 || s < x.s1,
      )
      return on?.play ?? ''
    }
    return cues
  }
}

let playing: { id: Race | Scene; band: Band; cues: () => Cues } | undefined

export function stopMusic() {
  playing?.band.stop()
  playing = undefined
}

/**
 * Called for every frame, with a scene or in a race. A scene can `wait` some
 * seconds for a fanfare to end.
 */
export function music(
  ctx: AudioContext,
  race: Race,
  enabled: boolean,
  scene?: Scene,
  wait = 0,
) {
  const id = scene ?? race
  if (playing && (playing.id !== id || (race.done && !scene))) {
    playing.band.stop(0.5)
    playing = undefined
  }
  if (!enabled || (race.done && !scene) || ctx.state !== 'running') {
    playing?.band.pause()
    return
  }
  const stage = stageOf(ctx)
  if (!playing) {
    const song = songOf(race, scene)
    playing = {
      id,
      band: new Band(stage, song, wait),
      cues: scene
        ? () => ({ ...quiet, noel: season.on })
        : follow(race, song, ctx),
    }
  }
  // A course loads behind the cup screens, so those play further ahead.
  playing.band.update(playing.cues(), scene ? 1.6 : 0.24)
}

/** What the band needs for a race, so that it can rehearse beforehand. */
export const notesFor = (race: Race) => songIds(songOf(race))
export const notesBetween = () =>
  (['cup', 'podium'] as const).flatMap((s) => songIds(songOf(null!, s)))
