export type Key = 'left' | 'right' | 'brake'
type Press = {
  axis: 'clientX' | 'clientY'
  zero: number
  radius: number
  down: number
  gliding: boolean
  amount: number
}

export function wheelPosition(x: number) {
  // Keep a neutral notch wide enough to find by feel. Exact zero also lets
  // centering the thumb cash in a charged turn, just like lifting it.
  if (Math.abs(x) < 0.14) return 0
  const turn = Math.min(1, (Math.abs(x) - 0.14) / 0.86)
  return (Math.sign(x) * Math.round(turn * 24)) / 24
}

export function mountControls(
  keys: Record<Key, HTMLButtonElement>,
  enabled: () => boolean,
  changed: () => void,
) {
  const touches = new Map<number, Press | 'brake'>()
  const typing = new Set<Key>()
  let steer = 0
  let brake = false
  const input = () => ({ steer, brake })
  const refresh = () => {
    let left = typing.has('left') ? -1 : 0,
      right = typing.has('right') ? 1 : 0,
      stopping = typing.has('brake')
    for (const t of touches.values()) {
      if (t === 'brake') stopping = true
      else {
        left = Math.min(left, t.amount)
        right = Math.max(right, t.amount)
      }
    }
    // Two thumbs on opposite arrows always cancel each other.
    const turn = left && right ? 0 : left + right
    if (turn === steer && stopping === brake) return
    steer = turn
    brake = stopping
    for (const name of ['left', 'right', 'brake'] as const) {
      const held =
        name === 'brake' ? brake : name === 'left' ? steer < 0 : steer > 0
      keys[name].classList.toggle('held', held)
      keys[name].setAttribute('aria-pressed', String(held))
    }
    changed()
  }
  function clear() {
    touches.clear()
    typing.clear()
    refresh()
  }
  function release(event: PointerEvent) {
    if (touches.delete(event.pointerId)) refresh()
  }
  function press(event: PointerEvent, source?: Key) {
    if (event.button !== 0 || !enabled()) return
    event.preventDefault()
    try {
      ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    } catch {
      // Window listeners also handle mouse and pointer capture failure.
    }
    if (source === 'brake') touches.set(event.pointerId, 'brake')
    else {
      // The controller is rotated by CSS on portrait-locked phones. Measure
      // the actual centers once, before key motion, in viewport coordinates.
      const a = keys.left.getBoundingClientRect(),
        b = keys.right.getBoundingClientRect()
      const vertical = Math.abs(b.y - a.y) > Math.abs(b.x - a.x)
      const axis = vertical ? 'clientY' : 'clientX'
      const start = vertical ? a.y + a.height / 2 : a.x + a.width / 2
      const end = vertical ? b.y + b.height / 2 : b.x + b.width / 2
      const zero = (start + end) / 2,
        radius = (end - start) / 2 || 1,
        down = event[axis]
      touches.set(event.pointerId, {
        axis,
        zero,
        radius,
        down,
        gliding: !source,
        amount:
          source === 'left'
            ? -1
            : source === 'right'
              ? 1
              : wheelPosition((down - zero) / radius),
      })
    }
    refresh()
  }
  // A tap anywhere on a key gives an immediate full turn. Sliding across
  // either key or the steering rail gives fine control without a mode menu.
  window.addEventListener('pointermove', (event) => {
    const t = touches.get(event.pointerId)
    if (!t || t === 'brake') return
    const x = event[t.axis]
    if (!t.gliding && Math.abs(x - t.down) < 8) return
    t.gliding = true
    t.amount = wheelPosition((x - t.zero) / t.radius)
    refresh()
  })
  const steering = keys.left.parentElement!
  steering.addEventListener('pointerdown', (event) => {
    if (steering.closest('.gp')) return
    if (event.target === steering || (event.target as Element).closest('#rail'))
      press(event)
  })
  for (const name of ['left', 'right', 'brake'] as const) {
    keys[name].addEventListener('pointerdown', (event) => press(event, name))
  }
  window.addEventListener('lostpointercapture', release)
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  const keyFor = (event: KeyboardEvent): Key | undefined => {
    if (event.key === 'ArrowLeft') return 'left'
    if (event.key === 'ArrowRight') return 'right'
    if (event.key === ' ' || event.key === 'Enter') {
      for (const name of ['left', 'right', 'brake'] as const) {
        if (event.target === keys[name]) return name
      }
      if (event.key === ' ' && event.target === document.body) return 'brake'
    }
  }
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const name = keyFor(event)
    if (!name || !enabled()) return
    event.preventDefault()
    if (!event.repeat) {
      typing.add(name)
      refresh()
    }
  })
  window.addEventListener('keyup', (event) => {
    const name = keyFor(event)
    if (name && typing.delete(name)) refresh()
  })
  // Moving focus away from a key during a press mustn't leave a stuck turn.
  window.addEventListener('focusout', () => {
    typing.clear()
    refresh()
  })
  return { input, clear }
}
