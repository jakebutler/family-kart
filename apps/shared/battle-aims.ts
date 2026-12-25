import { portrait } from '../../packages/contracts/faces'
import { gpItemSvg } from '../../packages/contracts/gp-items'
import { BEHIND, type Rim, rimSpots } from '../../packages/view/battle/rim'
import type { Spot, Spots } from '../../packages/view/battle/spots'

// The marks on the picture of a battle: a ring round whom one aims at, a sign
// over everybody else, and arrows to those who are out of the picture. They are
// laid over the canvas, in the same frame in which that is drawn.

/** Closer than this from behind is worth a warning, in metres. */
const CLOSE = 13
/** What stands on a pane, in its letters: alone, and beside others. */
const ALONE = { item: 8.7, radar: 8, top: 2.6, line: 1.6, gap: 3.3, inset: 2 }
const SPLIT = { item: 7, radar: 5.2, top: 2, line: 1.5, gap: 2.9, inset: 1.85 }

const BALLOON =
  '<svg viewBox="0 0 24 27" aria-hidden="true"><path d="M12 1c6 0 10 4.600 10 10.500S16.500 23 12.900 24.200L14.500 26.500h-5l1.600-2.300C7.500 23 2 17.400 2 11.500S6 1 12 1z" fill="var(--c)" stroke="#fff" stroke-width="2.400"/></svg>'
const DROP =
  '<svg class="bt-who-drop" viewBox="-50 -50 100 100" aria-hidden="true"><path d="M0-74L31-26A40 40 0 1 1-31-26Z" fill="var(--c)" stroke="#fff" stroke-width="7" stroke-linejoin="round"/></svg>'
/** Four arcs that stand apart, and close to a ring. */
const RING =
  '<svg viewBox="-50 -50 100 100" aria-hidden="true">' +
  ['under', 'over', 'gold']
    .map((k) => `<circle class="${k}" r="44" pathLength="80"/>`)
    .join('') +
  '<path class="teeth" d="M0-50V-34M0 50V34M-50 0H-34M50 0H34"/></svg>'

type One = {
  root: HTMLElement
  drop: SVGElement
  lives: HTMLElement
  far: HTMLElement
  x: number
  y: number
  /** What is left of the way from where it stood before. */
  dx: number
  dy: number
  angle: number
  how: Spot['how'] | ''
  count: number
  metres: number
  warn: boolean
  /** Which side it was last on, if it was out of the picture. */
  side: number
  /** Does something that matters more stand in its place? */
  under: boolean
}
/** A part of the pane that is taken, in pixels. */
type Box = [left: number, top: number, right: number, bottom: number]

export type Crowd = {
  /** By seat: the colour of the balloons, and how many are left. */
  colors: readonly string[]
  balloons: readonly number[]
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** An arrow is the larger the nearer somebody is. */
const sizeOf = (o: Spot) => clamp(1.4 - o.far / 72, 0.7, 1.15)
/** Around a sign with its balloons or metres, whose face is at x and y. */
const boxOf = (x: number, y: number, em: number): Box => [
  x - 1.2 * em,
  y - 1.6 * em,
  x + 1.2 * em,
  y + 1.1 * em,
]
const meet = (a: Box, b: Box) =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

export class Aims {
  readonly box = document.createElement('div')
  private ring: HTMLElement
  private word: HTMLElement
  private all = new Map<number, One>()
  private w = 0
  private h = 0
  /** Pixels in a letter. */
  private em = 16
  private last = 0
  private own?: Omit<Rim, 'w' | 'h'>
  private size: ResizeObserver
  private shown = true
  private r = 0
  private rx = 0
  private ry = 0

  /** `rim`: what stands on this pane, if it is not one of the TV. */
  constructor(
    pane: HTMLElement,
    private rim?: (em: number) => Omit<Rim, 'w' | 'h'>,
  ) {
    aimsCss()
    const { box } = this
    box.className = 'bt-aims'
    box.setAttribute('aria-hidden', 'true')
    box.innerHTML = `<div class="bt-ring" hidden><div class="bt-ring-in">${RING}</div><b><i></i>FIRE!</b></div>`
    this.ring = box.firstElementChild as HTMLElement
    this.word = this.ring.lastElementChild as HTMLElement
    pane.prepend(box)
    this.size = new ResizeObserver(() => this.measure())
    this.size.observe(box)
    this.measure()
  }

  private measure() {
    this.w = this.box.clientWidth
    this.h = this.box.clientHeight
    this.em = parseFloat(getComputedStyle(this.box).fontSize) || 16
    this.own = this.rim?.(this.em)
  }

  dispose() {
    this.size.disconnect()
    this.box.remove()
  }

  private one(seat: number, color: string) {
    const old = this.all.get(seat)
    if (old) return old
    const root = document.createElement('div')
    root.className = 'bt-who'
    root.style.setProperty('--c', color)
    root.innerHTML = `${DROP}<i class="bt-who-face">${portrait(seat)}</i><span class="bt-who-lives"></span><em class="bt-who-far"></em>`
    this.box.prepend(root)
    const [drop, , lives, far] = root.children as unknown as [
      SVGElement,
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ]
    const one: One = {
      root,
      drop,
      lives,
      far,
      x: 0,
      y: 0,
      dx: 0,
      dy: 0,
      angle: 0,
      how: '',
      count: -1,
      metres: -1,
      warn: false,
      side: 0,
      under: false,
    }
    this.all.set(seat, one)
    return one
  }

  /**
   * Call it right after the picture was drawn. `news` is how many lines stand
   * in the lower left corner, and how many pixels wide they are. Without
   * `spots` there is nothing to show.
   */
  show(spots: Spots | undefined, crowd: Crowd, news = [0, 0], still = false) {
    // Not by its size: what is hidden has none, and would stay hidden.
    const on = !!spots
    if (on !== this.shown) {
      this.shown = on
      this.box.hidden = !on
      this.last = 0
      for (const one of this.all.values()) one.how = ''
    }
    if (!on || !this.h) return
    const now = performance.now()
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 1
    this.last = now
    const target = spots.others.find((o) => o.seat === spots.aim)
    this.aim(target, spots)
    const { w, h, em } = this
    // A picture that fills the screen has more room at its rim.
    const usual = h / em > 18 ? ALONE : SPLIT
    const rim: Rim = {
      ...(this.own ?? {
        ...usual,
        feed: news[0] * usual.line,
        news: news[1] / em + 0.5,
      }),
      w: w / em,
      h: h / em,
    }
    // On a low pane the player's kart almost reaches the bottom.
    if (rim.h < 18) rim.kart = rim.h * 0.14
    const out = spots.others.filter((o) => o.how === 'out' && !still)
    const places = rimSpots(
      rim,
      out.map((o) => {
        const one = this.one(o.seat, crowd.colors[o.seat])
        // Right behind there is no side, so it stays on the one where it was.
        const side = Math.sign(o.turn)
        const back = Math.abs(o.turn) > 2.8
        if (!back || !one.side || one.how !== 'out') one.side = side
        const turn = one.side === side ? o.turn : one.side * Math.PI
        return { turn, far: o.far, size: sizeOf(o) }
      }),
    )
    // What matters more keeps its place: the slot, the radar, the word, the
    // arrows, and then whoever is nearer.
    const taken: Box[] = [
      [0, 0, 4.5 * em, (rim.item - 1.2) * em],
      [w - (rim.wide ?? rim.radar) * em, h - rim.radar * em, w, h],
    ]
    if (target?.how === 'seen' && spots.locked) taken.push(this.said())
    for (const p of places) if (p) taken.push(boxOf(p.x * em, p.y * em, em))
    const here = new Set<number>()
    const near = [...spots.others].sort((a, b) => a.far - b.far)
    for (const o of near) {
      const place = places[out.indexOf(o)]
      if (o.how === 'out' && !place) continue
      here.add(o.seat)
      const one = this.one(o.seat, crowd.colors[o.seat])
      this.put(one, o, place, dt, o === target, taken)
      if (one.count !== crowd.balloons[o.seat]) {
        one.count = crowd.balloons[o.seat]
        one.lives.innerHTML = BALLOON.repeat(Math.max(0, one.count))
      }
    }
    for (const [seat, one] of this.all) {
      const gone = !here.has(seat)
      if (one.root.hidden !== gone) one.root.hidden = gone
      if (gone) one.how = ''
    }
  }

  /** The sign of one of the others. */
  private put(
    one: One,
    o: Spot,
    place: ReturnType<typeof rimSpots>[number] | undefined,
    dt: number,
    aimed: boolean,
    taken: Box[],
  ) {
    const { w, h, em } = this
    const { root } = one
    const out = o.how === 'out'
    let x: number
    let y: number
    let angle: number
    let size: number
    if (out) {
      x = place!.x * em
      y = place!.y * em
      angle = place!.angle
      size = sizeOf(o)
    } else {
      x = o.x * w
      // Over the balloons, or over the wall that hides them.
      y = (o.y - o.r * (o.how === 'seen' ? 1.06 : 0.6)) * h - em * 0.75
      y = clamp(y, em * 1.1, h - em * 2)
      angle = Math.PI
      size = o.how === 'seen' ? 1 : clamp(1.05 - o.far / 160, 0.75, 1)
    }
    if (!one.how) {
      Object.assign(one, { x, y, dx: 0, dy: 0, angle })
    } else if (out) {
      // At the rim it moves gently, but it never crosses the pane.
      const leap = Math.hypot(x - one.x, y - one.y) > 5 * em
      const u = leap ? 1 : 1 - Math.exp(-dt / 0.09)
      one.x += (x - one.x) * u
      one.y += (y - one.y) * u
      one.angle += wrap(angle - one.angle) * u
    } else {
      if (one.how === 'out')
        Object.assign(one, { dx: one.x - x, dy: one.y - y })
      const u = Math.exp(-dt / 0.08)
      one.dx *= u
      one.dy *= u
      one.x = x + one.dx
      one.y = y + one.dy
      one.angle = angle
    }
    if (one.how !== o.how) {
      one.how = o.how
      root.dataset.how = o.how
    }
    root.style.transform = `translate3d(${one.x.toFixed(1)}px,${one.y.toFixed(1)}px,0) translate(-50%,-50%) scale(${size.toFixed(2)})`
    // Close by, the balloons themselves are to be seen.
    const clear =
      o.how !== 'seen' ? 1 : aimed ? 0 : clamp((o.far - 9) / 5, 0, 1)
    if (out || !clear) one.under = false
    else {
      const own = boxOf(one.x, one.y, em * (one.under ? 1.15 : 0.95))
      one.under = taken.some((b) => meet(own, b))
      if (!one.under) taken.push(own)
    }
    root.style.opacity = one.under ? '0' : clear.toFixed(2)
    root.style.zIndex = String(Math.round(200 - Math.min(150, o.far)))
    if (o.how !== 'seen')
      one.drop.style.transform = `rotate(${one.angle.toFixed(3)}rad)`
    const metres = Math.max(1, Math.round(o.far))
    if (one.metres !== metres) {
      one.metres = metres
      one.far.textContent = metres + ' m'
    }
    const warn =
      out &&
      !o.door &&
      Math.abs(o.turn) > BEHIND * 0.7 &&
      o.far < CLOSE + (one.warn ? 3 : 0)
    if (one.warn !== warn) {
      one.warn = warn
      root.classList.toggle('bt-close', warn)
    }
  }

  /** Where the word at the ring stands. */
  private said(): Box {
    const { em, r, rx, ry } = this
    const low = this.ring.classList.contains('bt-low')
    const y = low ? ry + r + 0.3 * em : ry - r - 1.9 * em
    return [rx - 3 * em, y, rx + 3 * em, y + 1.6 * em]
  }

  /** The ring round whoever is aimed at. */
  private aim(o: Spot | undefined, { locked, item }: Spots) {
    const { ring, w, h, em } = this
    const on = !!o && o.how === 'seen'
    if (ring.hidden === on) ring.hidden = !on
    if (!on) return
    const least = Math.max(em * 1.15, h * 0.05)
    const r = clamp(o.r * h * 1.12, least, h * 0.25)
    const x = o.x * w
    const y = o.y * h
    this.rx = x
    this.ry = y
    ring.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
    if (Math.abs(r - this.r) > 0.4) {
      this.r = r
      ring.style.setProperty('--r', r.toFixed(1) + 'px')
    }
    const seat = String(o.seat)
    if (ring.dataset.seat !== seat) {
      ring.dataset.seat = seat
      ring.style.setProperty(
        '--c',
        this.all.get(o.seat)?.root.style.getPropertyValue('--c') || '#fff',
      )
    }
    const armed = ring.classList.contains('bt-locked')
    if (armed !== locked) ring.classList.toggle('bt-locked', locked)
    if (locked && this.word.dataset.item !== item) {
      this.word.dataset.item = item
      this.word.children[0].innerHTML = gpItemSvg(item)
    }
    // Under the ring if there is no room above it.
    const low = y - r < em * 2.2
    if (ring.classList.contains('bt-low') !== low)
      ring.classList.toggle('bt-low', low)
  }
}

export function aimsCss() {
  if (document.getElementById('btAimsCss')) return
  const style = document.createElement('style')
  style.id = 'btAimsCss'
  style.textContent = `
.bt-aims{position:absolute;inset:0;z-index:1;overflow:hidden;pointer-events:none;contain:strict}
.bt-aims[hidden],.bt-aims [hidden]{display:none!important}
.bt-ring{position:absolute;left:0;top:0;width:0;height:0;z-index:300;will-change:transform}
.bt-ring-in{position:absolute;left:calc(-1*var(--r));top:calc(-1*var(--r));width:calc(2*var(--r));height:calc(2*var(--r))}
.bt-ring-in svg{display:block;width:100%;height:100%;overflow:visible;fill:none}
.bt-ring-in :is(circle,.teeth){vector-effect:non-scaling-stroke;stroke-linecap:round}
.bt-ring-in circle{stroke-dasharray:9 11;stroke-dashoffset:4.5;transform:rotate(45deg)}
.bt-ring-in .under{stroke:#1c0b22b0;stroke-width:.26em}
.bt-ring-in .over{stroke:#fff;stroke-width:.13em}
.bt-ring-in :is(.gold,.teeth){display:none}
.bt-ring b{display:none}
.bt-locked .bt-ring-in{animation:bt-snap .26s cubic-bezier(.2,1.5,.5,1),bt-beat .42s .26s ease-in-out infinite alternate}
.bt-locked .bt-ring-in circle{stroke-dasharray:none}
.bt-locked .bt-ring-in .under{stroke:#2a0610;stroke-width:.52em}
.bt-locked .bt-ring-in .over{stroke:#ff2036;stroke-width:.36em}
.bt-locked .bt-ring-in .gold{display:block;stroke:#ffe14a;stroke-width:.12em}
.bt-locked .bt-ring-in .teeth{display:block;stroke:#ffe14a;stroke-width:.2em}
.bt-locked b{position:absolute;left:0;bottom:calc(var(--r) + .3em);display:flex;align-items:center;gap:.12em;translate:-50% 0;white-space:nowrap;font:900 1.35em/1 var(--type);letter-spacing:.02em;color:#ffe14a;-webkit-text-stroke:.24em #7a0716;paint-order:stroke fill;filter:drop-shadow(0 .06em 0 #2a0610);animation:bt-word .26s cubic-bezier(.2,1.5,.5,1)}
.bt-locked.bt-low b{bottom:auto;top:calc(var(--r) + .3em)}
.bt-ring b i{width:1.15em;height:1.15em;display:block;margin-top:-.12em}
.bt-ring b svg{display:block;width:100%;height:100%}
.bt-who{position:absolute;left:0;top:0;width:2.5em;height:2.5em;will-change:transform;transition:opacity .16s}
.bt-who>*{position:absolute}
.bt-who-drop{left:0;top:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 .06em .1em #000a)}
.bt-who-face{left:.52em;top:.52em;width:1.46em;height:1.46em;border-radius:50%;overflow:hidden;background:#fff3dc}
.bt-who-face svg{display:block;width:100%;height:100%}
.bt-who-far{left:50%;bottom:3.3em;translate:-50% 0;white-space:nowrap;font:900 .68em/1 var(--type);font-style:normal;color:#fff;-webkit-text-stroke:.26em #1c0b22;paint-order:stroke fill}
.bt-who[data-how='hidden']{filter:saturate(.75) brightness(.92)}
.bt-who[data-how='hidden'] .bt-who-drop path{stroke-dasharray:9 7}
.bt-who-lives{display:none}
.bt-who[data-how='seen'] :is(.bt-who-drop,.bt-who-far){display:none}
.bt-who[data-how='seen'] .bt-who-face{left:50%;top:50%;width:1.05em;height:1.05em;translate:-50% -50%;box-shadow:0 0 0 .1em var(--c),0 0 0 .17em #fff}
.bt-who[data-how='seen'] .bt-who-lives{display:flex;left:50%;bottom:1.92em;translate:-50% 0}
.bt-who-lives svg{width:.62em;height:.7em;display:block;margin:0 -.09em;filter:drop-shadow(0 .03em .05em #000a)}
.bt-close{z-index:290!important}
.bt-close .bt-who-drop{animation:bt-near .32s ease-in-out infinite alternate}
.bt-close .bt-who-drop path{stroke:#ffe14a;stroke-width:9}
.bt-close .bt-who-far{color:#ffe14a;-webkit-text-stroke-color:#a30d22}
.bt-close::before{content:'';position:absolute;inset:-.7em;border-radius:50%;background:radial-gradient(#ff1f3a 45%,#ff1f3a00 70%)}
@keyframes bt-snap{0%{transform:scale(2.3) rotate(-50deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes bt-beat{to{transform:scale(1.07)}}
@keyframes bt-word{0%{transform:scale(.2)}100%{transform:none}}
@keyframes bt-near{to{scale:1.13}}
@media (prefers-reduced-motion:reduce){.bt-locked .bt-ring-in,.bt-locked b,.bt-close .bt-who-drop{animation:none}}
`
  document.head.append(style)
}
