import type { GpTrack } from '../../gp/types'
import { buildCourse } from './course'
import { Land } from './land'
import type { GpCaps } from './quality'
import type { Signs } from './signs'
import { Stage } from './stage'
import type { Theme } from './theme'
import { themeOf } from './themes'
import { Plot } from './world'

/** Builds the shapes of everything that stands still. */
export function plotCourse(
  track: GpTrack,
  caps: GpCaps,
  signs: Signs,
  theme: Theme = themeOf(track.key),
) {
  const land = new Land(track, theme)
  const plot = new Plot(track)
  const stage = new Stage(track, land, plot, signs, caps)
  // Trees and buildings first: their shadows are painted on the ground.
  theme.plant(stage)
  theme.build(stage)
  theme.fixtures?.(stage)
  return { land, plot, stage, theme, surface: buildCourse(stage, theme) }
}
