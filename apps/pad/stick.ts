import { wheelPosition } from './steering'

// The controller is rotated clockwise by CSS on portrait-locked phones.
// Measure the ring once per press. The moving cap is never the hit target.
export function mountStick(
  ring: HTMLElement,
  /** Presses beside the ring steer too, so a drifting thumb never goes dead. */
  zone: HTMLElement,
  enabled: () => boolean,
  changed: () => void,
  /** In the air or under water, where up and down matter as much as turning. */
  aloft: () => boolean = () => false,
) {
  let owner: number | undefined
  let cx = 0,
    cy = 0,
    travel = 1
  let rotated = false
  let steer = 0,
    pitch = 0
  const clear = () => {
    owner = undefined
    steer = pitch = 0
    ring.classList.remove('active')
    ring.style.removeProperty('--sx')
    ring.style.removeProperty('--sy')
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== owner || !enabled()) return
    const dx = e.clientX - cx
    const dy = e.clientY - cy
    const divisor = Math.max(travel, Math.hypot(dx, dy))
    const x = (rotated ? dy : dx) / divisor
    const y = (rotated ? -dx : dy) / divisor
    ring.style.setProperty('--sx', x * travel + 'px')
    ring.style.setProperty('--sy', y * travel + 'px')
    // Clamp the cap to the ring, but allow full steering during a climb.
    // An almost horizontal swipe should not inadvertently dive.
    const turn = wheelPosition((rotated ? dy : dx) / travel)
    const level = aloft() ? Math.max(0.24, Math.abs(x) * 0.55) : 0.56
    const lift = Math.abs(y) >= level ? wheelPosition(-y) : 0
    if (turn === steer && pitch === lift) return
    steer = turn
    pitch = lift
    changed()
  }
  zone.addEventListener('pointerdown', (e) => {
    if (!enabled() || owner !== undefined || e.button !== 0) return
    const target = e.target as Element
    if (target.closest('button, header, #settingsPanel, #exitPrompt')) return
    const bounds = ring.getBoundingClientRect()
    const x = bounds.x + bounds.width / 2
    const y = bounds.y + bounds.height / 2
    rotated = matchMedia('(orientation: portrait)').matches
    const aside = Math.abs(rotated ? e.clientY - y : e.clientX - x)
    if (!ring.contains(target) && aside > bounds.width * 0.85) return
    e.preventDefault()
    cx = x
    cy = y
    travel = Math.max(1, bounds.width * 0.31)
    owner = e.pointerId
    if (e.isTrusted) ring.setPointerCapture(owner)
    ring.classList.add('active')
    move(e)
  })
  function release(e: PointerEvent) {
    if (owner !== e.pointerId) return
    clear()
    changed()
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  ring.addEventListener('lostpointercapture', release)
  return { clear, input: () => ({ active: owner !== undefined, steer, pitch }) }
}
