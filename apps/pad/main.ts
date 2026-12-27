import type { Pad } from 'joinstick/client'
import { el, randomId, type Status } from '../../packages/contracts'
import {
  gpCoinSvg,
  gpEmptyItemSvg,
  gpItemHint,
  gpItemName,
  gpItemSvg,
  BATTLE_ROULETTE,
  GP_ROULETTE,
  gpItemVerb,
} from '../../packages/contracts/gp-items'
import './style.css'
import './camera.css'
import './console.css'
import './gp.css'
import { sticker } from '../shared/stickers'
import {
  clearGpPad,
  gpAutoGas,
  gpHelp,
  gpPadState,
  gpLevelTilt,
  gpTiltOn,
  gpTiltSteer,
  mountGpPad,
  showGpPad,
} from './gp-controls'
import { mountStick } from './stick'
import { mountControls } from './steering'
import {
  cameraMessage,
  cameraState,
  closeCamera,
  onBusy,
  watched,
  watchNext,
} from './camera'
import { battleStatus, cupLine, statusHud, racingStatus } from './hud'
import { radarMessage, showRadar } from './radar'
import { driverStatus, favorite, mountDriver } from './driver'
import { enter, PATIENCE, SLOW } from './enter'
import { canLink, Line, type Signal } from '../shared/direct'

const button = (id: string) => el<HTMLButtonElement>(id)
const codeInput = el<HTMLInputElement>('room')
const ready = button('ready')
const gift = button('gift')
const giftIcons = {
  Empty:
    'M8 21v14h32V21M5 13h38v8H5zM24 13v22M24 13Q20 0 13 5Q7 13 24 13Q28 0 35 5Q41 13 24 13',
  Dash: 'M5 6l15 14L5 34h10l15-14L15 6ZM23 6l15 14-15 14h7l15-14L30 6Z',
  Swap: 'M5 10h6c10 0 14 20 24 20h8m-7-7 7 7-7 7M5 30h6q4 0 8-5M29 15q3-5 6-5h8m-7-7 7 7-7 7',
  'Catch-up': 'M21 3 9 24h13l-4 13L40 15H27l7-12Z',
}
const hints = {
  Dash: 'Tap to boost',
  Swap: 'Tap to steal Dash',
  'Catch-up': 'Tap to boost',
  Empty: 'Drive through a gift',
}
const error = el('error')
const controller = el('controller')
const prompt = el('exitPrompt')
const controls = ['left', 'right', 'brake'] as const

let pad: Pad | undefined
let status: Status | undefined
let token = ''
let seq = 0
let use = 0
let desiredReady = false
let pending = false
let startedAt = 0
let connected = false
let lastHello = 0
let wake: WakeLockSentinel | undefined
let waking = false
// Best-effort on secure origins. HTTP on home Wi-Fi still works without it.
async function keepAwake() {
  if (!connected || document.hidden) {
    void wake?.release().catch(() => {})
    wake = undefined
    return
  }
  if (waking || !navigator.wakeLock || (wake && !wake.released)) return
  waking = true
  try {
    wake = await navigator.wakeLock.request('screen')
    if (document.hidden || !connected) await wake.release()
  } catch {
    /* Low power mode can decline. */
  } finally {
    waking = false
  }
}

// A saved slot lets the SDK reclaim the original transport after a page reload.
// The independently generated app token lets the host verify the same driver.
function remember(key: string, value?: string) {
  try {
    if (value === undefined) return localStorage.getItem(key) ?? ''
    if (value === '') localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* Private mode can still use the live connection. */
  }
  return ''
}
/** The room to rejoin if the browser drops the code from the address. */
function lastRoom(code?: string) {
  if (code !== undefined) {
    remember('kart:last', code && code + ':' + Date.now())
    return ''
  }
  const [name, at] = remember('kart:last').split(':')
  return Date.now() - Number(at) < 2 * 3600 * 1000 ? name : ''
}
const viewport = document.querySelector<HTMLMetaElement>('meta[name=viewport]')!
const unlocked = viewport.content
function lockViewport(active: boolean) {
  viewport.content = active
    ? unlocked + ',minimum-scale=1,maximum-scale=1,user-scalable=no'
    : unlocked
  fit()
}
// WebKit may allow gestures despite the viewport directive. Scope prevention
// to the controller, leaving the join form and browser accessibility intact.
const suppressZoom = (event: Event) => {
  if (event.cancelable) event.preventDefault()
}
for (const name of ['gesturestart', 'gesturechange', 'dblclick'])
  controller.addEventListener(name, suppressZoom, { passive: false })
// iPhone browsers begin their back swipe from a touch near the screen edge.
// Claim every touch that a pointer handler already covers. Plain buttons and
// switches still need their click.
controller.addEventListener(
  'touchstart',
  (event) => {
    const target = event.target as Element
    if (!target.closest('button:not(.key, #gift), label, input'))
      suppressZoom(event)
  },
  { passive: false },
)
controller.addEventListener('touchmove', suppressZoom, { passive: false })

// Some browsers, such as Chrome on iPhone, own the back swipe and ignore the
// page. Spare history entries absorb it: a swipe pops one of them and the
// controller stays loaded. Leave is the way out.
const GUARDS = 3
function guardBack() {
  const depth = Number(history.state?.kartPad ?? 0)
  if (!pad || depth >= GUARDS) return
  try {
    history.pushState({ kartPad: depth + 1 }, '', location.href)
  } catch {
    // Browsers cap how often a page may do this. The next touch tries again.
  }
}
window.addEventListener('popstate', () => {
  if (pad) clear()
})
// WebKit skips entries that were made without a tap, so stack them on touches.
for (const name of ['touchend', 'click'])
  controller.addEventListener(name, guardBack)
// A page restored from the back/forward cache has a dead connection.
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload()
})
function fit() {
  const visual = window.visualViewport
  const width = visual?.width ?? window.innerWidth,
    height = visual?.height ?? window.innerHeight
  const root = controller.style
  root.left = (visual?.offsetLeft ?? 0) + 'px'
  root.top = (visual?.offsetTop ?? 0) + 'px'
  root.setProperty('--pw', Math.max(width, height) + 'px')
  root.setProperty('--ph', Math.min(width, height) + 'px')
  root.setProperty(
    '--unit',
    Math.min(
      Math.max(width, height) / 800,
      Math.min(width, height) / 340,
      1.8,
    ) + 'px',
  )
}
fit()
window.addEventListener('resize', () => {
  fit()
  clear()
})
window.addEventListener('orientationchange', clear)
window.visualViewport?.addEventListener('resize', fit)
window.visualViewport?.addEventListener('scroll', fit)

function identify() {
  if (!pad || pad.status !== 'connected') return
  lastHello = performance.now()
  pad.send({ t: 'hello', v: 1, token, look: favorite() })
}
const mirror = el<HTMLInputElement>('mirrorOn')
mirror.checked = remember('kart:mirrored') === '1'
controller.classList.toggle('mirrored', mirror.checked)
mirror.onchange = () => {
  clear()
  controller.classList.toggle('mirrored', mirror.checked)
  remember('kart:mirrored', mirror.checked ? '1' : '')
}
const settings = button('settings')
const panel = el('settingsPanel')
function openSettings(open: boolean) {
  if (panel.hidden === !open) return
  clear()
  panel.hidden = !open
  ;(open ? button('settingsDone') : settings).focus({ preventScroll: true })
}
settings.onclick = () => prompt.hidden && openSettings(true)
button('settingsDone').onclick = () => openSettings(false)
/** Out of balloons, and following the others on the TV. */
const watching = () =>
  !!(status?.mode === 'battle' && status.finished && status.phase === 'race')
const controlsEnabled = () =>
  !!(
    connected &&
    status &&
    (!status.finished || watching()) &&
    status.phase !== 'results' &&
    prompt.hidden &&
    panel.hidden
  )
const wheel = mountControls(
  { left: button('left'), right: button('right'), brake: button('brake') },
  controlsEnabled,
  () => {
    const { steer, brake } = wheel.input()
    controller.style.setProperty('--turn', String(steer))
    if (controller.classList.contains('braking') !== brake) {
      controller.classList.toggle('braking', brake)
      if (brake && watching()) watchNext()
      if (!gift.hidden) showGiftHint()
    }
    send()
  },
)
const stick = mountStick(
  el('stick'),
  controller,
  () => status?.engine === 'gp' && controlsEnabled(),
  () => send(),
  () => !!(status?.gp?.gliding || status?.gp?.swimming),
)
mountGpPad(
  () => send(),
  () => use++,
)
onBusy(() => {
  if (pad && status) pad.send({ t: 'busy', gen: status.gen })
})
/** When the driver was last chosen for good, which also says "I am ready". */
let eager = 0
mountDriver(
  (look) => {
    if (pad && status) pad.send({ t: 'look', gen: status.gen, look })
  },
  () => {
    if (!desiredReady) ready.click()
    eager = Date.now()
  },
)
/** The way to the TV that does not lead through the server, if there is one. */
let line: Line | undefined
function hangUp() {
  line?.close()
  line = undefined
}
async function pickUp({ gen, id, sdp }: Signal) {
  hangUp()
  if (!canLink() || typeof sdp !== 'string' || gen !== status?.gen) return
  const mine = (line = new Line(gen, id, (data) => {
    // Only pictures of the race come this way.
    if (
      line === mine &&
      connected &&
      (data as { t?: unknown } | null)?.t === 'view'
    )
      cameraMessage(data as { t: unknown })
  }))
  try {
    const signal = await mine.answer(sdp)
    if (line === mine) pad?.send(signal)
  } catch {
    if (line === mine) hangUp()
  }
}
/**
 * `neutral` leaves out the tilt, which never rests at zero by itself. `near`
 * is only for the direct line, where saying it again costs nothing.
 */
function send(neutral = false, near = false) {
  if (!connected || !pad || !status || pad.status !== 'connected') return
  if (near && !line?.open) return
  const gp = status.engine === 'gp'
  const wheelNow = wheel.input()
  const tilt = gp && gpTiltOn() && !neutral ? gpTiltSteer() : 0
  const thumb = stick.input()
  const steer = gp && thumb.active ? thumb.steer : tilt || wheelNow.steer
  // Send both axes together even before takeoff. Only glide physics uses pitch.
  const extra = gp ? gpPadState(thumb.pitch) : undefined
  if (gp) controller.style.setProperty('--turn', String(steer))
  const thumbs = {
    t: 'controls',
    gen: status.gen,
    epoch: status.epoch,
    seq: ++seq,
    use,
    steer,
    brake: wheelNow.brake,
    ready: desiredReady,
    ...(extra
      ? {
          gas: extra.gas,
          pitch: extra.pitch,
          itemHold: extra.itemHold,
          climb: extra.climb,
          tilt: extra.tilt,
          autoGas: gpAutoGas(),
          help: gpHelp(),
        }
      : {}),
  }
  // Both ways, as the direct one may lose it. The TV takes whatever is first.
  line?.send(thumbs)
  if (!near) pad.send(thumbs)
}
// A new epoch always requires a fresh neutral packet, even if no keys are down.
function clear() {
  const { brake, steer } = wheel.input()
  stick.clear()
  clearGpPad()
  wheel.clear()
  if ((!steer && !brake) || gpTiltOn()) send(true)
}
controller.addEventListener('contextmenu', (e) => e.preventDefault())
window.addEventListener('blur', clear)
window.addEventListener('pagehide', clear)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clear()
  void keepAwake()
})

function paintGpPad(state: Status) {
  if (state.engine !== 'gp' || !state.gp) return
  const out = watching()
  controller.classList.toggle('watching', out)
  if (out) {
    el('item').classList.remove('fire')
    el('itemFace').classList.remove('worded')
  }
  const pedal = el('brake').querySelector('span')!
  const job = out ? 'Next driver' : 'Brake'
  if (pedal.textContent !== job) {
    pedal.textContent = job
    el('brake').setAttribute('aria-label', job)
  }
  el('watching').hidden = !out
  if (state.battle) battleStatus(state)
  if (out) {
    const now = watched() || state.battle?.watching || 'Look at the TV'
    const [who, how] = now.split(' · ')
    el('watching').children[1].textContent = who
    el('watching').children[2].textContent = how ?? ''
    // ITEM drops a peel in front of whoever is on the picture.
    const wait = state.battle?.prank ?? 0
    const face = el('itemFace')
    const mark = 'prank' + wait
    if (face.dataset.face !== mark) {
      face.dataset.face = mark
      face.dataset.shown = ''
      face.innerHTML =
        gpItemSvg('peel') + `<b>${wait ? 'IN ' + wait : 'DROP IT!'}</b>`
      el('item').setAttribute('aria-label', 'Drop a peel in front of them')
      el('item').classList.toggle('ready', !wait)
    }
    return
  }
  const way = el('newWay')
  const { hint } = state
  if (way.dataset.kind !== (hint?.kind ?? '')) {
    way.dataset.kind = hint?.kind ?? ''
    way.innerHTML = hint ? sticker(hint.kind, hint.words) : ''
    if (hint) navigator.vibrate?.([25, 40, 25])
  }
  el('item').classList.toggle('locked', !!state.locked)
  const flight = el('gpFlight')
  flight.hidden = !(state.gp.gliding || state.gp.swimming)
  const words = state.gp.swimming ? '↑ Up · ↓ Deeper' : '↑ Climb · ↓ Dive'
  if (flight.textContent !== words) flight.textContent = words
  el('gpLap').textContent = 'Lap ' + state.gp.lap + '/' + state.gp.laps
  const progress = document.getElementById('progress')
  if (progress)
    progress.textContent = 'Lap ' + state.gp.lap + '/' + state.gp.laps
  const coinIcon = el('gpCoinIcon')
  if (!coinIcon.dataset.ready) {
    coinIcon.innerHTML = gpCoinSvg()
    coinIcon.dataset.ready = '1'
  }
  el('gpCoinN').textContent = String(state.gp.coins)
  el('gpCoins').classList.toggle('max', state.gp.coins >= 10)
  const rolling = state.gp.roulette > 0
  const reel = state.mode === 'battle' ? BATTLE_ROULETTE : GP_ROULETTE
  const held = !!state.gp.item && !rolling
  const face = rolling
    ? reel[Math.floor(performance.now() / 70) % reel.length]
    : state.gp.item
  const itemIcon = el('gpItemIcon')
  const mark = rolling ? 'roll:' + face : face || 'empty'
  if (itemIcon.dataset.face !== mark) {
    itemIcon.dataset.face = mark
    itemIcon.innerHTML = face ? gpItemSvg(face) : gpEmptyItemSvg()
  }
  el('gpItemName').textContent = rolling
    ? '···'
    : state.gp.item
      ? gpItemName(state.gp.item)
      : '—'
  el('gpItem').classList.toggle('rolling', rolling)
  el('gpItem').classList.toggle('held', held)
  const itemBtn = el('item')
  itemBtn.classList.toggle('ready', held || rolling)
  const itemFace = el('itemFace')
  // In a battle the button says what it does, and when.
  const { battle } = state
  const fire = !!battle?.fire && held
  if (fire && !itemBtn.classList.contains('fire'))
    navigator.vibrate?.([30, 40, 30])
  itemBtn.classList.toggle('fire', fire)
  const shots = held ? Math.max(1, battle?.shots ?? 1) : 1
  const verb = battle && held ? (fire ? 'FIRE!' : gpItemVerb(face)) : ''
  itemFace.classList.toggle('worded', !!verb)
  if (held || rolling) {
    const now = mark + verb + shots
    if (itemFace.dataset.shown !== now) {
      itemFace.dataset.face = mark
      itemFace.dataset.shown = now
      itemFace.innerHTML = face
        ? verb
          ? `<span>${gpItemSvg(face).repeat(shots)}</span><b>${verb}</b>`
          : gpItemSvg(face)
        : 'ITEM'
    }
  } else if (itemFace.dataset.face !== 'empty') {
    itemFace.dataset.face = 'empty'
    itemFace.dataset.shown = ''
    itemFace.innerHTML = '<b>?</b><small>Drive into a gift</small>'
  }
  itemBtn.setAttribute(
    'aria-label',
    held
      ? gpItemName(state.gp.item) + '. ' + gpItemHint(state.gp.item)
      : rolling
        ? 'Item roulette. Tap ITEM to stop'
        : 'Item',
  )
}

function showGiftHint() {
  const item = gift.dataset.item as keyof typeof hints
  const blocked = wheel.input().brake && item !== 'Empty'
  gift.classList.toggle('blocked', blocked)
  el('extra').textContent = blocked ? 'Let go of brake' : hints[item]
  el('giftHint').textContent = blocked
    ? 'Lift brake'
    : item === 'Empty'
      ? 'Find a gift'
      : hints[item]
}
function draw() {
  if (!status) return
  const { phase, finished } = status
  const gp = status.engine === 'gp'
  if (controller.hidden) {
    controller.hidden = false
    lockViewport(true)
  }
  el('welcome').hidden = true
  document.body.dataset.phase = phase
  // What a finger said counts at once. A TV that builds a course answers late,
  // and whoever taps again meanwhile would take it back.
  const on =
    connected && (status.phase === 'lobby' || status.phase === 'pause')
      ? desiredReady
      : status.ready
  document.body.dataset.ready = String(on)
  document.body.dataset.connected = String(connected)
  statusHud(status, connected)
  settings.hidden =
    !connected || finished || !(phase === 'lobby' || (gp && phase === 'pause'))
  if (settings.hidden) openSettings(false)
  ready.hidden =
    !connected || finished || (phase !== 'lobby' && phase !== 'pause')
  ready.setAttribute('aria-pressed', String(on))
  ready.textContent = on ? '✓ Ready!' : 'Ready'
  if (status.fly) ready.textContent = 'Start!'
  const out = watching()
  const result = (finished && !out) || phase === 'results'
  el('status').textContent = !connected
    ? 'Reconnecting…'
    : result
      ? 'Look at the TV'
      : phase === 'pause'
        ? 'Race paused'
        : phase === 'lobby'
          ? on
            ? status.remote
              ? 'Nearly there'
              : 'Look at the TV'
            : status.mode === 'battle'
              ? 'Pop their balloons!'
              : 'Try the arrows'
          : phase === 'countdown'
            ? status.countdown
              ? String(status.countdown)
              : 'Get set!'
            : status.remote || status.shared
              ? 'Race camera'
              : 'Eyes on the TV'
  el('auto').hidden = !ready.hidden
  el('mode').textContent = !connected
    ? 'Hold on'
    : result
      ? status.text
      : 'Auto gas'
  el('extra').textContent = !connected
    ? 'Keep this tab open'
    : result
      ? 'Waiting for host'
      : !ready.hidden
        ? on
          ? 'Tap to undo'
          : 'Auto gas is on'
        : 'Release on gold'
  for (const key of controls) button(key).disabled = !connected || result
  showGpPad(gp, gp && phase === 'race' && (!finished || out))
  showRadar(status, connected && phase === 'race' && !finished)
  if (!out) {
    controller.classList.remove('watching')
    el('watching').hidden = true
  }
  gift.hidden =
    gp || !connected || !status.party || phase !== 'race' || finished
  controller.classList.toggle('party', !gift.hidden)
  // Without the TV there is no Ready to tap, and no word about it.
  if (gp && connected) {
    if (phase === 'lobby' && !on) el('status').textContent = 'Tap Ready to race'
    el('auto').hidden = true
    el('mode').textContent = gpAutoGas() ? 'Auto gas' : 'Hold GAS'
    el('extra').textContent = gpAutoGas()
      ? 'Auto gas is on. You just steer.'
      : 'Hold GAS to drive'
    if (phase === 'lobby' && on)
      el('extra').textContent = status.fly
        ? 'Tap to skip the tour'
        : 'It starts when everyone is ready'
    // Between two races of a cup: where to next, and how it stands.
    const table = phase === 'lobby' ? cupLine(status) : ''
    if (table) {
      if (!on) el('status').textContent = 'Next: ' + status.course
      el('extra').textContent = table
    }
    if (status.gp) paintGpPad(status)
    if (phase === 'race') el('status').textContent = 'Eyes on the TV'
  }
  if (!gift.hidden) {
    const item = status.held || 'Empty'
    if (
      item !== gift.dataset.item &&
      item !== 'Empty' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      gift.animate(
        [
          { transform: 'scale(.92)' },
          { transform: 'scale(1.05)' },
          { transform: 'scale(1)' },
        ],
        { duration: 230 },
      )
    }
    gift.dataset.item = item
    gift.setAttribute(
      'aria-label',
      item !== 'Empty' ? 'Use ' + item : 'No gift yet',
    )
    el('giftIcon').setAttribute('d', giftIcons[item])
    el('giftLabel').textContent = item
    el('auto').hidden = true
    el('status').textContent = item !== 'Empty' ? 'Gift ready!' : 'Auto gas'
    showGiftHint()
  }
}
// A press is an edge even if the slot is empty. Repeated full-state
// heartbeats carry the same counter, so a held thumb can't use a later gift.
function useGift(event: Event) {
  if (!connected || gift.hidden || !prompt.hidden) return
  event.preventDefault()
  use++
  send()
}
gift.addEventListener('pointerdown', (event) => {
  if (event.button === 0) useGift(event)
})
gift.addEventListener('keydown', (event) => {
  if (!event.repeat && (event.key === 'Enter' || event.key === ' '))
    useGift(event)
})
ready.addEventListener('click', () => {
  eager = 0
  if (!connected || ready.hidden || !prompt.hidden) return
  desiredReady = !desiredReady
  send()
  draw()
})
el('onward').addEventListener('click', () => {
  if (!connected || !status?.next) return
  navigator.vibrate?.(18)
  desiredReady = !desiredReady
  send()
})
function disconnected() {
  connected = false
  hangUp()
  void keepAwake()
  cameraState()
  clear()
  if (status) draw()
}
function exit(message: string, forget = false) {
  closeCamera()
  if (pad) {
    const room = pad.room
    if (forget && status) {
      pad.send({ t: 'bye', gen: status.gen })
      remember('kart:' + room + ':slot', '')
      remember('kart:' + room + ':token', '')
    }
    const old = pad
    pad = undefined
    old.leave()
  }
  status = undefined
  disconnected()
  document.body.dataset.phase = 'join'
  document.body.dataset.connected = 'false'
  document.body.dataset.ready = 'false'
  controller.hidden = true
  lockViewport(false)
  prompt.hidden = true
  el('welcome').hidden = false
  error.hidden = !message
  error.textContent = message
  pending = false
  button('join').disabled = false
  button('join').textContent = 'Join room'
  history.replaceState(null, '', location.pathname)
  lastRoom('')
}
button('leave').onclick = () => {
  clear()
  el('exitNotice').textContent =
    status?.phase === 'countdown'
      ? 'Leaving will interrupt the start.'
      : status?.phase === 'race' || status?.phase === 'pause'
        ? 'The race will pause for the other drivers.'
        : 'You can scan the code to join again.'
  prompt.hidden = false
  button('stay').focus({ preventScroll: true })
}
button('stay').onclick = () => {
  prompt.hidden = true
  button('leave').focus({ preventScroll: true })
}
button('exit').onclick = () =>
  exit('', status?.phase === 'lobby' || status?.phase === 'results')

function joinError(code: string, requested?: number) {
  if (requested && code === 'slot-taken')
    return (
      'Player ' +
      requested +
      ' is already taken. Tap Join room for any open seat.'
    )
  if (code === 'slot-taken') return 'Room full. Ask the host to free a seat.'
  if (code === 'replaced') return 'Your controller is open in another tab.'
  if (code === 'room-not-found' || code === 'room-closed')
    return 'Room unavailable. Check the code on the TV.'
  if (code === 'kicked') return 'Seat released. Check the room on the TV.'
  if (code === 'rate-limited')
    return 'Too many tries. Wait a minute and try again.'
  return 'Unable to connect. Check Wi-Fi and try again.'
}
/** How often we have come back to a seat that was taken. */
let knocks = 0
async function connect(code: string, requested?: number) {
  if (pending || pad) return
  if (!/^[A-Z]{4}$/.test(code)) {
    exit('Enter the four letters shown on the TV.')
    codeInput.focus()
    return
  }
  pending = true
  error.hidden = true
  button('join').disabled = true
  button('join').textContent = 'Joining…'
  codeInput.blur()
  const key = 'kart:' + code
  const slot = requested ?? (Number(remember(key + ':slot')) || undefined)
  token = remember(key + ':token') || randomId()
  try {
    const p = await enter(
      { server: location.origin, room: code, slot },
      !!requested,
    )
    pad = p
    startedAt = performance.now()
    p.on('message', (data) => {
      if (p !== pad || !data || typeof data !== 'object' || !('t' in data))
        return
      if (data.t === 'identify') {
        identify()
        return
      }
      if (data.t === 'denied') {
        if ('solo' in data && data.solo) {
          exit(
            'Single player is in use. Switch to Race on the host for more drivers.',
          )
          return
        }
        const next = 'retry' in data ? data.retry : null
        if (
          !requested &&
          typeof next === 'number' &&
          Number.isInteger(next) &&
          next >= 1 &&
          next <= 4 &&
          next !== p.slot
        ) {
          exit('')
          void connect(code, next)
          return
        }
        if ('later' in data && data.later) {
          exit('The others are driving. Tap Join room when they are done.')
          return
        }
        exit(
          requested
            ? 'Player ' +
                requested +
                ' is reserved. Ask the host to open that seat.'
            : 'Seat reserved. Ask the host to open a seat.',
        )
        return
      }
      if (data.t === 'direct') return void pickUp(data as Signal)
      if (data.t === 'radar') return radarMessage(data, status)
      if (data.t !== 'status') return cameraMessage(data)
      const state = data as Status
      if (state.seat !== p.slot - 1 || state.seat < 0 || state.seat > 3) return
      const newEpoch =
        !connected || status?.epoch !== state.epoch || status?.gen !== state.gen
      connected = true
      pending = false
      knocks = 0
      if (newEpoch) {
        void keepAwake()
        if (status?.gen !== state.gen) seq = 0
        // Who said "Let's go!" while the line was down still means it.
        desiredReady =
          state.ready || (state.phase === 'lobby' && Date.now() - eager < 20000)
        remember(key + ':slot', String(p.slot))
        remember(key + ':token', token)
        history.replaceState(
          history.state,
          '',
          location.pathname + '?room=' + code,
        )
        lastRoom(code)
        guardBack()
      }
      // Split-screen sends a lightweight driver readout. Avoid rebuilding the
      // inventory, refreshing live regions and resetting taps eight times/s.
      const wasOut = !!status?.finished
      const telemetryOnly =
        status &&
        !newEpoch &&
        status.phase === 'race' &&
        state.phase === 'race' &&
        state.driving &&
        !state.finished &&
        !status.finished &&
        state.held === status.held
      status = state
      driverStatus(state, connected)
      if (telemetryOnly && state.driving) {
        // The camera repaints the lap from its own copy with every picture.
        cameraState(state)
        if (!state.battle) racingStatus(state, state.driving)
        if (state.engine === 'gp') paintGpPad(state)
        return
      }
      if (newEpoch) {
        if (state.phase === 'countdown') gpLevelTilt()
        clear()
      } else if (state.finished && !wasOut) clear()
      draw()
      cameraState(state)
    })
    p.on('error', (e) => {
      if (p !== pad) return
      // While we were away, somebody new knocked at our door by mistake. The
      // TV sends them on to a seat of their own, and ours is free again.
      if (e.code === 'slot-taken' && status && knocks++ < 6) {
        disconnected()
        pad = undefined
        pending = false
        p.leave()
        setTimeout(() => void connect(code), 900)
        return
      }
      exit(joinError(e.code, requested))
    })
    p.on('status', (s) => {
      if (p !== pad) return
      if (s === 'connected') {
        startedAt = performance.now()
        identify()
      } else disconnected()
    })
    identify()
  } catch (e) {
    exit(joinError((e as { code?: string }).code || '', requested))
  }
}
// A lost packet on the direct line is made up for at once.
window.setInterval(() => {
  if (status?.phase === 'race' && !document.hidden) send(false, true)
}, 33)
window.setInterval(() => {
  if (!pad || document.hidden || pad.status !== 'connected') return
  if (connected) {
    send()
    if (status?.gp?.roulette) paintGpPad(status)
    return
  }
  // A TV that builds a course is deaf for a while. If the game there is shut,
  // the server says so.
  const now = performance.now()
  if (now - startedAt > PATIENCE)
    exit('The TV does not answer. Reload the game there, then join again.')
  else if (now - lastHello > 500) identify()
  if (pending && now - startedAt > SLOW)
    button('join').textContent = 'Waiting for the TV…'
}, 100)
codeInput.oninput = () => {
  codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z]/g, '')
}
el<HTMLFormElement>('joinForm').onsubmit = (event) => {
  event.preventDefault()
  void connect(codeInput.value.trim().toUpperCase())
}
const query = new URLSearchParams(location.search)
const room = query.get('room') || lastRoom()
if (room) {
  codeInput.value = room.toUpperCase()
  // Only local HTTP Garage codes request a seat. Remote invitations always
  // rely on the relay's assigned seat and normal reconnect behavior.
  const choices = query.getAll('driver')
  const local =
    location.protocol === 'http:' &&
    /^(localhost|\[::1\]|((127|10)\.\d+|192\.168|172\.(1[6-9]|2\d|3[01])|169\.254)\.\d+\.\d+)$/.test(
      location.hostname,
    )
  const requested =
    local && choices.length === 1 && /^[1-4]$/.test(choices[0])
      ? Number(choices[0])
      : undefined
  void connect(codeInput.value, requested)
}
