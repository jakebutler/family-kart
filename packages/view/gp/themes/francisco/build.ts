import type { Stage } from '../../stage'
import type { Clearing } from '../../theme'
import { bridge, fogBanks } from './bridge'
import { mall } from './mall'
import { pagoda } from './pagoda'
import { plantPlaza, plaza } from './plaza'

export const CLEARINGS: Clearing[] = []

export function plant(stage: Stage) {
  plantPlaza(stage)
}

export function build(stage: Stage) {
  plaza(stage)
  mall(stage)
  pagoda(stage)
  bridge(stage)
  fogBanks(stage)
}
