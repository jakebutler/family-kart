import { colors } from '../../packages/contracts'
import { pilot } from '../../packages/contracts/crew'
import { portrait } from '../../packages/contracts/faces'
import { clock, HZ, LENGTH, ordered, type Race } from '../../packages/sim'
import type { Track } from '../../packages/view'
import './replay.css'

// 30 Hz over 3.6 seconds, plus a forced sample on decisive ticks. A battle
// may retain one earlier knockout while it continues toward the time limit.
const span = Math.round(3.6 * HZ)
const capacity = Math.ceil(span / 2) + 4
const playMs = 6450,
  holdMs = 1100

function between(a: Race, b: Race, t: number): Race {
  if (t <= 0 || a.tick === b.tick) return a
  if (t >= 1) return b
  const mix = (u: number, v: number) => u + (v - u) * t
  const out: Race = {
    ...a,
    tick: mix(a.tick, b.tick),
    karts: a.karts.map((k, i) => {
      const next = b.karts[i]
      if (k.resets !== next.resets) return k
      return {
        ...k,
        s: mix(k.s, next.s),
        x: mix(k.x, next.x),
        v: mix(k.v, next.v),
        turn: mix(k.turn, next.turn),
      }
    }),
  }
  if (a.arena && b.arena) {
    const drivers = { ...a.arena.drivers }
    for (const [i, k] of a.karts.entries()) {
      if (k.resets !== b.karts[i].resets) continue
      const u = drivers[k.seat],
        v = b.arena.drivers[k.seat]
      drivers[k.seat] = {
        ...u,
        x: mix(u.x, v.x),
        z: mix(u.z, v.z),
        yaw:
          u.yaw +
          Math.atan2(Math.sin(v.yaw - u.yaw), Math.cos(v.yaw - u.yaw)) * t,
      }
    }
    const effects = a.arena.effects.map((e) => {
      const next = b.arena!.effects.find((n) => n.id === e.id)
      return next ? { ...e, x: mix(e.x, next.x), z: mix(e.z, next.z) } : e
    })
    out.arena = { ...a.arena, drivers, effects }
  }
  return out
}

function overlay() {
  const el = document.createElement('dialog')
  el.id = 'instant-replay'
  el.setAttribute('aria-label', 'Instant replay')
  el.innerHTML = `
 <div class="replay-head">
  <div class="replay-tag"><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M5 10a10 10 0 1 1 0 9M5 3v7h7"/><path d="m13 12 5 3-5 3z" stroke-width="2" fill="currentColor"/></svg>REPLAY</div>
  <button type="button" aria-label="Return to results" autofocus><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h10a5 5 0 0 1 0 10h-2M9 3 4 8l5 5"/></svg>Return</button>
 </div>
 <div class="replay-board">
  <div class="replay-driver"><div class="replay-icon"></div><div class="replay-label"><span></span><strong></strong></div></div>
  <div class="replay-clock"></div>
 </div>
 <div class="replay-timeline"><i></i></div>`
  return el
}
export class Replay {
  private ring: Race[] = []
  private cursor = 0
  private clip: Race[] = []
  private result?: Race
  private end?: () => void
  private eliminated = 0
  get ready() {
    return !!this.result && this.clip.length >= 2
  }
  clear() {
    this.end?.()
    this.ring = []
    this.cursor = 0
    this.clip = []
    this.result = undefined
    this.eliminated = 0
  }
  capture(r: Race) {
    if (r.gp) return
    if (this.result || !r.karts.length) return
    if (r.done) this.result = structuredClone(r)
    // The lap continues after the winner crosses. Keep that moment intact.
    if (!r.arena && this.clip.length) return
    const finish = !r.arena && r.karts.some((k) => k.finish !== null)
    const out = r.arena
      ? r.karts.filter((k) => !r.arena!.drivers[k.seat].balloons).length
      : 0
    const knockout = out > this.eliminated
    this.eliminated = out
    if (!finish && !knockout && !r.done && r.tick % 2) return
    const frame = this.result ?? structuredClone(r)
    this.ring[this.cursor] = frame
    this.cursor = (this.cursor + 1) % capacity
    if (finish || knockout || (r.arena && r.done && !this.clip.length)) {
      this.clip = this.ring
        .slice(this.cursor)
        .concat(this.ring.slice(0, this.cursor))
        .filter((s) => s.tick >= r.tick - span)
    }
    if (r.done && r.arena && !r.arena.winners.length) this.clip = []
  }
  play(track: Track) {
    if (!this.ready || this.end) return
    const frames = this.clip,
      first = frames[0],
      last = frames.at(-1)!,
      result = this.result!
    const arena = last.arena
    const leader = ordered(last)[0]
    const winners = arena
      ? result.arena!.winners
      : last.karts.filter((k) => k.finish === leader.finish).map((k) => k.seat)
    const subject = arena ? winners[0] : leader.seat
    const tie = winners.length > 1
    const root = document.documentElement
    const dialog = overlay()
    const returnTo = document.activeElement
    const director = document
      .getElementById('game')
      ?.classList.contains('directing')
    const meter = dialog.querySelector<HTMLElement>('.replay-timeline i')!
    const label = dialog.querySelector<HTMLElement>('.replay-label span')!
    const headline = dialog.querySelector<HTMLElement>('.replay-label strong')!
    const time = dialog.querySelector<HTMLElement>('.replay-clock')!
    const raceTime = leader.finish ?? 0
    const runnerUp = arena ? null : ordered(result)[1]?.finish
    const margin = runnerUp != null ? runnerUp - raceTime : 0
    dialog.style.setProperty('--team', tie ? '#ffda34' : colors[subject])
    dialog.querySelector<HTMLElement>('.replay-icon')!.innerHTML = tie
      ? '<span class="replay-checks"></span>'
      : portrait(subject)
    label.textContent = arena
      ? 'BALLOON BATTLE'
      : tie
        ? 'PHOTO FINISH'
        : 'FINAL STRETCH'
    const identity = result.cpu?.includes(subject) ? 'CPU' : 'P' + (subject + 1)
    headline.textContent = tie
      ? 'Neck and neck'
      : pilot(subject).name + ' · ' + identity
    root.classList.add('replaying')
    document.body.append(dialog)
    let frameId = 0,
      at = 0,
      start = -1,
      freeze = false
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        e.preventDefault()
        close()
      } else if (['v', 'p'].includes(e.key.toLowerCase()))
        e.stopImmediatePropagation()
    }
    const close = () => {
      if (!this.end) return
      this.end = undefined
      cancelAnimationFrame(frameId)
      window.removeEventListener('keydown', key, true)
      if (dialog.open) dialog.close()
      dialog.remove()
      root.classList.remove('replaying')
      if (returnTo instanceof HTMLElement && returnTo.isConnected)
        returnTo.focus({ preventScroll: true })
      track.draw(result, director ? 'director' : undefined)
    }
    this.end = close
    dialog.querySelector('button')!.onclick = close
    dialog.oncancel = close
    window.addEventListener('keydown', key, true)
    const render = (now: number) => {
      if (start < 0) start = now
      const elapsed = now - start
      if (elapsed >= playMs + holdMs) {
        close()
        return
      }
      if (!freeze) {
        const u = Math.min(1, elapsed / playMs)
        // Gently decelerate into the last frame, then hold the finish photo.
        const progress = u * (1.38 - 0.38 * u)
        const tick = first.tick + progress * (last.tick - first.tick)
        while (at + 1 < frames.length - 1 && frames[at + 1].tick < tick) at++
        const a = frames[at],
          b = frames[at + 1]
        const state =
          u === 1
            ? last
            : between(a, b, (tick - a.tick) / Math.max(1, b.tick - a.tick))
        track.draw(state, arena ? 'director' : 'finish', u > 0 && u < 1, {
          seat: subject,
          side: leader.x > 0 ? -1 : 1,
          progress,
        })
        meter.style.transform = 'scaleX(' + progress + ')'
        if (arena) {
          const left = Math.max(
            0,
            Math.ceil((state.deadline - (state.tick * 1000) / HZ) / 1000),
          )
          time.textContent = left + 's left'
        } else {
          const focus = state.karts.find((k) => k.seat === subject)!
          time.textContent = clock(Math.min(raceTime, (tick * 1000) / HZ))
          label.textContent = Math.ceil(LENGTH - focus.s) + ' M TO FINISH'
        }
        if (u === 1) {
          freeze = true
          dialog.classList.add('replay-final')
          label.textContent = arena
            ? 'BATTLE RESULT'
            : margin > 0
              ? 'WON BY ' + (margin / 1000).toFixed(3) + ' s'
              : 'FINISH LINE'
          if (arena)
            time.textContent = tie
              ? 'Draw'
              : result.arena!.drivers[subject].balloons + ' / 3 left'
          headline.textContent = tie
            ? 'Shared victory'
            : pilot(subject).name + ' wins!'
        }
      }
      frameId = requestAnimationFrame(draw)
    }
    const draw = (now: number) => {
      if (this.end !== close) return
      try {
        render(now)
      } catch (error) {
        close()
        throw error
      }
    }
    try {
      dialog.showModal()
      frameId = requestAnimationFrame(draw)
    } catch (error) {
      close()
      throw error
    }
  }
}
