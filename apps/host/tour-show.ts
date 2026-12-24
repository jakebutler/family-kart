// The Grand Prix Cup between the races: the table after each one, the course
// to come, and the podium at the end. It covers the whole TV.
import { colors, names } from '../../packages/contracts'
import { crew, driverOf } from '../../packages/contracts/crew'
import { portrait } from '../../packages/contracts/faces'
import { clock } from '../../packages/sim'
import type { TourAward, TourStanding } from '../../packages/sim/tour'
import { confetti } from './awards'
import type { Cue, Where } from './audio'
import type { Gala } from './front'
import { coursePicture } from './scenes'
import { gpCourses, plainName, type GpKey } from './gp-courses'
import type { TourHost } from './tour'
import './tour-show.css'

const ordinal = ['1st', '2nd', '3rd', '4th']
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export type Waiting = {
  seat: number
  /** Null for a computer driver, else what this phone still has to do. */
  phone: 'ready' | 'waiting' | 'away' | null
}
type Action = {
  label: string
  run: () => void
  id?: string
  /** What the same button says on the phones. */
  pad?: string
}

export class TourShow {
  private root: HTMLElement | null = null
  private skip: (() => void) | null = null
  private closers: (() => void)[] = []

  constructor(private play: (cue: Cue, how?: Where) => void) {}

  get open() {
    return !!this.root
  }
  get view() {
    return this.root?.dataset.view ?? ''
  }

  close() {
    const { root } = this
    this.root = null
    this.skip?.()
    for (const done of this.closers.splice(0)) done()
    if (!root) return
    root.classList.add('leaving')
    setTimeout(() => root.remove(), calm() ? 0 : 320)
  }

  private stage(view: 'table' | 'next' | 'podium') {
    for (const done of this.closers.splice(0)) done()
    if (!this.root) {
      this.root = document.createElement('section')
      this.root.id = 'tour'
      document.body.append(this.root)
    }
    this.root.dataset.view = view
    return this.root
  }

  /** Waits, unless someone is in a hurry. False once the show has closed. */
  private async pause(ms: number) {
    const { root } = this
    if (!root) return false
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, calm() ? Math.min(ms, 300) : ms)
      this.skip = () => {
        clearTimeout(timer)
        resolve()
      }
    })
    this.skip = null
    return this.root === root
  }

  /** Enter, Space or a click moves the show along. */
  private hurry(root: HTMLElement) {
    const go = () => {
      root.classList.add('hurried')
      this.skip?.()
    }
    const key = (e: KeyboardEvent) => {
      if (e.repeat || !['Enter', 'Space'].includes(e.code)) return
      if (document.querySelector('dialog[open]')) return
      if ((e.target as HTMLElement).closest?.('button')) return
      e.preventDefault()
      go()
    }
    window.addEventListener('keydown', key)
    root.addEventListener('click', go)
    this.closers.push(() => {
      window.removeEventListener('keydown', key)
      root.removeEventListener('click', go)
    })
  }

  private actions(root: HTMLElement, list: Action[]) {
    const bar = root.querySelector('.tour-actions')!
    bar.replaceChildren(
      ...list.map((a, i) => {
        const b = document.createElement('button')
        b.className = 'btn ' + (i ? 'ghost' : 'primary')
        b.textContent = a.label
        if (a.id) b.id = a.id
        if (a.pad) b.dataset.pad = a.pad
        b.onclick = a.run
        return b
      }),
    )
    if (list.length) bar.querySelector('button')!.focus({ preventScroll: true })
  }

  /**
   * The race just run, then the table it makes: points fly in and everyone
   * moves to a new place.
   */
  async results(
    tour: TourHost,
    who: (seat: number) => string,
    next: Action[],
    /** Skip the show, for a cup that was saved at this point. */
    settled = false,
  ) {
    const table = tour.table
    const race = tour.races.at(-1)!
    const root = this.stage('table')
    const last = tour.finished
    root.innerHTML = `${backdrop(race.key as GpKey)}
 <header><p class="tour-over">${tour.name}</p><h1></h1>${progress(tour, true)}</header>
 <div class="tour-table" style="--n:4"><div class="tour-heads"><span>This race</span><span>Total</span></div>
 ${table.map((row) => line(row, who(row.seat))).join('')}</div>
 <div class="tour-actions"></div>`
    const title = root.querySelector('h1')!
    const rows = new Map(
      table.map((row) => [
        row.seat,
        root.querySelector<HTMLElement>(`[data-row="${row.seat}"]`)!,
      ]),
    )
    const put = (order: TourStanding[], place: (s: TourStanding) => number) =>
      order.forEach((s, i) => {
        const el = rows.get(s.seat)!
        el.style.setProperty('--i', String(i))
        el.querySelector('.tour-place')!.textContent = String(place(s))
        el.classList.toggle('first', place(s) === 1)
      })
    const totals = (u: number) => {
      for (const s of table) {
        const el = rows.get(s.seat)!
        const left = Math.round(s.earned * (1 - u))
        el.querySelector('.tour-total')!.textContent = String(s.total - left)
        el.querySelector('.tour-gain')!.textContent = '+' + s.earned
      }
    }
    const byRace = [...table].sort(
      (a, b) =>
        (a.finish ?? 9) - (b.finish ?? 9) ||
        (a.time ?? 0) - (b.time ?? 0) ||
        a.seat - b.seat,
    )
    const finish = () => {
      title.textContent = last ? 'Final table' : 'Cup standings'
      root.classList.add('totals', 'moved')
      totals(1)
      put(table, (s) => s.place)
      this.actions(root, next)
    }
    if (settled) {
      root.classList.add('settled')
      finish()
      return
    }
    this.hurry(root)
    title.textContent = plainName(race.key as GpKey)
    put(byRace, (s) => s.finish ?? 4)
    totals(0)
    this.play('win')
    if (!(await this.pause(3600))) return
    // From this race to the whole cup.
    title.textContent = last ? 'Final table' : 'Cup standings'
    root.classList.add('totals')
    if (race.index) {
      put(
        [...table].sort((a, b) => was(a) - was(b) || a.seat - b.seat),
        was,
      )
      if (!(await this.pause(900))) return
    }
    root.classList.add('counting')
    const most = Math.max(...table.map((s) => s.earned))
    for (let i = 1; i <= most && !root.classList.contains('hurried'); i++) {
      for (const s of table) {
        const el = rows.get(s.seat)!
        const got = Math.min(i, s.earned)
        el.querySelector('.tour-total')!.textContent = String(
          s.total - s.earned + got,
        )
      }
      this.play('count')
      if (!(await this.pause(90))) return
    }
    totals(1)
    root.classList.remove('counting')
    if (!(await this.pause(450))) return
    finish()
    if (table.some((s) => s.moved > 0)) this.play('Swap')
  }

  /** The next course on a big card, and everyone who still has to be ready. */
  next(tour: TourHost, actions: Action[]) {
    const key = tour.key!
    const { place, tease, color } = gpCourses[key]
    const root = this.stage('next')
    const final = tour.completed === tour.count - 1
    root.style.setProperty('--tint', color)
    root.classList.remove('hurried')
    root.innerHTML = `${backdrop(key)}
 <div class="tour-card">${coursePicture(key)}</div>
 <div class="tour-copy"><p class="tour-over">${final ? 'The last race' : tour.completed ? 'Next race' : 'First race'} · ${tour.name}</p>
 <h1>${plainName(key)}</h1><p class="tour-place-name">${place}</p><p class="tour-tease">${tease}</p>
 ${progress(tour)}</div>
 <ol class="tour-crew"></ol>
 <p class="tour-hint" role="status">Getting the course ready…</p>
 <div class="tour-actions"></div>`
    this.actions(root, actions)
  }

  /** Keeps the next-race card up to date with the phones. */
  crew(tour: TourHost, waiting: Waiting[], hint: string, ready: boolean) {
    const list = this.root?.querySelector('.tour-crew')
    if (!list || !this.root) return
    const rows = tour.table
    list.innerHTML = rows
      .map((row) => {
        const w = waiting.find((w) => w.seat === row.seat)
        const label =
          !w || w.phone === null
            ? 'CPU'
            : w.phone === 'ready'
              ? 'Ready!'
              : w.phone === 'away'
                ? 'Reconnecting'
                : 'Tap Ready'
        return `<li style="--c:${colors[row.seat]}" class="${w?.phone ?? 'cpu'}">${portrait(row.seat)}<div><b>${names[row.seat]}</b><span>${label}</span></div><i>${tour.completed ? row.total : ''}</i></li>`
      })
      .join('')
    this.root.querySelector('.tour-hint')!.textContent = hint
    const go = this.root.querySelector<HTMLButtonElement>('#tourGo')
    if (go) {
      const focus = go.disabled && ready
      go.disabled = !ready
      if (focus) go.focus({ preventScroll: true })
    }
  }

  /** Rolls the drum for a while. Each frame, as it grows by itself. */
  private async drum(ms: number) {
    const until = performance.now() + ms
    let on = true
    const roll = () => {
      if (!on || performance.now() > until) return
      this.play('suspense')
      requestAnimationFrame(roll)
    }
    roll()
    const stay = await this.pause(ms)
    on = false
    return stay
  }

  /**
   * The winners on the steps: third, second and first, with a drum roll, and
   * then a prize for everyone. `gala` is the room under the tree, if there is
   * one, and `curtain` resolves when the screen can be seen.
   */
  async podium(
    tour: TourHost,
    who: (seat: number) => string,
    awards: TourAward[],
    actions: Action[],
    gala: Gala | null = null,
    curtain: Promise<unknown> = Promise.resolve(),
  ) {
    const table = tour.table
    const best = table.filter((s) => s.place === 1)
    const root = this.stage('podium')
    root.classList.remove('hurried', 'totals', 'moved')
    root.classList.toggle('room', !!gala)
    root.style.setProperty('--tint', colors[best[0].seat])
    root.innerHTML = `<canvas class="tour-stage" aria-hidden="true"></canvas>
 <header><p class="tour-over">${tour.name}</p><h1></h1></header>
 <ol class="tour-podium">${table
   .map(
     (s) =>
       `<li style="--c:${colors[s.seat]}" data-place="${s.place}"><b>${ordinal[s.place - 1]}</b>${portrait(s.seat)}<div><strong>${names[s.seat]}</strong><span>${who(s.seat)} · ${s.total} points</span></div></li>`,
   )
   .join('')}</ol>
 <ul class="tour-awards">${table
   .map((s) => awards.find((a) => a.seat === s.seat)!)
   .map(
     (a) =>
       `<li style="--c:${colors[a.seat]}">${portrait(a.seat)}<div><em>${names[a.seat]}</em><strong>${a.title}</strong><span>${a.detail}</span></div></li>`,
   )
   .join('')}</ul>
 <div class="tour-actions"></div>`
    const title = root.querySelector('h1')!
    const say = (words: string) => {
      title.textContent = words
      if (!calm())
        title.animate(
          [
            { transform: 'scale(.4) rotate(-5deg)', opacity: 0 },
            { transform: 'scale(1.1)', opacity: 1, offset: 0.6 },
            { transform: 'none' },
          ],
          { duration: 380, easing: 'ease-out' },
        )
    }
    const won =
      best.length > 1
        ? best.map((s) => names[s.seat]).join(' and ') + ' share the cup!'
        : names[best[0].seat] + ' wins the cup!'
    const crown = () => {
      say(won)
      title.classList.add('won')
      this.play('cheer')
      this.closers.push(confetti(root, 150, true))
    }
    if (gala) this.closers.push(gala.end)
    await curtain
    if (this.root !== root) return
    this.hurry(root)
    if (gala) {
      const [drum, look] = calm() ? [300, 900] : [1000, 1700]
      for (const place of [3, 2, 1]) {
        const s = table[place - 1]
        if (place === 1) say('And the winner is…')
        if (!(await this.drum(place === 1 ? drum * 1.8 : drum))) return
        gala.reveal(place)
        this.play('reveal', { strength: [1, 0.7, 0.4][place - 1] })
        this.play('driver', { take: driverOf(crew[s.seat]), delay: 0.85 })
        if (place > 1)
          say(`${ordinal[s.place - 1]}: ${names[s.seat]}, ${s.total} points`)
        else crown()
        if (!(await this.pause(place === 1 ? look * 2.2 : look))) return
      }
    } else {
      crown()
      await this.steps(root, table)
      if (this.root !== root) return
      if (!(await this.pause(5200))) return
    }
    // The last one gets the first prize. Nobody goes home without one.
    const tags = [...root.querySelectorAll('.tour-awards li')]
    say('A prize for everyone')
    for (let i = tags.length - 1; i >= 0; i--) {
      tags[i].classList.add('given')
      this.play('prize')
      gala?.cheer(table[i].seat)
      if (!(await this.pause(1500))) return
    }
    say(won)
    this.actions(root, actions)
  }

  /** The steps on a stage of their own, where the room could not be built. */
  private async steps(root: HTMLElement, table: TourStanding[]) {
    try {
      const { Podium } = await import('../../packages/view/podium')
      if (this.root !== root || root.dataset.view !== 'podium') return
      const stage = new Podium(
        root.querySelector('canvas')!,
        table.map((s) => ({ seat: s.seat, place: s.place })),
        calm(),
      )
      this.closers.push(() => stage.dispose())
    } catch {
      // Without 3D the flat podium carries the moment.
      root.classList.add('flat')
    }
  }
}

const backdrop = (key: GpKey) =>
  `<div class="tour-back" aria-hidden="true">${coursePicture(key)}</div>`

/** A row of course pictures: done, next and to come. */
function progress(tour: TourHost, raced = false) {
  return `<ol class="tour-route" aria-hidden="true">${tour.keys
    .map((key, i) => {
      const state =
        i < tour.completed - (raced ? 1 : 0)
          ? 'done'
          : i === tour.completed - (raced ? 1 : 0)
            ? 'now'
            : ''
      return `<li class="${state}" style="--tint:${gpCourses[key].color}">${coursePicture(key)}<b>${i + 1}</b></li>`
    })
    .join('')}</ol>`
}

const was = (row: TourStanding) => row.place + row.moved
function line(row: TourStanding, who: string) {
  const move = row.moved
  return `<div class="tour-row" data-row="${row.seat}" style="--c:${colors[row.seat]}">
 <b class="tour-place"></b>
 <span class="tour-move ${move > 0 ? 'up' : move < 0 ? 'down' : ''}">${move ? '<i></i>' + Math.abs(move) : ''}</span>
 ${portrait(row.seat)}
 <div class="tour-name"><strong>${names[row.seat]}</strong><span>${who}</span></div>
 <span class="tour-time">${row.time === null ? 'Out of time' : clock(row.time)}</span>
 <span class="tour-gain"></span>
 <b class="tour-total"></b></div>`
}
