// Choosing a driver on the phone. The host has the last word: this only asks,
// and shows what the status says.
import { el, type Status } from '../../packages/contracts'
import { crew, driverOf, isLook, setCrew } from '../../packages/contracts/crew'
import { season } from '../../packages/contracts/holiday'
import { picturesCheap } from '../../packages/view/chip'
import { mountPicker } from '../../packages/view/picker'
import './driver.css'

const KEY = 'kart:look'
const panel = el('driverPicker')
const change = el<HTMLButtonElement>('changeDriver')

function saved() {
  try {
    const look = Number(localStorage.getItem(KEY) ?? NaN)
    return isLook(look) ? look : undefined
  } catch {
    return undefined
  }
}
function save(look: number) {
  try {
    localStorage.setItem(KEY, String(look))
  } catch {
    /* Private mode forgets, and asks again next time. */
  }
}

/** A code from the garage on the TV can name the driver as well. */
const named = Number(new URLSearchParams(location.search).get('look') ?? NaN)
if (isLook(named)) save(named)

/** Who this phone would like to drive as. */
export const favorite = saved

let status: Status | undefined
let picker: ReturnType<typeof mountPicker> | undefined
let ask: (look: number) => void = () => {}
/** Whoever says “Let’s go!” is ready. That saves a new player one more tap. */
let go: () => void = () => {}
/** Asked for, and not answered yet. */
let wanted: { look: number; at: number } | undefined
let greeted = false

/** Drivers of other people, with the name of their seat. */
function taken() {
  const map = new Map<number, string>()
  const { looks = [], people = [], seat = -1 } = status ?? {}
  for (const s of people)
    if (s !== seat && looks[s] !== undefined)
      map.set(driverOf(looks[s]), 'P' + (s + 1))
  return map
}

function open(first = false) {
  if (picker || !status) return
  panel.hidden = false
  picker = mountPicker(panel, {
    look: crew[status.seat],
    taken,
    choose(look) {
      wanted = { look, at: performance.now() }
      save(look)
      ask(look)
    },
    done: {
      label: first ? 'Let’s go!' : 'Done',
      run() {
        close()
        if (first) go()
      },
    },
  })
}
function close() {
  picker?.close()
  picker = undefined
  panel.hidden = true
  if (status) save(crew[status.seat])
  // The other faces are not on show any more. Photos of them would only cost
  // the time that steering needs.
  void portraits()
}

/** `send` puts a wish on its way to the host. */
export function mountDriver(send: (look: number) => void, ready: () => void) {
  ask = send
  go = ready
  change.onclick = () => open()
}

/** Takes in who drives, and whether it is Christmas. Call it before drawing. */
export function driverStatus(state: Status, connected: boolean) {
  status = state
  if (state.looks) setCrew(state.looks)
  if (season.on !== !!state.holiday) {
    season.on = !!state.holiday
    // The first status names the season before there is any photo.
    if (greeted)
      studio()
        .then((s) => s.redress())
        .catch(() => {})
  }
  document.body.classList.toggle('holiday', season.on)
  const free = connected && state.phase === 'lobby' && !!state.looks
  change.hidden = !free
  if (!free) {
    if (picker) close()
    return
  }
  // The first thing a new player does.
  if (!greeted) {
    const mine = saved()
    if (mine === undefined || taken().has(driverOf(mine))) open(true)
    else void portraits()
    greeted = true
  }
  const now = crew[state.seat]
  if (wanted) {
    const lost = taken().has(driverOf(wanted.look))
    const late = performance.now() - wanted.at > 1500
    if (wanted.look === now || lost || late) wanted = undefined
  }
  if (picker) {
    if (wanted) picker.paint()
    else picker.show(now)
  }
}

const studio = () => import('../../packages/view/cast/studio')
/** A photo of this phone's own driver, and of nobody else. */
async function portraits() {
  if (!picturesCheap()) return
  try {
    const { onlyPhotos } = await studio()
    if (!picker) onlyPhotos([crew[status?.seat ?? 0]])
  } catch {
    /* The drawing stays. */
  }
}
