import type { Act, Clearing } from '../../theme'
import { bridge } from './bridge'
import { garden, plantGarden, sea } from './garden'
import { hills, plantHills } from './hills'
import { inlays } from './inlay'
import { mall } from './mall'
import { market, plantMarket } from './market'
import { neons } from './neon'
import { pagoda } from './pagoda'
import { plantPlaza, plaza } from './plaza'

export const CLEARINGS: Clearing[] = []

// One act for each part of town, so that phones are answered in between.
export const plant: Act = [plantPlaza, plantHills, plantGarden, plantMarket]

export const build: Act = [
  plaza,
  mall,
  inlays,
  hills,
  pagoda,
  bridge,
  sea,
  garden,
  market,
  neons,
]
