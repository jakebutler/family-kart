// The room under the tree behind the title, the lobby and the choices. The rest
// of the page only says who is there and which picture it wants.
import { el } from '../../packages/contracts'
import type { Showroom, ShotName } from '../../packages/view/show'

export type Guest = {
  /** The look of whoever sits there, or -1 while the present is still shut. */
  look: number
  ready: boolean
}

export class Front {
  private room: Showroom | null = null
  private guests: Guest[] = []
  private want: ShotName = 'title'
  private on = false
  /** Somebody has just jumped out of a box. */
  arrived: (seat: number) => void = () => {}
  /** Somebody has chosen another driver. */
  swapped: (seat: number) => void = () => {}
  private looks: number[] = []

  async open(holiday: boolean) {
    const { Showroom } = await import('../../packages/view/show')
    try {
      // The letters on the books are painted once.
      await document.fonts.load("900 40px 'Grandstander'")
    } catch {
      // They look plainer then.
    }
    try {
      this.room = await Showroom.open(el<HTMLCanvasElement>('room'), holiday)
    } catch (e) {
      // Nothing can be driven then either. The menus say so when it matters.
      console.warn(e)
      return
    }
    this.room.go(this.want, true)
    this.tell()
    this.on = true
    requestAnimationFrame(this.frame)
  }

  get ready() {
    return !!this.room
  }

  private frame = (now: number) => {
    if (!this.on) return
    requestAnimationFrame(this.frame)
    if (document.hidden) return
    if (this.room?.frame(now)) this.place()
  }

  private tell() {
    const world = this.room?.world
    if (!world) return
    this.guests.forEach(({ look, ready }, i) => {
      const before = this.looks[i] ?? -1
      this.looks[i] = look
      if (world.invite(i, look)) this.arrived(i)
      else if (before >= 0 && look >= 0 && before !== look) this.swapped(i)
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
    this.on = false
    this.room?.rest()
  }

  wake() {
    if (this.on || !this.room) return
    this.on = true
    this.room.wake()
    requestAnimationFrame(this.frame)
  }
}
