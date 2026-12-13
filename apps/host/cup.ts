import { randomId, colors, symbols } from '../../packages/contracts'
import type { Race } from '../../packages/sim'
import {
  champions,
  freezeHeat,
  HEATS,
  roster,
  standings,
  type CupCourse,
  type CupHeat,
  type Transfer,
} from '../../packages/sim/cup'
import { access, courseSchema, type Header, type SavedCup } from './cup-storage'

const driver = (seat: number) => 'P' + (seat + 1)

// A demo coordinator stays entirely in memory, even when a real tournament is
// waiting in this browser. Only the host can explicitly confirm returning seats.
export class CupHost {
  private saved: SavedCup | null = null
  private pending: CupHeat | null = null
  private running = false
  private busy = false
  private claims: Transfer[] = []
  constructor(private readonly demo = false) {}

  get active() {
    return !!this.saved
  }
  get seats() {
    return this.saved?.header.seats.slice() ?? []
  }
  get cpu() {
    return this.saved?.header.cpu.slice() ?? []
  }
  get steal() {
    return this.saved?.header.steal ?? false
  }
  get completed() {
    return this.saved?.rows.length ?? 0
  }
  get finished() {
    return this.completed === HEATS
  }
  get seed() {
    return this.saved?.header.seeds[this.completed] ?? 0
  }
  get label() {
    return this.finished
      ? 'Cup complete'
      : 'Heat ' + (this.completed + 1) + ' of ' + HEATS
  }
  get unsaved() {
    return !!this.pending
  }
  course(): CupCourse | null {
    return this.saved ? { ...this.saved.header.course } : null
  }
  private table() {
    return this.saved ? standings(this.saved.header, this.saved.rows) : []
  }
  total(seat: number) {
    return this.table().find((r) => r.seat === seat)?.total ?? 0
  }

  private async lock<T>(fn: () => Promise<T>) {
    if (this.busy) throw Error('Wait for the current tournament save.')
    this.busy = true
    try {
      return await fn()
    } finally {
      this.busy = false
    }
  }
  async load() {
    return this.lock(async () => {
      if (this.running || this.pending)
        throw Error('Finish or discard this heat before reloading.')
      if (!this.demo) this.saved = await access()
      return this.active
    })
  }
  async begin(
    seats: number[],
    course: unknown,
    steal = false,
    cpu: number[] = [],
  ) {
    return this.lock(async () => {
      if (this.finished)
        throw Error('This cup is complete. End it to start another.')
      if (this.running || this.pending)
        throw Error('Finish or discard the current heat first.')
      const fixed = roster(seats, cpu, this.demo)
      const info = courseSchema.safeParse(course)
      if (!info.success)
        throw Error('A verified tournament course and settings are required.')
      const previous = this.saved?.header ?? null
      if (previous) {
        if (
          String(previous.seats) !== String(fixed.seats) ||
          String(previous.cpu) !== String(fixed.cpu)
        )
          throw Error(
            'Restore the original players and CPU seats, or end this tournament.',
          )
        if (
          JSON.stringify(info.data) !== JSON.stringify(previous.course) ||
          steal !== previous.steal
        )
          throw Error(
            'This cup requires its original course version and settings.',
          )
      }
      const header: Header = {
        ...(previous ?? {
          version: 1,
          id: randomId(),
          ...fixed,
          steal,
          course: info.data,
          seeds: Array.from(crypto.getRandomValues(new Uint32Array(HEATS))),
          next: 0,
        }),
        attempt: randomId(),
      }
      if (!this.demo) await access({ previous, next: header })
      this.saved = { header, rows: this.saved?.rows ?? [] }
      this.claims = []
      this.running = true
      return this.seed
    })
  }
  // checkGifts calls this in deterministic tick/seat order, once per actual
  // successful theft. Unfunded first claims still use the driver's chance.
  readonly onSwap = (from: number, to: number) => {
    if (
      this.running &&
      !this.pending &&
      this.steal &&
      this.completed > 0 &&
      !this.claims.some((c) => c.to === to)
    )
      this.claims.push({ from, to })
  }

  async commit(race: Race) {
    return this.lock(async () => {
      if (!this.saved?.header.attempt || !this.running)
        throw Error('This heat is not open for scoring.')
      const { header, rows } = this.saved
      // Freeze once. A retry always saves this outcome even if the caller's
      // live kart objects have since been reused or the room disconnected.
      const result = (this.pending ??= freezeHeat(
        header,
        rows,
        race,
        header.attempt!,
        this.claims,
      ))
      const next = { ...header, next: header.next + 1, attempt: null }
      if (!this.demo) await access({ previous: header, next, result })
      this.saved = { header: next, rows: [...rows, result] }
      this.pending = null
      this.running = false
      this.claims = []
    })
  }
  interrupt() {
    if (this.busy || this.pending) return
    this.running = false
    this.claims = []
  }
  async end() {
    return this.lock(async () => {
      if (this.saved && !this.demo)
        await access({ previous: this.saved.header, next: null })
      this.saved = null
      this.pending = null
      this.claims = []
      this.running = false
    })
  }

  snapshot() {
    return structuredClone({
      demonstration: this.demo,
      tournament: this.saved?.header ?? null,
      heats: this.saved?.rows ?? [],
      standings: this.table(),
      unsavedHeat: this.pending,
    })
  }
  export() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(this.snapshot(), null, 2)], {
        type: 'application/json',
      }),
    )
    a.download =
      'family-kart-cup-' +
      (this.saved?.header.id.slice(0, 8) ?? 'export') +
      '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  get title() {
    if (this.pending) return 'Save interrupted'
    if (!this.completed) return this.label
    if (!this.finished) return 'Heat ' + this.completed + ' results'
    const winners = champions(this.table())
    return winners.length > 1
      ? 'Shared champions!'
      : driver(winners[0]) + ' wins the cup!'
  }
  html() {
    if (!this.saved) return ''
    const rows = this.table().sort(
      (a, b) => b.total - a.total || a.seat - b.seat,
    )
    const latest = this.saved.rows.at(-1)
    const lead = rows[0].total
    const remaining = HEATS - this.completed
    const moves = latest?.transfers
      .map((t) => driver(t.from) + ' → ' + driver(t.to))
      .join(' · ')
    const foot = this.finished
      ? 'Champion' +
        (rows[1]?.total === lead ? 's' : '') +
        ' · ' +
        champions(rows).map(driver).join(' & ')
      : remaining + ' heat' + (remaining === 1 ? '' : 's') + ' left'
    return (
      `<table aria-label="Tournament standings" style="width:100%;font-size:max(15px,2.7vh);font-variant-numeric:tabular-nums;border-spacing:0 0.7vh">
      <thead style="color:#bcd4ff;font-size:.85em"><tr><th scope="col">Driver</th><th scope="col">Place</th><th scope="col">Earned</th>${this.steal ? '<th scope="col">Swap</th>' : ''}<th scope="col">Total</th></tr></thead><tbody>` +
      rows
        .map(
          (
            r,
          ) => `<tr style="background:${r.total === lead ? '#264779' : '#182e56'}">
      <th scope="row" style="padding:.65vh"><span style="color:${colors[r.seat]}">${symbols[r.seat]}</span> ${driver(r.seat)}${this.cpu.includes(r.seat) ? ' CPU' : ''}</th>
      <td>${!latest ? '—' : r.place === null ? 'DNF' : ['1st', '2nd', '3rd', '4th'][r.place - 1]}</td>
      <td>+${r.earned}</td>${
        this.steal
          ? '<td>' +
            [r.received ? '+1' : '', r.sent ? '−' + r.sent : '']
              .filter(Boolean)
              .join(' ')
              .concat(!r.received && !r.sent ? '—' : '') +
            '</td>'
          : ''
      }
      <td style="color:#ffdf66;font-weight:900;font-size:1.2em">${r.total}</td></tr>`,
        )
        .join('') +
      '</tbody></table>' +
      (moves ? '<p>1 point each · ' + moves + '</p>' : '') +
      '<p>' +
      (this.pending ? 'Saved totals only · Retry to record this heat' : foot) +
      '</p>'
    )
  }
}
