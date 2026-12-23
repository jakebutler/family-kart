import type { Stage } from '../../stage'
import type { Clearing } from '../../theme'
import { bridge, fogBanks } from './bridge'
import { garden, plantGarden, sea } from './garden'
import { hills, plantHills } from './hills'
import { mall } from './mall'
import { market, plantMarket } from './market'
import { pagoda } from './pagoda'
import { plantPlaza, plaza } from './plaza'

export const CLEARINGS: Clearing[] = []

export function plant(stage: Stage) {
  plantPlaza(stage)
  plantHills(stage)
  plantGarden(stage)
  plantMarket(stage)
}

export function build(stage: Stage) {
  plaza(stage)
  mall(stage)
  hills(stage)
  pagoda(stage)
  bridge(stage)
  fogBanks(stage)
  sea(stage)
  garden(stage)
  market(stage)
}
