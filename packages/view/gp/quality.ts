export type GpQuality = 'high' | 'medium' | 'low'

export type GpCaps = {
  quality: GpQuality
  phone: boolean
  /** How many trees to plant, against the full count. */
  trees: number
  /** Trees beyond the roadside. */
  woods: number
  plants: number
  /** Metres within which scenery is drawn in full, alone and in split screen. */
  detail: [solo: number, split: number]
  particles: number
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
      detail: [0, 0],
      particles: 180,
    }
  if (q === 'medium')
    return {
      quality: 'medium',
      phone: false,
      trees: 0.85,
      woods: 240,
      plants: 0.7,
      detail: [46, 18],
      particles: 320,
    }
  return {
    quality: 'high',
    phone: false,
    trees: 1,
    woods: 330,
    plants: 1,
    detail: [70, 26],
    particles: 460,
  }
}
