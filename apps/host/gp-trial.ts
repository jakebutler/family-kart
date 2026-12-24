import { z } from 'zod'
import { clock, type Race } from '../../packages/sim'
import { isLook } from '../../packages/contracts/crew'
import {
  ghostAt,
  readTape,
  RunRecorder,
  type GhostRun,
} from '../../packages/sim/ghost'
import type { Skill } from '../../packages/sim/skill'
import {
  CLASS,
  dealTrial,
  medalFor,
  MEDALS,
  medalTimes,
  type Medal,
} from '../../packages/sim/trial'

const ms = z.number().int().positive().max(1_000_000)
const runSchema = z.object({
  hash: z.string(),
  seat: z.number().int().min(0).max(3),
  look: z.number().refine(isLook).optional(),
  ms,
  marks: z.array(ms).length(12),
  tape: z.string().max(400_000),
})
const saveSchema = z.object({
  hash: z.string(),
  lap: ms,
  run: runSchema.nullable(),
  medal: z.enum(MEDALS).nullable(),
})
type Save = z.infer<typeof saveSchema>
type Store = Pick<Storage, 'getItem' | 'setItem'> | null

/** Until every level had its own class, all of them were raced as 'rally'. */
const older = (key: string, skill: Skill) =>
  'family-kart:grand-prix-trial:1:' + key + ':' + skill
const place = (key: string, skill: Skill) =>
  older(key, skill) + (CLASS[skill] === 'rally' ? '' : ':' + CLASS[skill])

function forget(store: Store, id: string) {
  try {
    store?.setItem(id, 'null')
  } catch {
    /* Then the next run replaces it. */
  }
}
/** The records of one course. A course that has changed starts afresh. */
export function trialRecords(
  store: Store,
  key: string,
  skill: Skill,
  hash?: string,
): Save | null {
  try {
    const raw = store?.getItem(place(key, skill))
    const save = saveSchema.safeParse(JSON.parse(raw ?? 'null'))
    return save.success && (hash ?? save.data.hash) === save.data.hash
      ? save.data
      : null
  } catch {
    return null
  }
}

let worker: Worker | null = null
let asked = 0
const staff = new Map<string, Promise<GhostRun | null>>()

/** The run to beat before anyone has a record. The computer drives it once. */
export function staffGhost(key: string, skill: Skill) {
  const id = [key, skill].join()
  let run = staff.get(id)
  if (run) return run
  run = new Promise<GhostRun | null>((resolve) => {
    worker ??= new Worker(new URL('./gp-staff.ts', import.meta.url), {
      type: 'module',
    })
    const n = ++asked
    const own = worker
    const done = (value: GhostRun | null) => {
      own.removeEventListener('message', hear)
      own.removeEventListener('error', fail)
      resolve(value)
    }
    const hear = (e: MessageEvent) => e.data.id === n && done(e.data.run)
    const fail = () => done(null)
    own.addEventListener('message', hear)
    own.addEventListener('error', fail)
    own.postMessage({ id: n, key, skill })
  }).catch(() => null)
  staff.set(id, run)
  // Try again next time if the worker could not do it.
  void run.then((value) => !value && staff.delete(id))
  return run
}

export type Split = { text: string; good: boolean; until: number }
const signed = (d: number) =>
  (d < 0 ? '−' : '+') + (Math.abs(d) / 1000).toFixed(2)

const medalName: Record<Medal, string> = {
  gold: 'Gold',
  silver: 'Silver',
  bronze: 'Bronze',
}
const disc = (medal: Medal | null) =>
  `<i class="medal ${medal ?? 'none'}" aria-hidden="true"></i>`

/** Three laps against the clock, with the ghost of the best run so far. */
export class GrandTrial {
  readonly recorder: RunRecorder
  readonly records: Save | null
  private ghost: GhostRun | null
  private tape: Float32Array | null = null
  private label: string
  split: Split | null = null

  constructor(
    private store: Store,
    readonly key: string,
    readonly skill: Skill,
    readonly hash: string,
    seat: number,
    readonly staff: GhostRun | null,
    /** Settings that make a run unfair, such as a tuned kart. */
    private open = true,
  ) {
    this.recorder = new RunRecorder(seat)
    this.records = trialRecords(store, key, skill, hash)
    // The road has changed. Old times and the old ghost do not fit it.
    if (!this.records && trialRecords(store, key, skill))
      forget(store, place(key, skill))
    // Neither do those of another class, and a tape is long.
    const old = older(key, skill)
    if (old !== place(key, skill) && store?.getItem(old)) forget(store, old)
    const own = this.records?.run ?? null
    this.tape = own && readTape(own.tape)
    this.ghost = this.tape ? own : staff
    this.tape ??= staff && readTape(staff.tape)
    this.label = this.ghost === staff ? 'STAFF' : 'BEST'
  }

  get rival() {
    return !this.ghost
      ? 'No ghost'
      : (this.label === 'BEST' ? 'Your best' : 'Staff ghost') +
          ' · ' +
          clock(this.ghost.ms)
  }
  get ms() {
    return this.recorder.ms ?? this.recorder.clock.ms
  }

  /** Call before and after every step of the race. */
  before(race: Race) {
    dealTrial(race)
  }
  update(race: Race, now: number) {
    const mark = this.recorder.update(race)
    if (mark >= 0 && this.ghost) {
      const d = this.recorder.marks[mark] - this.ghost.marks[mark]
      this.split = {
        text: signed(d),
        good: d <= 0,
        until: now + (mark % 4 === 3 ? 3600 : 2400),
      }
    }
    this.show(race)
  }
  show(race: Race) {
    const { seat, look } = this.ghost ?? { seat: 0 }
    const pose =
      this.tape &&
      ghostAt(this.tape, this.recorder.clock.ticks, seat, this.label)
    race.gpGhost = pose ? { ...pose, look } : undefined
  }

  finish() {
    const { recorder, records } = this
    const run = recorder.run(this.hash)
    if (!run)
      return {
        title: 'Run incomplete',
        detail: 'Try the three laps again.',
        html: '',
      }
    const lap = Math.min(...recorder.laps)
    const bestRun = !records?.run || run.ms < records.run.ms
    const bestLap = !records || lap < records.lap
    const limits = this.staff && medalTimes(this.staff.ms, this.skill)
    const medal = this.staff && medalFor(run.ms, this.staff.ms, this.skill)
    let saved = this.open
    if (this.open && (bestRun || bestLap))
      try {
        this.store!.setItem(
          place(this.key, this.skill),
          JSON.stringify({
            hash: this.hash,
            lap: Math.min(lap, records?.lap ?? Infinity),
            run: bestRun ? run : records!.run,
            medal: bestRun ? medal : records!.medal,
          } satisfies Save),
        )
      } catch {
        saved = false
      }
    const next = limits && limits[(medal ? MEDALS.indexOf(medal) : 3) - 1]
    const title = medal
      ? medalName[medal] + ' medal!'
      : bestRun && records?.run
        ? 'New best time!'
        : 'Three laps done'
    const laps = recorder.laps
    const html = `<div class="trial-card">
 <div class="trial-time">${disc(medal)}<div><strong>${clock(run.ms)}</strong><span>${
   records?.run
     ? bestRun
       ? 'Your best yet, by ' +
         ((records.run.ms - run.ms) / 1000).toFixed(2) +
         ' s'
       : 'Your best is ' + clock(records.run.ms)
     : 'Your first time here'
 }</span></div></div>
 <ol class="trial-laps">${laps
   .map(
     (t, i) =>
       `<li class="${t === lap ? 'best' : ''}"><span>Lap ${i + 1}</span><b>${clock(t)}</b></li>`,
   )
   .join('')}</ol>
 ${
   limits
     ? `<ul class="trial-medals">${MEDALS.map((m, i) => `<li class="${medal && MEDALS.indexOf(medal) <= i ? 'won' : ''}">${disc(m)}<b>${clock(limits[i])}</b></li>`).join('')}</ul>`
     : ''
 }
 <p>${
   !this.open
     ? 'Practice only. The kart was tuned, so this time is not kept.'
     : !saved
       ? 'This browser could not save the time.'
       : next
         ? ((run.ms - next) / 1000).toFixed(2) +
           ' s more for ' +
           medalName[MEDALS[limits!.indexOf(next)]].toLowerCase() +
           (bestRun ? '. Your ghost is ready for a rematch.' : '.')
         : bestRun
           ? 'Now race your own ghost.'
           : 'Top medal. Can you beat your own ghost?'
 }</p></div>`
    return { title, detail: clock(run.ms), html }
  }
}

/** The best run on a course card, with its medal. */
export function trialBadge(store: Store, key: string, skill: Skill) {
  const save = trialRecords(store, key, skill)
  return save?.run
    ? `<span class="trial-badge">${disc(save.medal)}${clock(save.run.ms)}</span>`
    : ''
}
