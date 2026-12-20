export type GpQuality = 'high' | 'medium' | 'low'

export type GpCaps = {
  quality: GpQuality
  phone: boolean
  mist: number
  rain: number
  bubbles: number
  foam: boolean
  caustics: boolean
  firs: number
  maples: number
  ferns: number
  rocks: number
  impostor: number
  treeLine: number
  hillside: number
  skids: number
  sparks: number
  shafts: number
}

export function capsOf(phone: boolean, quality?: GpQuality): GpCaps {
  const q: GpQuality = quality ?? (phone ? 'low' : 'high')
  if (q === 'low' || phone)
    return {
      quality: 'low',
      phone: true,
      mist: 32,
      rain: 12,
      bubbles: 24,
      foam: false,
      caustics: false,
      firs: 110,
      maples: 32,
      ferns: 48,
      rocks: 28,
      impostor: 90,
      treeLine: 80,
      hillside: 70,
      skids: 48,
      sparks: 40,
      shafts: 0,
    }
  if (q === 'medium')
    return {
      quality: 'medium',
      phone: false,
      mist: 56,
      rain: 28,
      bubbles: 40,
      foam: true,
      caustics: true,
      firs: 140,
      maples: 40,
      ferns: 64,
      rocks: 32,
      impostor: 110,
      treeLine: 100,
      hillside: 80,
      skids: 72,
      sparks: 64,
      shafts: 2,
    }
  return {
    quality: 'high',
    phone: false,
    mist: 80,
    rain: 48,
    bubbles: 64,
    foam: true,
    caustics: true,
    firs: 170,
    maples: 48,
    ferns: 80,
    rocks: 36,
    impostor: 140,
    treeLine: 130,
    hillside: 110,
    skids: 96,
    sparks: 80,
    shafts: 4,
  }
}
