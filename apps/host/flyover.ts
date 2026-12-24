// The look round before a race: the name of the place, what is special about
// it, and a big word for every trick, over the picture that flies along.
import type { Note } from './paper'
import './flyover.css'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * One picture of the flight: which one it is, what one does there, and whether
 * it shows the drivers on the grid.
 */
export type Glimpse = { cut: number; word: string; grid: boolean } | null

export class Flight {
  /** Seconds since it took off. */
  t = 0
  private cut = -1
  private going = false
  /** For pictures of it: it stays at this second until somebody has enough. */
  held: number | null = null
  private began = 0
  private root = document.createElement('section')
  private resolve!: () => void
  /** Resolves when it is over, or somebody had enough of it. */
  readonly landed = new Promise<void>((done) => (this.resolve = done))

  constructor(
    note: Note,
    /** Draws the picture that belongs to a time. Null after the last one. */
    private draw: (t: number) => Glimpse,
    private pop: () => void,
    from = 0,
  ) {
    this.t = from
    this.root.id = 'flyover'
    this.root.innerHTML = `<div class="where gift-tag"><em>${note.place}</em><strong>${note.title}</strong><p>${note.trick}</p></div>
 <b class="word" aria-live="polite"></b><span class="skip">Any button: start</span>`
    document.body.append(this.root)
    document.body.classList.add('flying')
    this.frame(0)
  }

  /** The paper is gone and everybody sees it. */
  start() {
    this.going = true
    this.began = performance.now()
    this.root.classList.add('on')
  }

  /** False once it is over. */
  frame(ms: number) {
    if (this.held !== null) this.t = this.held
    else if (this.going) this.t += Math.min(ms, 250) / 1000
    const late =
      this.going && this.held === null && performance.now() - this.began > 14000
    const shot = late ? null : this.draw(this.t)
    if (!shot) {
      this.land()
      return
    }
    if (!this.going || shot.cut === this.cut) return
    this.cut = shot.cut
    // Nothing may cover the faces of those who stand on the grid.
    this.root.classList.toggle('grid', shot.grid)
    const word = this.root.querySelector<HTMLElement>('.word')!
    word.textContent = shot.word
    word.hidden = !shot.word
    if (!shot.word) return
    this.pop()
    if (!calm())
      word.animate(
        [
          { transform: 'scale(.2) rotate(-14deg)', opacity: 0 },
          { transform: 'scale(1.12) rotate(-1deg)', opacity: 1, offset: 0.6 },
          { transform: 'scale(1) rotate(-3deg)', opacity: 1 },
        ],
        { duration: 340, easing: 'ease-out' },
      )
  }

  land() {
    this.root.remove()
    document.body.classList.remove('flying')
    this.resolve()
  }
}

/** A ribbon that sweeps over the screen, and what changes behind it. */
export async function sweep(change: () => void) {
  if (calm()) return change()
  const ribbon = document.createElement('div')
  ribbon.id = 'sweep'
  document.body.append(ribbon)
  await new Promise((done) => setTimeout(done, 260))
  change()
  setTimeout(() => ribbon.remove(), 420)
}
