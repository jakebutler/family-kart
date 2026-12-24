// Suitcases of every kind.
import { type Bag, KIND } from '../../mesh'

/** A suitcase, trunk, crate or something worse. Stands on y = 0. */
export function luggage(b: Bag, far: boolean, kind: number, size = 1) {
  const tones = [
    '#e5382f',
    '#1fa7a0',
    '#ff8b3d',
    '#2f7fd0',
    '#ef7fb2',
    '#ffc42e',
    '#7a55c4',
    '#6fbf52',
  ]
  const c = tones[kind % tones.length]
  const s = size
  const look = kind % 6
  if (look === 0 || look === 3) {
    // A shell case with ribs, on wheels.
    b.box(c, 0, 0.95 * s, 0, 1.3 * s, 1.7 * s, 0.7 * s)
    if (far) return
    for (const x of [-0.4, 0.4])
      b.box('#fff3dc', x * s, 0.95 * s, 0, 0.12 * s, 1.74 * s, 0.8 * s)
    b.box('#20262f', 0, 0.95 * s, 0, 1.36 * s, 0.1 * s, 0.76 * s)
    // Where it has been, on the back.
    for (const [x, y, t] of [
      [0.02, 1.4, 0.3],
      [-0.16, 0.5, -0.2],
    ])
      b.box(
        tones[(kind + 3) % 8],
        x * s,
        y * s,
        -0.38 * s,
        0.42 * s,
        0.42 * s,
        0.06 * s,
        { z: t },
      )
    b.box('#20262f', 0, 1.98 * s, 0, 0.7 * s, 0.1 * s, 0.1 * s)
    for (const x of [-0.3, 0.3])
      b.box('#20262f', x * s, 1.88 * s, 0, 0.08 * s, 0.26 * s, 0.08 * s)
    b.box('#fff3dc', 0.3 * s, 1.2 * s, 0.38 * s, 0.4 * s, 0.4 * s, 0.06 * s)
  } else if (look === 1) {
    // A leather case with straps and stickers from everywhere.
    b.box('#a8623a', 0, 0.62 * s, 0, 1.9 * s, 1.2 * s, 0.66 * s)
    if (far) return
    for (const x of [-0.6, 0.6])
      b.box('#6e3b24', x * s, 0.62 * s, 0, 0.18 * s, 1.24 * s, 0.72 * s)
    b.box('#6e3b24', 0, 1.32 * s, 0, 0.6 * s, 0.14 * s, 0.14 * s)
    b.box(c, -0.1 * s, 0.7 * s, 0.35 * s, 0.4 * s, 0.4 * s, 0.05 * s, {
      z: 0.3,
    })
    b.box('#ffd24a', 0.26 * s, 0.4 * s, 0.35 * s, 0.34 * s, 0.24 * s, 0.05 * s)
  } else if (look === 2) {
    // A surfboard in no bag at all.
    b.tube(c, 0, 0.1 * s, 0, 0.12 * s, 0, 1.5 * s, 0, 0.44 * s, far ? 5 : 8)
    b.tube(
      '#fff3dc',
      0,
      1.5 * s,
      0,
      0.44 * s,
      0,
      3 * s,
      0,
      0.06 * s,
      far ? 5 : 8,
    )
  } else if (look === 4) {
    // A crate that says which way is up. It is the other way up.
    b.kind = KIND.wood
    b.box('#c99554', 0, 0.75 * s, 0, 1.5 * s, 1.5 * s, 1.2 * s)
    b.box('#8f5a33', 0, 0.75 * s, 0.6 * s, 1.5 * s, 0.2 * s, 0.1 * s)
    b.kind = KIND.plain
  } else {
    // A guitar in its case.
    b.lump('#2b3145', 0, 0.6 * s, 0, 0.7 * s, 0.6 * s, 0.26 * s, 3, far ? 0 : 1)
    b.box('#2b3145', 0, 1.6 * s, 0, 0.3 * s, 1.4 * s, 0.26 * s)
    if (!far)
      b.box(c, 0, 0.7 * s, 0.24 * s, 0.4 * s, 0.4 * s, 0.1 * s, { z: 0.6 })
  }
}
