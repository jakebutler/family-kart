// The record is a render-only sample of a local run. A ghost never enters
// the physics, input, rank, item, spectator or scoring lists.
import { z } from 'zod'
import { HZ, LENGTH, clock, type Race } from '../../packages/sim'
const stride = 6
const format = z.object({
  ms: z.number().int().positive().max(1_000_000),
  seat: z.number().int().min(0).max(3),
  samples: z
    .array(
      z.tuple([
        z.number().min(-5).max(6001),
        z.number().min(-5).max(5),
        z.number().min(-1).max(1),
      ]),
    )
    .min(2)
    .max(10002),
})
type Best = z.infer<typeof format>
export class Trial {
  private samples: Best['samples'] = []
  private previous?: Best
  private key: string
  constructor(
    public id: string,
    private storage: Pick<Storage, 'getItem' | 'setItem'> | null,
  ) {
    this.key = 'family-kart:time-trial:1:' + id
    try {
      const data = format.safeParse(
        JSON.parse(storage?.getItem(this.key) ?? 'null'),
      )
      if (
        data.success &&
        Math.abs(
          Math.ceil((data.data.ms * HZ) / 1000 / stride) +
            1 -
            data.data.samples.length,
        ) <= 1
      )
        this.previous = data.data
    } catch {}
  }
  get best() {
    return this.previous?.ms
  }
  update(r: Race) {
    const k = r.karts[0]
    if (!k || r.karts.length !== 1 || r.battle) return
    if (r.tick % stride === 0 || k.finish !== null) {
      this.samples.push([+k.s.toFixed(2), +k.x.toFixed(2), +k.turn.toFixed(2)])
    }
    const best = this.previous
    if (!best) return
    const frame = r.tick / stride
    const t = Math.floor(frame),
      a = best.samples[t],
      b = best.samples[t + 1]
    if (!a || !b || (r.tick * 1000) / HZ >= best.ms) {
      delete r.ghost
      return
    }
    const blend = (i: number) => a[i] + (b[i] - a[i]) * (frame - t)
    r.ghost = {
      seat: best.seat,
      s: Math.min(LENGTH, blend(0)),
      x: blend(1),
      turn: blend(2),
      ms: best.ms,
    }
  }
  finish(r: Race) {
    const k = r.karts[0]
    if (
      !k ||
      k.finish === null ||
      k.retired ||
      r.karts.length !== 1 ||
      r.battle
    )
      return { title: 'Run incomplete', detail: 'Try the lap again' }
    const ms = k.finish
    if (this.best !== undefined && ms >= this.best)
      return {
        title: ms === this.best ? 'Matched the record!' : 'Lap complete',
        detail:
          'Family best ' +
          clock(this.best) +
          ' · +' +
          ((ms - this.best) / 1000).toFixed(3) +
          ' s',
      }
    try {
      if (!this.storage) throw Error('Storage unavailable')
      const data = format.parse({ ms, seat: k.seat, samples: this.samples })
      this.storage.setItem(this.key, JSON.stringify(data))
    } catch {
      return {
        title: 'Lap complete',
        detail: 'Browser storage unavailable · Record unsaved',
      }
    }
    return {
      title: this.best ? 'New family record!' : 'First family record!',
      detail:
        (this.best
          ? 'Faster by ' + ((this.best - ms) / 1000).toFixed(3) + ' s'
          : 'Best lap saved') + ' · Chase the ghost next time',
    }
  }
}
