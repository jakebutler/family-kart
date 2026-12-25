// A sheet of wrapping paper between two screens. It slides over the old one,
// hides whatever takes time, and is torn open to show the new one.

export type Note = {
  /** Where it is: the small line on top. */
  place: string
  title: string
  /** What is special about it. */
  trick: string
  picture: string
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
/** What is in the page now has been drawn. A hidden tab draws nothing. */
const seen = () =>
  Promise.race([
    new Promise((done) =>
      requestAnimationFrame(() => requestAnimationFrame(done)),
    ),
    wait(400),
  ])

/** Little things printed on the paper. */
export const PRINT = (() => {
  const star = (x: number, y: number, r: number, c: string) =>
    `<path fill="${c}" d="M${Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 - Math.PI / 2
      const q = i % 2 ? r * 0.48 : r
      return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`
    }).join('L')}Z"/>`
  const tree = (x: number, y: number) =>
    `<g transform="translate(${x} ${y})"><path fill="#fff3dc" d="M0-34 14-14H7L20 6H8v10H-8V6h-12L-7-14h-7Z"/><circle cx="-4" cy="-8" r="3" fill="#c9243a"/><circle cx="6" cy="-1" r="3" fill="#ffbf2e"/></g>`
  const kart = (x: number, y: number, turn: number) =>
    `<g transform="translate(${x} ${y}) rotate(${turn})"><path fill="#ffbf2e" d="M-30 6-24-6h14l5-11h13l3 11h16q8 1 9 12Z"/><circle cx="-17" cy="8" r="9" fill="#fff3dc"/><circle cx="18" cy="8" r="9" fill="#fff3dc"/><circle cx="-17" cy="8" r="3.4" fill="#b81f35"/><circle cx="18" cy="8" r="3.4" fill="#b81f35"/><circle cx="2" cy="-24" r="8" fill="#fff3dc"/></g>`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">${tree(46, 62)}${kart(160, 52, -8)}${star(104, 112, 11, '#fff3dc')}${kart(52, 176, 9)}${tree(178, 178)}${star(216, 116, 8, '#ffbf2e')}${star(8, 118, 8, '#ffbf2e')}${star(112, 14, 7, '#ffbf2e')}${star(112, 222, 9, '#fff3dc')}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
})()

/** A jagged line down the middle, as a path for one half and its torn edge. */
function rip(side: -1 | 1, wider: number) {
  const line: string[] = []
  const n = 22
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i <= n; i++) {
    const x = 50 + (next() - 0.5) * 7 + Math.sin(i * 0.9) * 2 - side * wider
    line.push(`${x.toFixed(2)}% ${((i / n) * 100).toFixed(2)}%`)
  }
  const out = side < 0 ? '0%' : '100%'
  return `polygon(${out} 0%, ${line.join(', ')}, ${out} 100%)`
}

const card = ({ picture, place, title, trick }: Note) =>
  `<div class="note gift-tag"><div class="picture">${picture}</div><em>${place}</em><strong>${title}</strong><p>${trick}</p></div>`

const BUSY = [
  'Untangling the fairy lights…',
  'Screwing the wheels on…',
  'Asking the cat to move…',
  'Hiding the last cookies…',
  'Blowing up the tyres…',
  'Polishing the helmets…',
  'Looking for the scissors…',
  'Counting the presents again…',
]

export class Paper {
  private root: HTMLElement | null = null
  private ticker = 0
  private since = 0

  constructor(private play: (name: string) => void = () => {}) {}

  get over() {
    return !!this.root
  }

  /** Covers the screen. `at once` has no sheet sliding in, for a cold start. */
  async cover(note?: Note, atOnce = false) {
    if (this.root) {
      // Something else is on its way now. The sheet stays where it is.
      if (!note) return
      this.root.querySelector('.logo,.note')?.remove()
      this.root.lastElementChild!.insertAdjacentHTML('beforebegin', card(note))
      this.since = performance.now()
      return
    }
    const root = document.createElement('div')
    root.id = 'paper'
    root.className = atOnce ? '' : 'sliding'
    const half = (name: string, side: -1 | 1) =>
      `<div class="half ${name}"><div class="edge" style="clip-path:${rip(side, 0.9)}"></div><div class="print" style="clip-path:${rip(side, 0)};background-image:${PRINT.replaceAll('"', '&quot;')}"><i class="ribbon across"></i><i class="ribbon up"></i></div></div>`
    root.innerHTML =
      `<div class="sheet">${half('left', -1)}${half('right', 1)}</div>` +
      (note
        ? card(note)
        : '<div class="logo cutout" aria-hidden="true"><span>Family</span><span>Kart</span></div>') +
      `<div class="busy"><span></span></div>`
    document.body.append(root)
    this.root = root
    this.since = performance.now()
    const says = root.querySelector('.busy span')!
    let n = Math.floor(Math.random() * BUSY.length)
    const say = () => (says.textContent = BUSY[n++ % BUSY.length])
    say()
    clearInterval(this.ticker)
    this.ticker = window.setInterval(say, 2200)
    if (atOnce) return
    this.play('wrapOver')
    // Whatever comes next keeps the browser busy, so the sheet has to lie
    // there for good and be seen before it may begin.
    const slide = root.querySelector('.sheet')!.getAnimations?.() ?? []
    await Promise.race([
      Promise.all([wait(480), ...slide.map((a) => a.finished)]).catch(() => {}),
      wait(1500),
    ])
    await seen()
  }

  /** Tears it open, once somebody had time to read what is on it. */
  async tear(least = 0) {
    const { root } = this
    if (!root) return
    const left = least - (performance.now() - this.since)
    if (left > 0) await wait(left)
    if (this.root !== root) return
    clearInterval(this.ticker)
    this.root = null
    // The new picture must be there before the paper is gone.
    await seen()
    root.querySelector('.busy')?.remove()
    root.classList.remove('sliding')
    root.classList.add('torn')
    this.play('wrapTear')
    const gone = wait(calm() ? 320 : 740).then(() => root.remove())
    await Promise.race([gone, wait(420)])
  }
}
