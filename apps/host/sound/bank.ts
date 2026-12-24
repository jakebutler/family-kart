import { type Id, type Recording, render } from './render'

/** How many recordings the studio may have in hand. */
const AHEAD = 2

/** Echoes must have exactly the rate of the audio context they are used in. */
const fussy = (id: Id) => id.startsWith('clap/')

/**
 * Keeps the recordings of one audio context. Ask for one with `get`: if it is
 * not there yet, it is made next. Everything else is made in quiet moments.
 * It can begin before there is a context, which has to wait for a touch.
 */
export class Bank {
  private shelf = new Map<Id, AudioBuffer>()
  private queue: Id[] = []
  private busy = new Set<Id>()
  private waiting: { ids: Set<Id>; done: () => void }[] = []
  private studio: Worker | undefined
  private closed = false
  private ctx: BaseAudioContext | undefined
  constructor(ctx?: BaseAudioContext, studio = true) {
    this.ctx = ctx
    if (studio)
      try {
        this.studio = new Worker(new URL('./worker.ts', import.meta.url), {
          type: 'module',
        })
        this.studio.onmessage = ({ data }) => {
          this.store(data.id, data)
          this.next()
        }
        // Without a studio the page makes its sounds itself, one at a time.
        this.studio.onerror = () => {
          this.studio = undefined
          this.queue.unshift(...this.busy)
          this.busy.clear()
          this.next()
        }
      } catch {}
  }

  /** From now on it records for this context. */
  open(ctx: BaseAudioContext) {
    this.ctx = ctx
    this.next()
  }

  get(id: Id) {
    const found = this.shelf.get(id)
    if (!found) this.want([id], true)
    return found
  }
  has(id: Id) {
    return this.shelf.has(id)
  }
  /** Asks for recordings. Urgent ones go to the front. */
  want(ids: readonly Id[], urgent = false) {
    const fresh = ids.filter((id) => !this.shelf.has(id) && !this.busy.has(id))
    if (!fresh.length) return
    if (urgent) {
      const first = new Set(fresh)
      this.queue = [...fresh, ...this.queue.filter((id) => !first.has(id))]
    } else {
      const old = new Set(this.queue)
      this.queue.push(...fresh.filter((id) => !old.has(id)))
    }
    this.next()
  }
  /** Resolves when all of these are there. */
  ready(ids: readonly Id[]) {
    const missing = new Set(ids.filter((id) => !this.shelf.has(id)))
    if (!missing.size) return Promise.resolve()
    this.want([...missing], true)
    return new Promise<void>((done) =>
      this.waiting.push({ ids: missing, done }),
    )
  }
  /** Throws away what nobody will need soon. */
  keep(wanted: (id: Id) => boolean) {
    for (const id of this.shelf.keys()) if (!wanted(id)) this.shelf.delete(id)
    this.queue = this.queue.filter(wanted)
  }
  /** What is still to be recorded. */
  get wanted(): readonly Id[] {
    return [...this.busy, ...this.queue]
  }
  get size() {
    let bytes = 0
    for (const b of this.shelf.values())
      bytes += b.length * b.numberOfChannels * 4
    return { recordings: this.shelf.size, bytes, queued: this.queue.length }
  }
  close() {
    this.closed = true
    this.studio?.terminate()
    this.shelf.clear()
    this.queue = []
  }

  private store(id: Id, { channels, rate }: Recording) {
    this.busy.delete(id)
    if (this.closed) return
    const [numberOfChannels, { length }] = [channels.length, channels[0]]
    const buffer = this.ctx
      ? this.ctx.createBuffer(numberOfChannels, length, rate)
      : new AudioBuffer({ numberOfChannels, length, sampleRate: rate })
    channels.forEach((c, i) =>
      buffer.copyToChannel(c as Float32Array<ArrayBuffer>, i),
    )
    this.shelf.set(id, buffer)
    for (const w of this.waiting) if (w.ids.delete(id) && !w.ids.size) w.done()
    this.waiting = this.waiting.filter((w) => w.ids.size)
  }
  /** The next one that can be made now. */
  private take() {
    const i = this.ctx ? 0 : this.queue.findIndex((id) => !fussy(id))
    return i < 0 ? undefined : this.queue.splice(i, 1)[0]
  }
  private timer = false
  private next() {
    if (this.closed) return
    const rate = this.ctx?.sampleRate ?? 48000
    if (this.studio) {
      while (this.busy.size < AHEAD) {
        const id = this.take()
        if (!id) return
        this.busy.add(id)
        this.studio.postMessage({ id, rate })
      }
      return
    }
    // Without a studio nothing is made until somebody wants to hear it.
    if (this.timer || !this.queue.length || !this.ctx) return
    this.timer = true
    setTimeout(() => {
      this.timer = false
      const id = this.take()
      if (id) this.store(id, render(id, rate))
      this.next()
    }, 8)
  }
}
