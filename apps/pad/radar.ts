import { el, type Status } from '../../packages/contracts'
import { crew } from '../../packages/contracts/crew'
import type { Radar, RadarView } from '../../packages/battle/radar'
import { colorOf } from '../../packages/view/battle/colors'

const canvas = el<HTMLCanvasElement>('radar')
let radar: Radar | undefined
let opening = false
let wanted = false

/** The radar stands between the stick and the buttons while one drives. */
export function showRadar(state: Status | undefined, on: boolean) {
  wanted = on && state?.mode === 'battle'
  if (!wanted) canvas.hidden = true
}

/** The host sends this eight times a second while the TV has all the views. */
export function radarMessage(data: object, state: Status | undefined) {
  const { v, epoch } = data as { v?: RadarView; epoch?: number }
  if (!v || !state || !wanted || epoch !== state.epoch) return
  if (!radar) {
    if (opening) return
    opening = true
    // Only those who play a battle need to load its maps.
    import('../../packages/battle/radar').then(
      (m) => (radar = new m.Radar(canvas)),
      () => (opening = false),
    )
    return
  }
  canvas.hidden = false
  const looks = state.looks ?? crew
  radar.draw(
    v,
    state.seat,
    looks.map((look) => colorOf(look)),
  )
}
