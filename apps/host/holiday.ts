import {
  readHoliday,
  saveHoliday,
  season,
} from '../../packages/contracts/holiday'
import './holiday.css'

let store: Storage | null = null
try {
  store = localStorage
} catch {}

function dress() {
  document.body.classList.toggle('holiday', season.on)
}

/** Turns the season on or off when somebody uses the switch. */
function flip(e: Event) {
  const box = e.target
  if (!(box instanceof HTMLInputElement) || box.id !== 'holidayOn') return
  season.on = box.checked
  saveHoliday(season.on, store)
  void import('../../packages/view/cast/studio').then((s) => s.redress())
  dress()
}

/** Decides at the start whether it is Christmas. */
export function bootHoliday() {
  season.on = readHoliday(location.search, store)
  dress()
  document.addEventListener('change', flip)
}

/** Keeps a choice made in the address when the address is written again. */
export const forcedHoliday = (): Record<string, string> =>
  new URLSearchParams(location.search).has('holiday')
    ? { holiday: season.on ? '1' : '0' }
    : {}

/** The switch in race setup. The world changes when setup closes. */
export const holidaySwitch = () =>
  `<label class="toggle"><input id="holidayOn" type="checkbox" ${season.on ? 'checked' : ''}>Holiday lights</label>`
