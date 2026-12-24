import type { Trim } from './governor'

export type GpQuality = 'high' | 'medium' | 'low'

export type GpCaps = {
  quality: GpQuality
  phone: boolean
  /** How many trees to plant, against the full count. */
  trees: number
  /** Trees beyond the roadside. */
  woods: number
  plants: number
  /** Metres within which hazards, and scenery without `sights`, are full. */
  detail: number
  particles: number
  /** Shadows, rich surfaces and the film finish. Absent on phones. */
  film: Film | null
}

export type Film = {
  /** Texels along the map of all static shadows, and of each pane's own. */
  sun: number
  near: number
  /** The same for each pane's fine map of what stands still. */
  mid: number
  /** Texture fetches for each shadow. */
  taps: 9 | 4
  /** Samples for smooth edges. */
  samples: number
  /** How often bloom halves the picture. */
  bloom: number
  /** Tufts of grass in each pane at most. */
  grass: number
  /** Texels along the edge of each surface, and of what shiny things mirror. */
  skin: number
  env: number
}

/** What one pane gets of the film, which can change from frame to frame. */
export type PaneFilm = {
  /** Nine fetches for the shadows of the scenery, or four. */
  soft: boolean
  /** Do karts and hazards cast shadows that move? */
  moving: boolean
  bloom: number
  /** Share of the grass that grows here. */
  grass: number
}

/**
 * A pane that is one of three or four shows less detail, and one step less of
 * bloom reaches just as far across it. `trim` is how much more must go to keep
 * the game smooth. None of it needs a new shader or a new target.
 */
export function paneFilm(film: Film, split: boolean, trim: Trim): PaneFilm {
  const small = split ? 1 : 0
  return {
    soft: film.taps === 9 && !split && !trim,
    moving: trim < 2,
    bloom: Math.max(2, film.bloom - small - trim),
    grass: [1, 0.55, 0.3][trim] * (split ? 0.5 : 1),
  }
}

export function capsOf(phone: boolean, quality?: GpQuality): GpCaps {
  const q: GpQuality = quality ?? (phone ? 'low' : 'high')
  if (q === 'low' || phone)
    return {
      quality: 'low',
      phone: true,
      trees: 0.7,
      woods: 170,
      plants: 0,
      detail: 0,
      particles: 180,
      film: null,
    }
  if (q === 'medium')
    return {
      quality: 'medium',
      phone: false,
      trees: 0.85,
      woods: 240,
      plants: 0.7,
      detail: 46,
      particles: 320,
      film: {
        sun: 2048,
        near: 512,
        mid: 1024,
        taps: 4,
        samples: 2,
        bloom: 3,
        grass: 4000,
        skin: 512,
        env: 64,
      },
    }
  return {
    quality: 'high',
    phone: false,
    trees: 1,
    woods: 330,
    plants: 1,
    detail: 70,
    particles: 460,
    film: {
      sun: 4096,
      near: 1536,
      mid: 2048,
      taps: 9,
      samples: 4,
      bloom: 4,
      grass: 9000,
      skin: 1024,
      env: 128,
    },
  }
}
