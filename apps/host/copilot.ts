import { LENGTH, pose, active, type Kart } from '../../packages/sim'
import { CHARGE_READY, CHARGE_FULL } from '../../packages/sim/skill'

// Sample once per course. Ignore wiggles too short to bank even the first boost.
type Turn = { from: number; to: number; way: 'left' | 'right' }
export function bends(length: number, curvature: (s: number) => number) {
  const turns: Turn[] = []
  for (let s = 0; s < length; s++) {
    const angle = curvature(s)
    if (Math.abs(angle) <= 0.008) continue
    const way = angle < 0 ? 'left' : 'right'
    const last = turns.at(-1)
    if (last?.way === way && s - last.to < 1.5) last.to = s + 1
    else turns.push({ from: s, to: s + 1, way })
  }
  return turns.filter((t) => t.to - t.from >= 6)
}
let upcoming: Turn[] = []
export function readCourse() {
  upcoming = bends(LENGTH, (s) => pose(s).curvature)
}
export function guide(k: Kart, pane: HTMLElement, assisted: boolean) {
  const node = pane.querySelector<HTMLElement>('.turnhint')!
  const d = k.drift
  const turn =
    active(k) && assisted && !d?.cooldown && !d?.burst && k.v >= 5
      ? upcoming.find(
          (t) => t.to > k.s + 1 && t.from - k.s < Math.max(12, k.v * 1.45),
        )
      : undefined
  const distance = turn ? turn.from - k.s : Infinity
  const isBend = distance <= 0
  const charged = (d?.charge ?? 0) >= CHARGE_READY
  const state = turn ? (charged ? 'release' : isBend ? 'turn' : 'soon') : ''
  if (node.dataset.state !== state) node.dataset.state = state
  const way = turn?.way ?? ''
  if (node.dataset.way !== way) node.dataset.way = way
  if (turn) {
    const cue = charged
      ? 'Let go!'
      : isBend
        ? way === 'left'
          ? 'Left'
          : 'Right'
        : Math.max(1, Math.ceil(distance)) + ' m'
    const label = node.lastElementChild!
    if (label.textContent !== cue) label.textContent = cue
  }
  const full = (d?.charge ?? 0) >= CHARGE_FULL
  pane.classList.toggle('bursting', active(k) && !!(d?.burst || k.gift.ticks))
  pane.classList.toggle('charged', full)
}
