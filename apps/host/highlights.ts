// The best moment of a Grand Prix race, kept while it is driven and shown once
// more in slow motion when everybody is home.
import { colors, names } from '../../packages/contracts'
import { gpItemName } from '../../packages/contracts/gp-items'
import { portrait } from '../../packages/contracts/faces'
import { mixTurn } from '../../packages/gp/rides/turn'
import { gpTrack } from '../../packages/gp/session'
import { GP_ITEMS } from '../../packages/gp/types'
import { HZ, rank, type Race } from '../../packages/sim'
import type { Track } from '../../packages/view'
import './highlights.css'

/** Seconds kept before and after the moment itself. */
const BEFORE = 2.3
const AFTER = 1.2
/** Every other step is kept, and drawn smoothly in between. */
const STEP = 2
/** Fewer pictures than this are not worth a film. */
const SHORTEST = 20
/** No film is longer than this, in milliseconds. */
const LONGEST = 13000
/** How slow time gets around the moment. */
const SLOW = 0.32

type Moment = {
  tick: number
  score: number
  /** Whom the lens follows. */
  seat: number
  words: string
}

/** The race as it is now. Nothing that moves is shared. */
export function keep(
  race: Race,
  events: NonNullable<Race['gp']>['events'],
): Race {
  const gp = race.gp!
  return {
    ...race,
    karts: race.karts.map((k) => ({ ...k })),
    gp: {
      ...gp,
      karts: gp.karts.map((k) => ({ ...k, flat: k.flat && { ...k.flat } })),
      projectiles: gp.projectiles.map((p) => ({ ...p })),
      balls: gp.balls?.map((b) => ({ ...b })),
      events,
      recent: undefined,
    },
  }
}

const far = (p: { x: number; z: number }, q: { x: number; z: number }) =>
  Math.abs(p.x - q.x) + Math.abs(p.z - q.z) > 8

/** The moment between two others. */
export function between(a: Race, b: Race, u: number): Race {
  const mix = (p: number, q: number) => p + (q - p) * u
  const turn = (p: number, q: number) =>
    p + Math.atan2(Math.sin(q - p), Math.cos(q - p)) * u
  const move = <P extends { x: number; y: number; z: number }>(p: P, q?: P) =>
    !q || far(p, q)
      ? p
      : { ...p, x: mix(p.x, q.x), y: mix(p.y, q.y), z: mix(p.z, q.z) }
  const [from, to] = [a.gp!, b.gp!]
  return {
    ...a,
    tick: mix(a.tick, b.tick),
    gpGhost:
      a.gpGhost &&
      (b.gpGhost
        ? {
            ...move(a.gpGhost, b.gpGhost),
            yaw: turn(a.gpGhost.yaw, b.gpGhost.yaw),
          }
        : a.gpGhost),
    gp: {
      ...from,
      karts: from.karts.map((k, i) => {
        const q = to.karts[i]
        if (!q || q.seat !== k.seat || far(k, q)) return k
        return {
          ...move(k, q),
          yaw: turn(k.yaw, q.yaw),
          pitch: turn(k.pitch, q.pitch),
          roll: turn(k.roll, q.roll),
          // Not across the line.
          wrapS:
            Math.abs(q.wrapS - k.wrapS) < 60 ? mix(k.wrapS, q.wrapS) : k.wrapS,
          ...(k.ride !== undefined &&
            k.ride === q.ride && { rideU: mix(k.rideU ?? 0, q.rideU ?? 0) }),
          ...((k.flat || q.flat) && mixTurn(k, q, u)),
        }
      }),
      projectiles: from.projectiles.map((p) =>
        move(
          p,
          to.projectiles.find((q) => q.id === p.id),
        ),
      ),
      balls: from.balls?.map((o, i) => move(o, to.balls?.[i])),
    },
  }
}

export class Highlights {
  private ring: Race[] = []
  private events: NonNullable<Race['gp']>['events'] = []
  private best: Moment | null = null
  /** The moment that still needs its last second. */
  private next: Moment | null = null
  private clip: Race[] = []
  private leader = -1
  private first: { tick: number; seat: number } | null = null
  private stop: (() => void) | null = null

  get ready() {
    return !!this.best
  }

  clear() {
    this.stop?.()
    this.ring = []
    this.events = []
    this.clip = []
    this.best = this.next = this.first = null
    this.leader = -1
  }

  /** Call once after every step that somebody watches. */
  watch(race: Race, humans: (seat: number) => boolean) {
    const { gp } = race
    if (!gp || race.battle || gp.flow === 'countdown') return
    // The game uses these objects again.
    this.events.push(...gp.events.map((e) => ({ ...e })))
    if (!(race.tick % STEP)) {
      this.ring.push(keep(race, this.events))
      this.events = []
      const most = ((BEFORE + AFTER) * HZ) / STEP
      if (this.ring.length > most) this.ring.shift()
    }
    this.judge(race, humans)
    const { next } = this
    if (next && race.tick >= next.tick + AFTER * HZ) this.cut(next)
  }

  /** The race is over before the last second of a moment has been seen. */
  finish() {
    if (this.next && this.ring.length > 40) this.cut(this.next)
    this.ring = []
  }

  private cut(moment: Moment) {
    this.next = null
    const { tick } = moment
    const clip = this.ring.filter(
      (r) => r.tick >= tick - BEFORE * HZ && r.tick <= tick + AFTER * HZ + STEP,
    )
    // Without pictures it is no moment, and must not outdo a later one.
    if (clip.length <= SHORTEST) return
    this.best = moment
    this.clip = clip
  }

  private judge(race: Race, humans: (seat: number) => boolean) {
    const gp = race.gp!
    const late = gp.leaderLap >= gp.laps ? 1.5 : 0
    const offer = (score: number, seat: number, words: string) => {
      const mine = humans(seat) ? 3 : 0
      const beat = Math.max(this.best?.score ?? 0, this.next?.score ?? 0)
      if (score + mine + late <= beat) return
      // The start is a crowd every time.
      if (race.tick < 300) return
      this.next = { tick: race.tick, score: score + mine + late, seat, words }
    }
    for (const e of gp.events) {
      const who = names[e.seat]
      if (e.kind === 'struck' && e.a !== e.seat)
        offer(
          5 + (humans(e.a) ? 2 : 0),
          e.seat,
          `${names[e.a]} got ${who} with a ${gpItemName(GP_ITEMS[e.b]).toLowerCase()}!`,
        )
      else if (e.kind === 'goal') offer(7, e.seat, `What a goal by ${who}!`)
      else if (e.kind === 'float' && e.a >= 15)
        offer(
          3 + e.a / 12,
          e.seat,
          `${who} flew for ${(e.a / 10).toFixed(1)} seconds!`,
        )
      else if (e.kind === 'stunt') offer(4, e.seat, `${who} the daredevil!`)
      else if (e.kind === 'crash')
        offer(
          4.5,
          e.seat,
          gpTrack()?.hazards.find((h) => h.id === e.b)?.ouch ?? `Ouch, ${who}!`,
        )
      else if (e.kind === 'finish') {
        const kart = race.karts.find((k) => k.seat === e.seat)
        if (!kart || kart.finish === null) continue
        if (!this.first) {
          this.first = { tick: race.tick, seat: e.seat }
          offer(3, e.seat, `${who} is home first!`)
        } else if (race.tick - this.first.tick < 0.7 * HZ)
          offer(9, this.first.seat, `${names[this.first.seat]} by a nose!`)
      }
    }
    // Somebody new in front, when it matters.
    const front = race.karts.find((k) => rank(race, k) === 1)?.seat ?? -1
    if (late && this.leader >= 0 && front !== this.leader)
      offer(5, front, `${names[front]} takes the lead!`)
    this.leader = front
  }

  /** Shows it. Resolves when it is over, or when somebody has had enough. */
  play(track: Track) {
    const { clip, best } = this
    if (!best || !clip.length) return Promise.resolve()
    const root = document.documentElement
    const board = document.createElement('div')
    board.id = 'highlight'
    board.style.setProperty('--c', colors[best.seat])
    board.innerHTML = `<b class="tab">The best moment</b>
 <div class="gift-tag line">${portrait(best.seat)}<strong>${best.words}</strong></div>`
    root.classList.add('replaying')
    document.body.append(board)
    return new Promise<void>((done) => {
      let at = 0
      let tick = clip[0].tick
      let last = 0
      let on = true
      const end = clip.at(-1)!.tick
      const close = () => {
        if (!on) return
        on = false
        this.stop = null
        removeEventListener('keydown', press, true)
        removeEventListener('pointerdown', press, true)
        track.tempo = 1
        root.classList.remove('replaying')
        board.remove()
        done()
      }
      // Enter must not press the button that waits behind the film.
      const press = (e: Event) => {
        e.preventDefault()
        e.stopImmediatePropagation()
        close()
      }
      this.stop = close
      addEventListener('keydown', press, true)
      addEventListener('pointerdown', press, true)
      const since = performance.now()
      const draw = (now: number) => {
        if (!on) return
        // A computer that draws slowly must not keep a family waiting.
        if (now - since > LONGEST) return close()
        requestAnimationFrame(draw)
        const dt = last ? Math.min(100, now - last) / 1000 : 0
        last = now
        // Time nearly stands still where it matters.
        const near = Math.max(0, 1 - Math.abs(tick - best.tick) / (0.55 * HZ))
        const pace = 1 - (1 - SLOW) * Math.min(1, near * 1.8)
        track.tempo = pace
        tick += dt * HZ * pace
        while (at + 1 < clip.length - 1 && clip[at + 1].tick < tick) at++
        const [a, b] = [clip[at], clip[at + 1]]
        const u = Math.min(1, (tick - a.tick) / Math.max(1, b.tick - a.tick))
        track.draw(between(a, b, Math.max(0, u)), 'director', true, {
          seat: best.seat,
          side: 1,
          progress: 0,
        })
        if (tick >= end) close()
      }
      requestAnimationFrame(draw)
    })
  }

  skip() {
    this.stop?.()
  }
}
