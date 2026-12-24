import { dice, hzOf, level, RATE, Tape } from './dsp'
import { type Motor, motorLoop } from './motors'
import { patches, takes, type Voice } from './instruments'
import { recipes, type SoundName } from './recipes'
import { clap, type Place } from './spaces'

/** One thing to record: what kind, which one and which take of it. */
export type Id =
  | `sound/${SoundName}/${number}`
  | `note/${Voice}/${number}`
  | `motor/${Motor}/${number}`
  | `clap/${Place}/0`
export type Recording = { channels: Float32Array[]; rate: number }

/** Loudness of an effect with `loud: 0`, and of a note, in LUFS. */
export const EFFECT = -16
export const NOTE = -20

const seed = (id: string) => {
  let h = 7
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return h
}
export const chance = dice

/** Makes one recording. The same name always gives the same sound. */
export function render(id: Id, rate: number): Recording {
  const [kind, name, n] = id.split('/')
  const take = Number(n)
  if (kind === 'clap') return { channels: clap(name as Place, rate), rate }
  if (kind === 'motor') return motorLoop(name as Motor, take)
  if (kind === 'note') {
    const patch = patches[name as Voice]
    const midi = takes(name as Voice)[take]
    const t = new Tape(
      patch.seconds,
      !!patch.stereo,
      patch.rate ?? RATE,
      seed(id),
    )
    patch.play(t, { hz: midi ? hzOf(midi) : 0, len: patch.seconds })
    level(t.channels, t.rate, NOTE + (patch.loud ?? 0))
    return { channels: t.channels, rate: t.rate }
  }
  const recipe = recipes[name as SoundName]
  const t = new Tape(
    recipe.seconds,
    !!recipe.stereo,
    recipe.rate ?? RATE,
    seed(id),
  )
  recipe.make(t, take)
  level(t.channels, t.rate, EFFECT + recipe.loud)
  return { channels: t.channels, rate: t.rate }
}
