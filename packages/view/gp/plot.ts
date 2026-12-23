import type { GpTrack } from '../../gp/types'
import { buildCourse } from './course'
import { buildFlora } from './flora'
import { buildHazardGround } from './hazards'
import { Land } from './land'
import { buildProps, CLEARINGS } from './props'
import type { GpCaps } from './quality'
import type { Signs } from './signs'
import { Plot } from './world'

/** Builds the shapes of everything that stands still. */
export function plotCourse(track: GpTrack, caps: GpCaps, signs: Signs) {
  const land = new Land(track)
  const plot = new Plot(track)
  // Trees and buildings first: their shadows are painted on the ground.
  buildFlora(track, land, plot, caps, CLEARINGS)
  buildProps(track, land, plot, signs)
  buildHazardGround(track, land, plot)
  return { land, plot, surface: buildCourse(track, land, plot) }
}
