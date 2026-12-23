import { crew, pilot } from '../../packages/contracts/crew'
import { names, symbols } from '../../packages/contracts'
import { mountPicker } from '../../packages/view/picker'
import { casting } from './crew'
import { icon } from './ui'
import './garage.css'

/**
 * Picks the driver of one seat. `onDrive` starts a race on the keyboard, and
 * `onClaim` shows a code for a phone that takes this seat.
 */
export function openGarage(
  seat: number,
  onDrive: (seat: number) => void,
  onClaim?: (seat: number) => void,
) {
  if (document.querySelector('#garage-viewer')) return
  const modal = document.createElement('dialog')
  modal.id = 'garage-viewer'
  modal.setAttribute('aria-label', 'Choose a driver')
  modal.innerHTML = `
  <header><h1>Choose a driver</h1><span>${symbols[seat]} Player ${seat + 1}</span></header>
  <div class="garage-floor"></div>
  <footer>
   <button class="btn garage-back">${icon('back')}Done</button>
   <button class="btn garage-claim" hidden></button>
   <button class="btn primary garage-drive">${icon('keyboard')}Test drive</button>
  </footer>`
  document.body.appendChild(modal)
  const button = (name: string) =>
    modal.querySelector<HTMLButtonElement>('.garage-' + name)!
  const claim = button('claim')
  const label = () => {
    claim.hidden = !onClaim
    claim.textContent = 'Drive ' + names[seat] + ' with a phone'
  }
  const picker = mountPicker(modal.querySelector('.garage-floor')!, {
    look: crew[seat],
    taken: () =>
      new Map(
        [...casting.takenFrom(seat)].map(([driver, s]) => [
          driver,
          'P' + (s + 1),
        ]),
      ),
    choose: (look) => {
      casting.pickMine(seat, look)
      label()
    },
  })
  label()
  let closed = false
  function close() {
    if (closed) return
    closed = true
    picker.close()
    modal.close()
    modal.remove()
  }
  modal.onclose = close
  modal.onkeydown = (e) => {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      picker.step(e.key === 'ArrowLeft' ? -1 : 1)
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      const own = pilot(seat).outfits.length
      const base = crew[seat] - (crew[seat] % 10)
      const now = crew[seat] % 10
      const next = (now + (e.key === 'ArrowUp' ? own - 1 : 1)) % own
      if (casting.pickMine(seat, base + next)) picker.show(base + next)
      label()
    }
  }
  modal.onkeyup = (e) => e.stopPropagation()
  button('back').onclick = close
  claim.onclick = () => {
    close()
    onClaim?.(seat)
  }
  button('drive').onclick = () => {
    close()
    onDrive(seat)
  }
  modal.showModal()
  button('drive').focus({ preventScroll: true })
}
