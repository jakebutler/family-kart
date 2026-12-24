import type { Beat } from './figure'

/** Something on a spring. It is stepped by the race's clock. */
export class Swing {
  at = 0
  private speed = 0
  /** `pull` is how hard it goes home, and `drag` how soon it stops swinging. */
  constructor(
    private pull = 0.05,
    private drag = 0.13,
  ) {}
  step(goal: number, b: Beat) {
    if (b.fresh) {
      this.at = goal
      this.speed = 0
      return this.at
    }
    for (let i = 0; i < b.steps; i++) {
      this.speed += (goal - this.at) * this.pull - this.speed * this.drag
      this.at += this.speed
    }
    return this.at
  }
}
