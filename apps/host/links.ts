import { canLink, Line, type Signal } from '../shared/direct'

/** The TV's end of the direct lines, one for each phone: see direct.ts. */
export class Links {
  private lines = new Map<number, Line>()
  private made = 0

  constructor(
    private tell: (seat: number, signal: Signal) => void,
    private hear: (seat: number, data: unknown) => void,
  ) {}

  /** Asks the phone in this seat for a line of its own. */
  async open(seat: number, gen: string) {
    this.close(seat)
    if (!canLink()) return
    try {
      const line = new Line(gen, ++this.made, (data) => this.hear(seat, data))
      this.lines.set(seat, line)
      const signal = await line.offer()
      if (this.lines.get(seat) === line) this.tell(seat, signal)
    } catch {
      this.close(seat)
    }
  }

  answer(seat: number, id: number, sdp: string) {
    const line = this.lines.get(seat)
    if (line?.id === id) void line.accept(sdp).catch(() => this.close(seat))
  }

  live(seat: number) {
    return !!this.lines.get(seat)?.lively
  }

  send(seat: number, data: unknown) {
    return this.live(seat) && this.lines.get(seat)!.send(data)
  }

  close(seat: number) {
    this.lines.get(seat)?.close()
    this.lines.delete(seat)
  }
}
