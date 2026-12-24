// The room under the tree behind the title, the lobby and the choices. The rest
// of the page only says who is there and which picture it wants.
import { el } from '../../packages/contracts'
import type { Showroom, ShotName } from '../../packages/view/show'

export type Guest = {
  /** The look of whoever sits there, or -1 while the present is still shut. */
  look: number
  ready: boolean
}

/** A replay needs the graphics chip for itself. */
const busyElsewhere = () =>
  document.documentElement.classList.contains('replaying')

/** What the show can ask of the room at the end of a cup. */
export type Gala = {
  /** Third, second or first place drops onto its step. */
  reveal: (place: number) => void
  cheer: (seat: number) => void
  end: () => void
}

export class Front {
  private room: Showroom | null = null
  private guests: Guest[] = []
  private want: ShotName = 'title'
  private on = false
  private resting = false
  /** Somebody drove off before it was built, so it is not there yet. */
  private dropped = false
  /** Since when somebody waits for the graphics chip. 0 if nobody does. */
  private hurried = 0
  private holiday = false
  /** Somebody has just jumped out of a box. */
  arrived: (seat: number) => void = () => {}
  /** Somebody has chosen another driver. */
  swapped: (seat: number) => void = () => {}
  private looks: number[] = []

  /** Resolves once the room is built, or will never be. */
  built: Promise<void> = Promise.resolve()

  /** Builds it. A slow computer shows the code to scan before this is done. */
  open(holiday: boolean, patience: number) {
    this.holiday = holiday
    this.built = this.build(holiday)
    return Promise.race([
      this.built,
      new Promise<void>((done) => setTimeout(done, patience)),
    ])
  }

  private async build(holiday: boolean) {
    this.dropped = false
    const { Showroom } = await import('../../packages/view/show')
    try {
      // The letters on the books are painted once.
      await document.fonts.load("900 40px 'Grandstander'")
    } catch {
      // They look plainer then.
    }
    try {
      // A race does not wait for a room that nobody looks at, unless there is
      // little left to do.
      this.room = await Showroom.open(
        el<HTMLCanvasElement>('room'),
        holiday,
        (half) =>
          !this.hurried || (half && performance.now() - this.hurried < 3500),
      )
    } catch (e) {
      this.dropped = this.hurried > 0
      if (this.dropped) return
      // Nothing can be driven then either. The menus say so when it matters.
      console.warn(e)
      return
    }
    this.room.go(this.want, true)
    // Whoever is here has long been here if this is after a race.
    this.tell(this.resting)
    this.on = false
    if (this.resting) this.room.rest()
    else this.wake()
  }

  get ready() {
    return !!this.room
  }

  private frame = (now: number) => {
    if (!this.on) return
    requestAnimationFrame(this.frame)
    if (document.hidden || busyElsewhere()) return
    if (!this.room?.frame(now)) return
    this.place()
    el('room').classList.add('lit')
  }

  private tell(quietly = false) {
    const world = this.room?.world
    if (!world) return
    this.guests.forEach(({ look, ready }, i) => {
      const before = this.looks[i] ?? -1
      this.looks[i] = look
      const came = world.invite(i, look)
      if (came) {
        if (!quietly) this.arrived(i)
      } else if (before >= 0 && look >= 0 && before !== look) this.swapped(i)
      world.ready(i, ready)
    })
  }

  /** Who is here. A new one bursts out of a present. */
  seat(guests: Guest[]) {
    this.guests = guests
    this.tell()
  }

  /** Somebody turns the wheel on the phone: -1 to 1. */
  steer(seat: number, by: number) {
    this.room?.world.steer(seat, by)
  }

  /** Somebody honks. */
  hop(seat: number) {
    this.room?.world.hop(seat)
  }

  go(shot: ShotName) {
    this.want = shot
    this.room?.go(shot)
  }

  /**
   * The steps in the room, or null where there is none. Nobody but the last
   * one stands there before they are revealed, unless it runs `alone`. `lean`
   * moves the picture aside, as a share of its width.
   */
  gala(
    table: { seat: number; place: number }[],
    { alone = false, lean = 0 } = {},
  ): Gala | null {
    const { room } = this
    if (!room) return null
    this.wake()
    room.lean = lean
    room.prize(table, alone)
    return {
      reveal: (place) => room.reveal(place),
      cheer: (seat) => room.world.cheer(seat),
      end: () => {
        room.lean = 0
        room.prize(null)
        this.tell()
        room.go(this.want, true)
      },
    }
  }

  /** Name plates follow the turntables. */
  private place() {
    for (let i = 0; i < 4; i++) {
      const plate = document.getElementById('seat' + i)
      if (!plate) return
      const { x, y } = this.room!.spot(i)
      plate.style.setProperty('--x', x.toFixed(4))
      plate.style.setProperty('--y', y.toFixed(4))
    }
  }

  /** A race needs the graphics chip for itself. */
  rest() {
    this.resting = true
    this.on = false
    if (this.room) this.room.rest()
    else this.hurried ||= performance.now()
  }

  /**
   * The race is over. If the room had to make way for it, it is built now, in
   * the breaths of the picture. Resolves when it is there or will never be.
   */
  mend() {
    this.hurried = 0
    if (this.dropped) void this.open(this.holiday, 0)
    return this.built
  }

  wake() {
    this.resting = false
    void this.mend()
    if (this.on || !this.room) return
    this.on = true
    this.room.wake()
    requestAnimationFrame(this.frame)
  }
}
