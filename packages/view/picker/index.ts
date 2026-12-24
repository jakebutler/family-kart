import { driverOf, lookOf, outfitOf } from '../../contracts/crew'
import { BUILDS, drivers } from '../../contracts/drivers'
import { face } from '../../contracts/faces'
import { picturesCheap } from '../chip'
import './picker.css'

export type PickerOptions = {
  look: number
  /** Drivers that somebody else has, and what to call that person. */
  taken: () => ReadonlyMap<number, string>
  /** Called at each tap, so that the TV shows the choice at once. */
  choose: (look: number) => void
  /** A big button at the end. */
  done?: { label: string; run: () => void }
}

const tick =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 5 5L20 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

/**
 * The driver picker: everyone's face, the chosen kart on a turning stand, and
 * the chosen driver's outfits. It fills the element it is given.
 */
export function mountPicker(root: HTMLElement, options: PickerOptions) {
  let look = options.look
  root.classList.add('picker')
  root.innerHTML = `
  <div class="picker-stage">
    <div class="picker-stand"></div>
    <div class="stand-flat"></div>
    <canvas aria-label="Drag to turn the kart. Tap to cheer."></canvas>
    <div class="picker-who" aria-live="polite"><h2></h2><p></p></div>
  </div>
  <div class="picker-choices">
    <div class="picker-faces" role="group" aria-label="Driver">${drivers
      .map(
        (d, i) =>
          `<button type="button" data-driver="${i}" style="--paint:${d.color}" aria-label="${d.name}, ${d.species}"><span class="picker-face"></span><b>${d.name.replace('Captain ', '')}</b><i></i></button>`,
      )
      .join('')}</div>
    <div class="picker-row">
      <div class="picker-outfits" role="group" aria-label="Outfit"></div>
      ${options.done ? `<button type="button" class="picker-done">${options.done.label}</button>` : ''}
    </div>
  </div>`
  const find = <E extends Element>(q: string) => root.querySelector<E>(q)!
  const canvas = find<HTMLCanvasElement>('canvas')
  const flat = find<HTMLElement>('.stand-flat')
  const title = find<HTMLElement>('.picker-who h2')
  const line = find<HTMLElement>('.picker-who p')
  const outfits = find<HTMLElement>('.picker-outfits')
  const buttons = [
    ...root.querySelectorAll<HTMLButtonElement>('.picker-faces button'),
  ]
  /** The outfit each driver was last seen in, so that a look back keeps it. */
  const worn = new Map([[driverOf(look), outfitOf(look)]])
  let stand: { show(look: number): void; stop(): void } | undefined
  let photos: ((looks: readonly number[]) => void) | undefined
  let gone = false

  const lookFor = (driver: number) => lookOf(driver, worn.get(driver) ?? 0)

  function paint() {
    const who = driverOf(look)
    const d = drivers[who]
    const taken = options.taken()
    root.style.setProperty('--paint', d.color)
    if (flat.dataset.shown !== String(look)) {
      flat.dataset.shown = String(look)
      flat.innerHTML = face(look)
    }
    title.textContent = d.name
    line.innerHTML = `${d.joke}<small>${d.kart} · ${BUILDS[d.build].name}</small>`
    buttons.forEach((b, i) => {
      const owner = i === who ? undefined : taken.get(i)
      const slot = b.querySelector('.picker-face')!
      const shown = String(lookFor(i))
      if (slot.getAttribute('data-shown') !== shown) {
        slot.setAttribute('data-shown', shown)
        slot.innerHTML = face(lookFor(i))
      }
      b.setAttribute('aria-pressed', String(i === who))
      b.disabled = !!owner
      b.querySelector('i')!.innerHTML = owner ?? (i === who ? tick : '')
    })
    const closet = d.outfits.map((name, i) => [name, lookOf(who, i)] as const)
    const list = closet.map(([, l]) => l).join()
    if (outfits.dataset.list !== list) {
      outfits.dataset.list = list
      outfits.innerHTML = closet
        .map(
          ([name, l]) =>
            `<button type="button" data-look="${l}"><span class="picker-face">${face(l)}</span><b>${name}</b></button>`,
        )
        .join('')
      outfits
        .querySelectorAll('button')
        .forEach((b, i) => (b.onclick = () => pick(closet[i][1])))
      photos?.(closet.map(([, l]) => l))
    }
    outfits
      .querySelectorAll('button')
      .forEach((b) =>
        b.setAttribute('aria-pressed', String(Number(b.dataset.look) === look)),
      )
  }

  function pick(next: number) {
    if (next === look || options.taken().has(driverOf(next))) return
    look = next
    worn.set(driverOf(look), outfitOf(look))
    paint()
    stand?.show(look)
    options.choose(look)
  }
  buttons.forEach((b, i) => (b.onclick = () => pick(lookFor(i))))

  const done = root.querySelector<HTMLButtonElement>('.picker-done')
  if (done) done.onclick = () => options.done!.run()

  /** The next driver along who is still free. */
  function step(by: number) {
    const taken = options.taken()
    let i = driverOf(look)
    do i = (i + by + drivers.length) % drivers.length
    while (taken.has(i) && i !== driverOf(look))
    pick(lookFor(i))
  }

  paint()
  // Everything above works without 3D. The photos and the turning kart come
  // later, after the first picture is on the screen, or not at all.
  async function dress() {
    if (!picturesCheap()) return
    const { takePhotos, turntable } = await import('../cast/studio')
    if (gone) return
    photos = takePhotos
    stand = turntable(canvas, look, (on) => {
      flat.hidden = on
      canvas.style.visibility = on ? '' : 'hidden'
    })
    const who = driverOf(look)
    takePhotos([
      ...drivers.map((_, i) => lookFor(i)),
      ...drivers[who].outfits.map((_, i) => lookOf(who, i)),
    ])
  }
  requestAnimationFrame(() =>
    setTimeout(() => dress().catch((e) => console.warn('No 3D here', e)), 0),
  )

  return {
    get look() {
      return look
    },
    step,
    paint,
    /** Shows a look that was decided elsewhere. */
    show(next: number) {
      if (next === look) return paint()
      look = next
      worn.set(driverOf(look), outfitOf(look))
      paint()
      stand?.show(look)
    },
    close() {
      gone = true
      stand?.stop()
      root.replaceChildren()
      root.classList.remove('picker')
    },
  }
}
