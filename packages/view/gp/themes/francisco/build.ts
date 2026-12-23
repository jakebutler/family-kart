import type { Stage } from '../../stage'
import type { Clearing } from '../../theme'
import { bridge, fogBanks } from './bridge'
import { pagoda } from './pagoda'

export const CLEARINGS: Clearing[] = []

export function build(stage: Stage) {
  pagoda(stage)
  bridge(stage)
  fogBanks(stage)
}
