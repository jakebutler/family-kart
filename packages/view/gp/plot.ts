import type { GpTrack } from '../../gp/types'
import { buildCourse } from './course'
import { Land } from './land'
import type { GpCaps } from './quality'
import type { Signs } from './signs'
import { Stage } from './stage'
import { rush, type Steps } from './steps'
import type { Act, Theme } from './theme'
import { themeOf } from './themes'
import { fineOf, Plot } from './scenery'

/** Phones draw simple shapes only, so the others need not pile up. */
const thin = ({ caps, plot }: Stage) => caps.phone && plot.empty(false)

function* act(name: string, part: Act, stage: Stage): Steps<void> {
  if (typeof part !== 'function') {
    for (const [i, one] of part.entries())
      yield* act(`${name} ${i}`, one, stage)
    return
  }
  for (const step of part(stage) ?? []) {
    thin(stage)
    yield step
  }
  thin(stage)
  yield name
}

/** Builds the shapes of everything that stands still. */
export function* plotSteps(
  track: GpTrack,
  caps: GpCaps,
  signs: Signs,
  theme: Theme = themeOf(track.key),
) {
  const land = new Land(track, theme)
  const plot = new Plot(track, undefined, fineOf(caps), caps.phone)
  const stage = new Stage(track, land, plot, signs, caps)
  // Trees and buildings first: their shadows are painted on the ground.
  yield 'land'
  yield* act('plants', theme.plant, stage)
  yield* act('buildings', theme.build, stage)
  if (theme.fixtures) yield* act('fixtures', theme.fixtures, stage)
  const surface = yield* buildCourse(stage, theme)
  return { land, plot, stage, theme, surface }
}

/** The same, all at once. */
export function plotCourse(...args: Parameters<typeof plotSteps>) {
  return rush(plotSteps(...args))
}

/** Christmas decorations, in a mesh of their own. */
export function* plotFestive(
  { track, land, lamps, signs, caps }: Stage,
  theme: Theme,
): Steps<Plot | null> {
  if (!theme.festive) return null
  const plot = new Plot(track, lamps, fineOf(caps), caps.phone)
  yield* act(
    'Christmas',
    theme.festive,
    new Stage(track, land, plot, signs, caps),
  )
  return plot
}
