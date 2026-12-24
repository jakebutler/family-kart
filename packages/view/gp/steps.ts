/**
 * Long work in small steps, so that phones are answered and buttons react while
 * a course is built. Each `yield` names the step that was just done.
 */
export type Steps<T> = Generator<string, T>
export type Run = (work: Steps<void>) => void

/** Does all of it at once. */
export function rush<T>(work: Steps<T>): T {
  for (;;) {
    const step = work.next()
    if (step.done) return step.value
  }
}

/** For classes whose constructor hands its long work to a `Run`. */
export function* patiently<T>(make: (run: Run) => T): Steps<T> {
  let work: Steps<void> | undefined
  const made = make((w) => (work = w))
  if (work) yield* work
  return made
}

/** Lets the browser do everything else that waits. Works in a hidden tab too. */
export function breathe() {
  return new Promise<void>((done) => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      done()
    }
    port2.postMessage(0)
  })
}

/** Milliseconds of work between two breaths. */
const SLICE = 12

/** The longest steps of the last stroll, for whoever wants to cut them up. */
export const longest: { name: string; ms: number }[] = []
/** All milliseconds since the page was opened, by the name of the step. */
export const spent = new Map<string, number>()

/**
 * Whether somebody still wants it. If anything else may be drawn during the
 * breaths, `leave` and `enter` put the work away and take it up again.
 */
export type Alive = (() => boolean) & { leave?(): void; enter?(): void }

/** Does it bit by bit. Throws once `alive` says that nobody wants it any more. */
export async function stroll<T>(
  work: Steps<T>,
  alive: Alive = () => true,
): Promise<T> {
  longest.length = 0
  let from = performance.now()
  let last = from
  for (;;) {
    const step = work.next()
    if (step.done) return step.value
    const now = performance.now()
    spent.set(step.value, (spent.get(step.value) ?? 0) + now - last)
    if (now - last > SLICE) longest.push({ name: step.value, ms: now - last })
    if (now - from > SLICE) {
      alive.leave?.()
      await breathe()
      if (!alive()) throw Error('No longer wanted')
      alive.enter?.()
      from = performance.now()
    }
    last = performance.now()
  }
}
