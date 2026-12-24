import type { Act, Clearing } from '../../theme'
import { bay } from './bay'
import { bridge } from './bridge'
import { hills, plantHills } from './hills'
import { inlays } from './inlay'
import { looming } from './karl'
import { mall } from './mall'
import { market, plantMarket } from './market'
import { neons } from './neon'
import { pagoda } from './pagoda'
import { plantPlaza, plaza } from './plaza'
import { sights } from './sights'
import { tramway } from './tramway'

export const CLEARINGS: Clearing[] = []

// One act for each part of town, so that phones are answered in between.
export const plant: Act = [plantPlaza, plantHills, plantMarket]

export const build: Act = [
  plaza,
  mall,
  inlays,
  hills,
  pagoda,
  bridge,
  bay,
  sights,
  looming,
  tramway,
  market,
  neons,
]
