// A whole Grand Prix race once more, for whoever asks for it on the results
// screen. The TV director films it, and it runs as fast as the family likes.
import { colors, names } from '../../packages/contracts'
import { portrait } from '../../packages/contracts/faces'
import { clock, HZ, ordered, raceMs, type Race } from '../../packages/sim'
import type { Track } from '../../packages/view'
import { between, keep } from './highlights'
import './replay.css'

/** Every fourth step is kept, and drawn smoothly in between. */
const STEP = 4
/** Fewer pictures than this are not worth a film. */
const SHORTEST = 20
/** Seconds in which the last one home rolls out. */
const TAIL = 2.6
const SPEEDS = [1, 2, 4]

type Gp = NonNullable<Race['gp']>
type Cool = { id: number; cool: number }

/** Boxes and coins change one at a time. The others are shared. */
const stock = <C extends Cool[] | undefined>(now: C, before: C): C =>
  now?.map((c, i) => (before?.[i]?.cool === c.cool ? before[i] : { ...c })) as C

function overlay() {
  const el = document.createElement('dialog')
  el.id = 'instant-replay'
  el.className = 'race-film'
  el.setAttribute('aria-label', 'Race replay')
  el.innerHTML = `
 <div class="replay-head">
  <div class="replay-tag">REPLAY</div>
  <div class="replay-buttons"><button type="button" class="replay-speed"></button>
  <button type="button" class="replay-return" autofocus>Return to results</button></div>
 </div>
 <div class="replay-board">
  <div class="replay-driver"><div class="replay-icon"></div><div class="replay-label"><span></span><strong></strong></div></div>
  <div class="replay-clock"></div>
 </div>
 <input class="replay-seek" type="range" min="0" step="any" value="0" aria-label="Place in the race">`
  return el
}

export class RaceFilm {
  private frames: Race[] = []
  private events: Gp['events'] = []
  private over = false
  private end: (() => void) | null = null

  get ready() {
    return this.frames.length > SHORTEST
  }
  get playing() {
    return !!this.end
  }

  clear() {
    this.stop()
    this.frames = []
    this.events = []
    this.over = false
  }

  stop() {
    this.end?.()
  }

  /** Call once after every step that somebody watches. */
  capture(race: Race) {
    const { gp } = race
    if (!gp || race.battle || gp.flow === 'countdown' || this.over) return
    // The game uses these objects again.
    this.events.push(...gp.events.map((e) => ({ ...e })))
    if (race.tick % STEP && !race.done) return
    this.over = race.done
    const frame = keep(race, this.events)
    this.events = []
    const before = this.frames.at(-1)?.gp
    Object.assign(frame.gp!, {
      boxes: stock(gp.boxes, before?.boxes),
      coins: stock(gp.coins, before?.coins),
      crates: stock(gp.crates, before?.crates),
      goals: gp.goals?.map((g) => ({ ...g })),
    } satisfies Partial<Gp>)
    this.frames.push(frame)
  }

  /** Shows it. Resolves when it is over, or when somebody has had enough. */
  play(track: Track) {
    const { frames } = this
    if (!this.ready || this.end) return Promise.resolve()
    const last = frames.at(-1)!
    const from = frames[0].tick
    const to = last.tick + (last.done ? TAIL * HZ : 0)
    // The film ends with whoever came home last.
    const closing = ordered(last)
      .filter((k) => k.finish !== null)
      .at(-1)?.seat
    const root = document.documentElement
    const dialog = overlay()
    const find = <E extends HTMLElement>(s: string) =>
      dialog.querySelector<E>(s)!
    const [icon, label, headline, time] = [
      '.replay-icon',
      '.replay-label span',
      '.replay-label strong',
      '.replay-clock',
    ].map((s) => find(s))
    const seek = find<HTMLInputElement>('.replay-seek')
    const speed = find('.replay-speed')
    const returnTo = document.activeElement
    const directing = document
      .getElementById('game')
      ?.classList.contains('directing')
    let at = 0
    let tick = from
    let before = 0
    let pace = SPEEDS[0]
    let shown = -1
    let request = 0
    seek.max = String(to - from)
    const tell = () => {
      speed.textContent = 'Speed ' + pace + '×'
      track.tempo = pace
    }
    speed.onclick = () => {
      pace = SPEEDS[(SPEEDS.indexOf(pace) + 1) % SPEEDS.length]
      tell()
    }
    seek.oninput = () => {
      tick = from + Number(seek.value)
      at = 0
    }
    const show = () => {
      while (at + 1 < frames.length - 1 && frames[at + 1].tick < tick) at++
      const [a, b] = [frames[at], frames[at + 1]]
      const state =
        tick >= last.tick
          ? { ...last, tick }
          : between(a, b, Math.max(0, (tick - a.tick) / (b.tick - a.tick)))
      const ending = state.karts.some(
        (k) => k.seat === closing && k.finish !== null,
      )
      const drawn = track.draw(
        state,
        'director',
        true,
        ending ? { seat: closing!, side: 1, progress: 0 } : undefined,
      )
      seek.value = String(tick - from)
      time.textContent = clock(raceMs(state, Math.min(tick, last.tick))).slice(
        0,
        -2,
      )
      if (!drawn) return
      const [name] = track.caption.split(' · ')
      const seat = names.indexOf(name)
      const gp = state.gp!
      const lap = gp.karts.find((k) => k.seat === seat)?.lap ?? gp.leaderLap
      label.textContent = `LAP ${Math.min(gp.laps, Math.max(1, lap))} OF ${gp.laps}`
      if (seat < 0 || seat === shown) return
      shown = seat
      headline.textContent = name
      icon.innerHTML = portrait(seat)
      dialog.style.setProperty('--team', colors[seat])
    }
    return new Promise<void>((done, fail) => {
      const close = () => {
        if (this.end !== close) return
        this.end = null
        cancelAnimationFrame(request)
        track.tempo = 1
        if (dialog.open) dialog.close()
        dialog.remove()
        root.classList.remove('replaying')
        if (returnTo instanceof HTMLElement && returnTo.isConnected)
          returnTo.focus({ preventScroll: true })
        // What stands behind the results is the end of the race again.
        track.draw(last, directing ? 'director' : undefined)
        done()
      }
      const draw = (now: number) => {
        if (this.end !== close) return
        // A page that stood still goes on where it was.
        const passed = before ? Math.min(500, now - before) / 1000 : 0
        before = now
        tick = Math.min(to, tick + passed * HZ * pace)
        try {
          show()
        } catch (error) {
          close()
          fail(error)
          return
        }
        if (tick >= to) close()
        else request = requestAnimationFrame(draw)
      }
      this.end = close
      find('.replay-return').onclick = close
      dialog.oncancel = close
      root.classList.add('replaying')
      document.body.append(dialog)
      tell()
      dialog.showModal()
      request = requestAnimationFrame(draw)
    })
  }
}
