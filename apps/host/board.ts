import { PRINT } from './paper'

export type Row = {
  seat: number
  /** What stands in front: a place, or nothing once somebody is out. */
  place: string
  name: string
  /** Whose thumb it is: a phone's sign and number, or a computer. */
  who: string
  color: string
  face: string
  /** Balloons, or a word. Only a battle has it. */
  extra?: string
}

/**
 * Three people leave a quarter of the picture free. There hangs a card with
 * everybody's place, and whoever overtakes climbs on it.
 */
export function board(home: HTMLElement, title: string, rows: Row[]) {
  const cast = title + rows.map((r) => r.seat + r.name).sort()
  if (home.dataset.cast !== cast) {
    home.dataset.cast = cast
    home.style.backgroundImage = PRINT
    home.innerHTML =
      `<div class="slate"><strong>${title}</strong><ol>` +
      rows
        .map(
          (r) =>
            `<li data-seat="${r.seat}" style="--c:${r.color}"><b></b><i>${r.face}</i><span>${r.name}<small>${r.who}</small></span><em></em></li>`,
        )
        .join('') +
      '</ol></div>'
  }
  for (const [i, r] of rows.entries()) {
    const line = home.querySelector<HTMLElement>(`[data-seat="${r.seat}"]`)!
    const now = [i, r.place, r.extra].join()
    if (line.dataset.now === now) continue
    line.dataset.now = now
    line.style.setProperty('--i', String(i))
    line.querySelector('b')!.textContent = r.place
    line.querySelector('em')!.innerHTML = r.extra ?? ''
  }
}
