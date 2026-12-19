import { el } from '../../packages/contracts'

export type GpPadInput = {
  gas: boolean
  drift: boolean
  itemHold: boolean
  look: boolean
  climb: boolean
  tilt: boolean
  pitch: number
}

const held = {
  gas: false,
  drift: false,
  item: false,
  look: false,
  climb: false,
}
let autoGas = false
let tiltOn = false
let tiltSteer = 0
let tiltReady = false
let itemEdge = 0
let note = ''

function remember(key: string, value?: string) {
  try {
    if (value === undefined) return localStorage.getItem(key) ?? ''
    if (value === '') localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {}
  return ''
}

export function gpAutoGas() {
  return autoGas
}

export function gpTiltOn() {
  return tiltOn
}

export function gpTiltSteer() {
  return tiltOn && tiltReady ? tiltSteer : 0
}

export function gpItemUse() {
  return itemEdge
}

export function gpNote() {
  return note
}

function bindHold(id: string, key: keyof typeof held, onEdge?: () => void) {
  const node = el<HTMLButtonElement>(id)
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return
    e.preventDefault()
    held[key] = true
    node.classList.add('held')
    node.setAttribute('aria-pressed', 'true')
    onEdge?.()
  }
  const up = () => {
    held[key] = false
    node.classList.remove('held')
    node.setAttribute('aria-pressed', 'false')
  }
  node.addEventListener('pointerdown', down)
  node.addEventListener('pointerup', up)
  node.addEventListener('pointercancel', up)
  node.addEventListener('lostpointercapture', up)
}

export function mountGpPad(changed: () => void) {
  autoGas = remember('kart:gpAutoGas') === '1'
  const box = el<HTMLInputElement>('autoGasOn')
  box.checked = autoGas
  box.onchange = () => {
    autoGas = box.checked
    remember('kart:gpAutoGas', autoGas ? '1' : '')
    changed()
  }
  bindHold('gas', 'gas', changed)
  bindHold('gpDrift', 'drift', changed)
  bindHold('look', 'look', changed)
  bindHold('climb', 'climb', changed)
  bindHold('item', 'item', () => {
    itemEdge++
    changed()
  })
  el('item').addEventListener('pointerup', changed)
  el('tilt').onclick = () => void enableTilt(changed)
}

async function enableTilt(changed: () => void) {
  note = ''
  if (!window.isSecureContext) {
    note = 'Tilt needs a secure phone link. Arrows still steer.'
    tiltOn = false
    el('tilt').setAttribute('aria-pressed', 'false')
    changed()
    return
  }
  const orient = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
    requestPermission?: () => Promise<string>
  }
  try {
    if (typeof orient.requestPermission === 'function') {
      const ok = await orient.requestPermission()
      if (ok !== 'granted') {
        note = 'Tilt permission denied. Arrows still steer.'
        tiltOn = false
        changed()
        return
      }
    }
  } catch {
    note = 'Tilt needs a secure phone link. Arrows still steer.'
    tiltOn = false
    changed()
    return
  }
  tiltOn = !tiltOn
  el('tilt').setAttribute('aria-pressed', String(tiltOn))
  if (tiltOn) window.addEventListener('deviceorientation', onTilt)
  else {
    window.removeEventListener('deviceorientation', onTilt)
    tiltReady = false
    tiltSteer = 0
  }
  changed()
}

let samples = 0
let zero = 0
function onTilt(e: DeviceOrientationEvent) {
  const angle = screen.orientation?.angle ?? window.orientation ?? 0
  const raw =
    angle === 90
      ? (e.beta ?? 0)
      : angle === 270 || angle === -90
        ? -(e.beta ?? 0)
        : angle === 180
          ? -(e.gamma ?? 0)
          : (e.gamma ?? 0)
  if (samples < 20) {
    zero += raw
    samples++
    if (samples === 20) {
      zero /= 20
      tiltReady = true
    }
    return
  }
  const d = raw - zero
  const mag = Math.abs(d)
  if (mag < 3) tiltSteer = 0
  else {
    const u = Math.min(1, (mag - 3) / 15)
    tiltSteer = Math.sign(d) * Math.pow(u, 1.35)
  }
}

export function clearGpPad() {
  held.gas = held.drift = held.item = held.look = held.climb = false
  for (const id of ['gas', 'gpDrift', 'item', 'look', 'climb']) {
    const node = document.getElementById(id)
    node?.classList.remove('held')
    node?.setAttribute('aria-pressed', 'false')
  }
}

export function gpPadState(brake: boolean, glide: boolean): GpPadInput {
  const drift = held.drift
  const gas = autoGas ? !brake : held.gas || drift
  return {
    gas,
    drift,
    itemHold: held.item,
    look: held.look,
    climb: held.climb,
    tilt: tiltOn,
    pitch: glide ? (held.climb ? 1 : brake ? -1 : 0) : 0,
  }
}

export function showGpPad(on: boolean, racing: boolean, lobby: boolean) {
  const root = el('controller')
  root.classList.toggle('gp', on)
  root.classList.toggle('racing', on && racing)
  el('gpPad').hidden = !(on && racing)
  el('gpHud').hidden = !(on && racing)
  el('autoGas').hidden = !(on && lobby)
  el('tilt').hidden = !(on && lobby)
  let tip = document.getElementById('tiltNote')
  if (note && on) {
    if (!tip) {
      tip = document.createElement('div')
      tip.id = 'tiltNote'
      root.append(tip)
    }
    tip.textContent = note
    tip.hidden = false
  } else if (tip) tip.hidden = true
}
