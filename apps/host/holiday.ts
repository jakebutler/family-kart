import { dropPhotos } from '../../packages/contracts/faces'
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
  dropPhotos()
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

let hiss: AudioBuffer | undefined
/** A strap of little bells, shaken with each number of the countdown. */
export function sleighBells(audio: AudioContext, long: boolean) {
  if (!hiss) {
    hiss = audio.createBuffer(1, audio.sampleRate * 0.5, audio.sampleRate)
    const data = hiss.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const out = audio.createGain()
  out.gain.value = 0.5
  out.connect(audio.destination)
  const shakes = long ? 8 : 3
  for (let i = 0; i < shakes; i++) {
    const at = audio.currentTime + 0.01 + i * 0.125
    const loud = (i % 2 ? 0.55 : 1) * (long ? 1 - i * 0.08 : 1)
    // The rattle of the pellets, then the ring of three small bells.
    const rattle = audio.createBufferSource()
    rattle.buffer = hiss
    const band = audio.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 7600
    band.Q.value = 5
    const puff = audio.createGain()
    puff.gain.setValueAtTime(0.16 * loud, at)
    puff.gain.exponentialRampToValueAtTime(0.0004, at + 0.11)
    rattle.connect(band).connect(puff).connect(out)
    rattle.start(at, i * 0.03, 0.12)
    for (const hz of [4186, 5274, 6272]) {
      const bell = audio.createOscillator()
      bell.frequency.value = hz * (1 + (i % 3) * 0.004)
      const ring = audio.createGain()
      ring.gain.setValueAtTime(0.026 * loud, at)
      ring.gain.exponentialRampToValueAtTime(0.0003, at + 0.24)
      bell.connect(ring).connect(out)
      bell.start(at)
      bell.stop(at + 0.26)
    }
  }
}
