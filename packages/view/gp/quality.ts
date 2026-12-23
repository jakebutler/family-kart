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
  /** Texture fetches for each shadow. */
  taps: 9 | 4
  /** Samples for smooth edges. */
  samples: number
  /** How often bloom halves the picture. */
  bloom: number
  /** Tufts of grass in each pane at most. */
  grass: number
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
        taps: 4,
        samples: 2,
        bloom: 3,
        grass: 4000,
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
      near: 1024,
      taps: 9,
      samples: 4,
      bloom: 4,
      grass: 12000,
    },
  }
}
