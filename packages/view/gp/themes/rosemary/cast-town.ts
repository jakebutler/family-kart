import type * as T from 'three'
import { chain, type Triple } from '../../../cast/clay'
import type { Role } from '../../cast'
import {
  abs,
  boing,
  brass,
  clamp,
  cloth,
  cos,
  eyes,
  fuzz,
  gaze,
  get,
  glow,
  knit,
  latex,
  letters,
  limb,
  MAT,
  max,
  min,
  mix,
  model,
  named,
  paint,
  PI,
  rubber,
  sin,
  sway,
  wire,
} from './critter'
import { gopher, TEAM } from './sports'

/** What moves on Rosemary Row, and the mascot of the big match. */

const RED = '#e0243a'

// --------------------------------------------------- the man made of nothing

const TUBE: Triple[] = [0, 1, 2, 3, 4, 5, 6].map((k) => [0, k * 0.92, 0])

/** An inflatable Santa, 7 metres of enthusiasm on a fan. */
const tubeman = model(1.12, (root) => {
  limb(root, 0, 0, 0, (c) => {
    paint(c).soft('#20242e', 0, 0.42, 0, 1.7, 0.6, 1.7, 0.12)
    paint(c).soft('#ffc02e', 0, 0.72, 0, 1.78, 0.14, 1.78, 0.06)
    for (const s of [-1, 1])
      for (const z of [-1, 1]) {
        rubber(c).disc('#16181e', s * 0.86, 0.2, z * 0.6, 0.2, 0.14, 'x', 0.03)
        brass(c).disc('#d5d8e0', s * 0.94, 0.2, z * 0.6, 0.09, 0.03, 'x')
      }
    for (const z of [-0.86, 0.86])
      for (let k = 1; k < 5; k++)
        brass(c).hoop('#d5d8e0', 0, 0.42, z, k * 0.06, 0.012, { x: PI / 2 })
    // The extension lead goes to a house that has not been asked.
    wire(rubber(c), '#ff8a1c', 0.035, [
      [0, 0.3, 0.9],
      [0.5, 0.06, 1.5],
      [-0.4, 0.05, 2.1],
      [0.6, 0.05, 2.8],
    ])
  })
  const man = chain(
    root,
    [0, 0.76, 0],
    TUBE,
    (c) => {
      const p = latex(c)
      const R = 0.62
      p.skin(
        (u) => {
          const y = u * 5.52
          if (y < 0.2) return '#ffffff'
          if (y > 1.75 && y < 2.05) return '#23252e'
          return '#f0263c'
        },
        [
          [0, 0, 0, R * 0.9],
          [0, 0.16, 0, R * 1.02],
          [0, 0.34, 0, R * 0.94],
          [0, 1.7, 0, R],
          [0, 1.9, 0, R * 0.9],
          [0, 2.1, 0, R],
          [0, 3.6, 0, R * 1.02],
          [0, 4.2, 0, R * 0.92],
        ],
        { steps: 40, sides: 28, open: true },
      )
      brass(c).soft('#ffd24a', 0, 1.9, -0.62, 0.36, 0.3, 0.07, 0.05)
      paint(c).soft('#23252e', 0, 1.9, -0.65, 0.2, 0.15, 0.05, 0.02)
      for (const y of [2.5, 3, 3.5])
        paint(c).ball('#ffffff', 0, y, -0.64, 0.09, 0.09, 0.05)
      p.skin(
        '#ffffff',
        [
          [0, 4.02, 0, 0.66],
          [0, 4.16, 0, 0.73],
          [0, 4.3, 0, 0.66],
        ],
        { steps: 8, sides: 28 },
      )
      // The face, all cheeks and beard.
      p.skin(
        '#ffc9a4',
        [
          [0, 4.2, 0, 0.6],
          [0, 4.6, 0, 0.64],
          [0, 5.1, 0, 0.62],
          [0, 5.35, 0, 0.58],
        ],
        { steps: 12, sides: 28 },
      )
      p.ball('#ffffff', 0, 4.42, -0.3, 0.62, 0.42, 0.52)
      p.ball('#ffffff', 0, 4.12, -0.5, 0.36, 0.3, 0.26)
      c.both((q) => {
        latex(q).ball('#ff8f8f', 0.34, 4.8, -0.5, 0.15, 0.13, 0.1)
        latex(q).ball('#ffffff', 0.2, 4.66, -0.68, 0.24, 0.1, 0.12, {
          z: -0.25,
        })
        paint(q).ball('#ffffff', 0.2, 5.05, -0.55, 0.16, 0.2, 0.1)
        paint(q).ball('#1d1a24', 0.19, 5.03, -0.64, 0.075, 0.1, 0.04)
      })
      latex(c).ball('#ff7a6b', 0, 4.82, -0.7, 0.14)
      p.skin(
        '#ffffff',
        [
          [0, 5.22, 0, 0.66],
          [0, 5.34, 0, 0.72],
          [0, 5.48, 0, 0.66],
        ],
        { steps: 8, sides: 28 },
      )
      p.skin(
        '#f0263c',
        [
          [0, 5.42, 0, 0.6],
          [0, 5.72, 0, 0.5],
          [0.06, 6.1, 0, 0.32],
          [0.26, 6.42, 0, 0.17],
          [0.46, 6.44, 0, 0.09],
        ],
        { steps: 16, sides: 22 },
      )
      p.ball('#ffffff', 0.56, 6.4, 0, 0.2)
    },
    0.5,
  )
  man.forEach((j, i) => named(j, `t${i}`))
  for (const s of [1, -1]) {
    const line: Triple[] = [0, 1, 2, 3].map((k) => [s * k * 0.7, k * 0.12, 0])
    const arm = chain(
      man[3],
      [s * 0.5, 0.75, 0],
      line,
      (c) => {
        latex(c).skin(
          (u) => (u > 0.86 ? '#ffffff' : '#f0263c'),
          [
            [-s * 0.15, 0, 0, 0.27],
            [s * 0.7, 0.12, 0, 0.25],
            [s * 1.4, 0.24, 0, 0.23],
            [s * 1.95, 0.34, 0, 0.25],
          ],
          { steps: 20, sides: 16, across: [0, 0, 1], open: true },
        )
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * PI * 2
          latex(c).skin(k % 2 ? '#2fae66' : '#ffffff', [
            [s * 1.9, 0.34 + sin(a) * 0.2, cos(a) * 0.2, 0.07, 0.015],
            [s * 2.3, 0.4 + sin(a) * 0.32, cos(a) * 0.3, 0.075, 0.012],
            [s * 2.62, 0.38 + sin(a) * 0.42, cos(a) * 0.4, 0.03, 0.01],
          ])
        }
      },
      0.5,
    )
    arm.forEach((j, i) => named(j, `a${s}${i}`))
  }
})

/** Air goes up him in waves, and now and then it does not. */
function flap(o: T.Object3D, t: number, seed = 0) {
  const sag = max(0, sin(t * 1.1 + seed) - 0.62) * 2.4
  for (let i = 0; i < 6; i++) {
    const g = get(o, `t${i}`)
    const u = i / 5
    g.rotation.z =
      (0.1 + 0.22 * u) * sin(t * 7.2 - i * 1.15 + seed) +
      0.12 * sway(t * 1.4, seed + 1)
    g.rotation.x =
      (0.06 + 0.18 * u) * cos(t * 5.3 - i * 0.9 + seed) +
      (i === 2 ? sag * 1.2 : 0) +
      (i === 4 ? -sag * 0.5 : 0)
  }
  for (const s of [1, -1])
    for (let k = 0; k < 3; k++)
      get(o, `a${s}${k}`).rotation.set(
        0.4 * sin(t * 8 + k * 1.3 + s),
        0,
        s * (0.5 * sin(t * 9.4 - k * 1.2 + s * 1.7 + seed) + (k ? 0.1 : 0.35)),
      )
}

// ---------------------------------------------------------- garbage day

const HULL = '#1f7a4f'

/** Nine metres of lorry, dressed as a reindeer by the crew. */
const garbage = model(2.6, (root) => {
  const chassis = named(limb(root, 0, 0, 0), 'cab')
  limb(chassis, 0, 0, 0, (c) => {
    paint(c).soft('#23262f', 0, 0.36, 0.1, 0.9, 0.16, 3.2, 0.04)
    // The cab.
    const p = paint(c, 0.15)
    p.soft('#fbf7ee', 0, 0.78, -1.28, 1.22, 0.72, 0.78, 0.1)
    p.soft(
      '#fbf7ee',
      0,
      1.25,
      -1.24,
      1.16,
      0.42,
      0.7,
      0.11,
      undefined,
      [0.94, 0.88],
    )
    p.soft(RED, 0, 0.62, -1.29, 1.24, 0.12, 0.79, 0.03)
    c.as(MAT.glass, 0.95).soft(
      '#26313f',
      0,
      1.2,
      -1.585,
      1.0,
      0.36,
      0.05,
      0.03,
      { x: 0.1 },
    )
    for (const s of [-1, 1]) {
      c.as(MAT.glass, 0.95).soft(
        '#26313f',
        s * 0.585,
        1.2,
        -1.24,
        0.03,
        0.32,
        0.46,
        0.03,
      )
      paint(c).soft('#23262f', s * 0.72, 1.18, -1.62, 0.14, 0.3, 0.05, 0.03)
      glow(c, 0.7).ball('#fff2c4', s * 0.46, 0.56, -1.66, 0.1, 0.1, 0.05)
      brass(c).hoop('#e8ebf0', s * 0.46, 0.56, -1.68, 0.1, 0.02, { x: PI / 2 })
      paint(c).soft('#ffb91f', s * 0.52, 0.42, -1.67, 0.12, 0.05, 0.04, 0.02)
    }
    for (let k = 0; k < 4; k++)
      brass(c).soft(
        '#d5d8e0',
        0,
        0.68 + k * 0.07,
        -1.68,
        0.56,
        0.035,
        0.04,
        0.012,
      )
    brass(c).soft('#d5d8e0', 0, 0.3, -1.68, 1.2, 0.14, 0.12, 0.04)
    // The body, with ribs, and stripes behind.
    p.soft(HULL, 0, 1.02, 0.42, 1.28, 1.2, 2.5, 0.14)
    for (let k = 0; k < 6; k++)
      p.soft('#2a9464', 0, 1.02, -0.62 + k * 0.4, 1.33, 1.16, 0.07, 0.03)
    for (let k = 0; k < 7; k++)
      paint(c).soft(
        k % 2 ? '#ffffff' : RED,
        -0.54 + k * 0.18,
        0.5,
        1.7,
        0.17,
        0.16,
        0.05,
        0.01,
        { z: 0.35 },
      )
    for (const s of [-1, 1]) {
      paint(c).soft('#fbf7ee', s * 0.655, 1.1, 0.38, 0.03, 0.62, 1.86, 0.06)
      const w = paint(c).at(s * 0.68, 0.9, 0.38, { y: (s * PI) / 2 })
      letters(w.at(0, 0.23, 0), RED, 'TRASH', 0.24, 0.03)
      letters(w.at(0, -0.07, 0), HULL, 'TALK', 0.24, 0.03)
      paint(c).soft('#23262f', s * 0.52, 0.44, 0.35, 0.12, 0.2, 0.9, 0.04)
      brass(c).rod('#d5d8e0', [s * 0.5, 0.5, -0.8], [s * 0.5, 1.75, -0.8], 0.05)
      brass(c).disc('#d5d8e0', s * 0.5, 1.77, -0.8, 0.07, 0.03, 'y')
    }
    // Teddies ride in front, tied on, as is the law of the trade.
    fuzz(c, 0.03).ball('#a9713f', 0.34, 0.44, -1.8, 0.1, 0.12, 0.09)
    fuzz(c, 0.03).ball('#b98050', 0.34, 0.62, -1.8, 0.085)
    for (const s of [-1, 1])
      fuzz(c, 0.02).ball('#a9713f', 0.34 + s * 0.065, 0.69, -1.79, 0.03)
    for (const s of [-1, 1])
      paint(c).ball('#1a1416', 0.34 + s * 0.03, 0.63, -1.878, 0.012)
    // Antlers on the roof.
    for (const s of [-1, 1]) {
      const h = fuzz(c, 0.015)
      const A = '#8a5a34'
      h.skin(
        A,
        [
          [s * 0.34, 1.4, -1.3, 0.055],
          [s * 0.44, 1.72, -1.28, 0.05],
          [s * 0.66, 1.98, -1.26, 0.04],
          [s * 0.72, 2.24, -1.24, 0.02],
        ],
        { steps: 10 },
      )
      h.rod(A, [s * 0.42, 1.68, -1.28], [s * 0.3, 1.98, -1.28], 0.042, 0.022)
      h.rod(A, [s * 0.6, 1.92, -1.26], [s * 0.88, 2.04, -1.26], 0.038, 0.02)
    }
  })
  const nose = named(limb(chassis, 0, 0.84, -1.76), 'nose')
  limb(nose, 0, 0, 0, (c) => glow(c, 0.25).ball('#ff2a2a', 0, 0, 0, 0.17))
  // The driver, who has seen it all and thrown it away.
  const crew = named(limb(chassis, -0.28, 1.12, -1.3), 'crew')
  limb(crew, 0, 0, 0, (c) => fuzz(c, 0).ball('#d9a07a', 0, 0.06, 0, 0.12))
  const beacon = named(limb(chassis, 0, 1.52, -1.02), 'beacon')
  limb(beacon, 0, 0, 0, (c) => {
    paint(c).soft('#23262f', 0, 0, 0, 0.5, 0.04, 0.12, 0.015)
    glow(c, 0.9).soft('#ffab1f', 0.16, 0.06, 0, 0.16, 0.09, 0.1, 0.03)
    glow(c, 0.9).soft('#ffab1f', -0.16, 0.06, 0, 0.16, 0.09, 0.1, 0.03)
  })
  // The jaw at the back chews on what it got.
  const hatch = named(limb(chassis, 0, 1.6, 1.62), 'hatch')
  limb(hatch, 0, 0, 0, (c) => {
    paint(c, 0.15).soft('#2a9464', 0, -0.36, 0.08, 1.2, 0.8, 0.16, 0.06)
    for (const s of [-1, 1])
      glow(c, 0.5).ball(RED, s * 0.5, -0.62, 0.17, 0.06, 0.06, 0.03)
    letters(paint(c).at(0, -0.42, 0.17), '#ffffff', 'YUM!', 0.24, 0.03)
  })
  limb(chassis, 0, 0, 0, (c) => {
    for (const [x, z, r, tone] of [
      [-0.3, 1.72, 0.24, '#2b2f3a'],
      [0.24, 1.76, 0.27, '#3a3f4c'],
      [0.0, 1.8, 0.2, '#2b2f3a'],
    ] as const)
      c.as(MAT.latex, 0.9).ball(tone, x, 0.62, z, r, r * 0.9, r * 0.8)
    paint(c).soft('#ffc531', 0.36, 0.82, 1.82, 0.26, 0.22, 0.22, 0.02, {
      x: 0.4,
      z: 0.3,
    })
    cloth(c).soft(RED, 0.36, 0.82, 1.82, 0.27, 0.05, 0.23, 0.01, {
      x: 0.4,
      z: 0.3,
    })
  })
  // The arm that fetches a bin on the way.
  const arm = named(limb(chassis, 0.62, 0.5, -0.5), 'arm')
  limb(arm, 0, 0, 0, (c) => {
    paint(c).rod('#ffc02e', [0, 0, 0], [0.55, 0.1, 0], 0.05)
    for (const z of [-0.18, 0.18])
      paint(c).rod('#ffc02e', [0.5, 0.1, z], [0.86, 0.12, z], 0.035)
    paint(c).rod('#ffc02e', [0.5, 0.1, -0.2], [0.5, 0.1, 0.2], 0.04)
    paint(c).soft(
      '#2f6fe0',
      0.7,
      0.1,
      0,
      0.3,
      0.52,
      0.28,
      0.04,
      undefined,
      [1.2, 1.2],
    )
    paint(c).soft('#1f55b8', 0.7, 0.38, 0, 0.4, 0.05, 0.38, 0.02)
  })
  ;[-1.2, 0.72, 1.24].forEach((z, i) => {
    for (const s of [1, -1]) {
      const w = named(limb(chassis, s * 0.54, 0.3, z), `w${i}${s}`)
      limb(w, 0, 0, 0, (c) => {
        rubber(c).disc('#1a1c22', 0, 0, 0, 0.3, 0.26, 'x', 0.06)
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * PI * 2
          rubber(c).soft(
            '#101216',
            0,
            sin(a) * 0.295,
            cos(a) * 0.295,
            0.25,
            0.03,
            0.06,
            0.01,
            { x: -a },
          )
        }
        brass(c).disc('#e8ebf0', s * 0.1, 0, 0, 0.16, 0.08, 'x', 0.02)
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * PI * 2
          brass(c).ball('#aeb4c0', s * 0.145, sin(a) * 0.1, cos(a) * 0.1, 0.022)
        }
      })
    }
  })
  // A wreath over the grille.
  limb(chassis, 0, 0.84, -1.7, (c) => {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * PI * 2
      fuzz(c, 0.03).ball('#2f8f54', sin(a) * 0.3, cos(a) * 0.3, 0, 0.085)
      if (k % 3 === 0)
        paint(c).ball(RED, sin(a) * 0.3, cos(a) * 0.3, -0.08, 0.03)
    }
  })
})

// ------------------------------------------------------ the hose got away

const HOSE: Triple[] = [0, 1, 2, 3, 4, 5].map((k) => [0, k * 0.62, 0])

const hose = model(1.25, (root) => {
  limb(root, 0, 0, 0, (c) => {
    const pts: Triple[] = [[0, 0.14, 0]]
    for (let k = 0; k <= 30; k++) {
      const a = k * 0.62
      const r = 0.62 + (k % 10) * 0.012
      pts.push([sin(a) * r, 0.12 + k * 0.012, 0.4 + cos(a) * r])
    }
    pts.push([1.6, 0.1, 1.4], [2.8, 0.1, 2.2], [4, 0.1, 2.4])
    wire(rubber(c), '#2fa45a', 0.105, pts, 110, 9)
  })
  const neck = chain(
    root,
    [0, 0.1, 0],
    HOSE,
    (c) => {
      rubber(c).skin(
        (_u, a) => (cos(a * 4) > 0.8 ? '#ffe14a' : '#2fa45a'),
        HOSE.map(
          ([x, y, z]) => [x, y, z, 0.115] as [number, number, number, number],
        ),
        { steps: 30, sides: 24 },
      )
      const y = 3.1
      brass(c).lathe('#f0c358', 0, y, 0, [
        [0.14, -0.05],
        [0.2, 0],
        [0.2, 0.18],
        [0.14, 0.24],
        [0.12, 0.5],
        [0.19, 0.62],
        [0.17, 0.66],
        [0.08, 0.6],
        [0, 0.58],
      ])
    },
    0.5,
  )
  neck.forEach((j, i) => named(j, `h${i}`))
  eyes(neck[4], {
    at: [0.17, 0.62, -0.17],
    r: 0.17,
    iris: '#123a6e',
    lid: '#2fa45a',
    skin: (c) => rubber(c),
    big: 0.4,
    out: 0.2,
  })
})

// ------------------------------------------------------------- a bin at large

const bin = model(1.2, (root) => {
  const all = named(limb(root, 0, 0.2, 0.3), 'all')
  limb(all, 0, -0.2, -0.3, (c) => {
    const p = paint(c)
    p.soft('#2f6fe0', 0, 0.95, 0, 1.0, 1.4, 0.95, 0.1, undefined, [1.22, 1.22])
    p.soft('#2460cc', 0, 1.62, 0, 1.3, 0.1, 1.22, 0.04)
    for (const x of [-0.3, 0, 0.3])
      p.soft('#2a66d6', x, 0.92, 0.52, 0.08, 1.1, 0.06, 0.03, { x: 0.075 })
    letters(
      paint(c).at(0, 0.66, -0.57, { y: PI, x: -0.07 }),
      '#ffffff',
      'WHEE!',
      0.17,
      0.035,
    )
    rubber(c).rod('#1a1c22', [-0.5, 1.55, 0.72], [0.5, 1.55, 0.72], 0.05)
    // Yesterday's paper and a peel.
    cloth(c).ball('#ff5a4d', 0.2, 1.72, 0.05, 0.28, 0.24, 0.26)
    cloth(c).ball('#57c26d', -0.24, 1.7, -0.12, 0.26, 0.2, 0.24)
    paint(c).ball('#ffd35c', 0, 1.74, -0.24, 0.16)
  })
  const lid = named(limb(all, 0, 1.5, 0.3), 'lid')
  limb(lid, 0, 0, 0, (c) => {
    paint(c).soft('#ffc531', 0, 0.06, -0.62, 1.34, 0.1, 1.3, 0.05)
    paint(c).soft('#ffd766', 0, 0.12, -0.6, 1.0, 0.06, 0.96, 0.03)
  })
  eyes(all, {
    at: [0.26, 1.15, -0.86],
    r: 0.2,
    iris: '#1a1a22',
    lid: '#2460cc',
    skin: (c) => paint(c),
    big: 0.4,
    out: 0.04,
  })
  for (const s of [1, -1]) {
    const w = named(limb(root, s * 0.56, 0.28, 0.42), `w${s}`)
    limb(w, 0, 0, 0, (c) => {
      rubber(c).disc('#16181e', 0, 0, 0, 0.28, 0.16, 'x', 0.05)
      paint(c).disc('#ffc531', s * 0.05, 0, 0, 0.15, 0.1, 'x', 0.02)
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * PI * 2
        paint(c).ball('#ffffff', s * 0.1, sin(a) * 0.09, cos(a) * 0.09, 0.025)
      }
    })
  }
})

// ------------------------------------------------- the trampoline by the hoop

const trampoline = model(1, (root) => {
  limb(root, 0, 0, 0, (c) => {
    paint(c).hoop('#ff6a2b', 0, 0.62, 0, 2.2, 0.17, undefined, PI * 2, 0.8)
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * PI * 2
      paint(c).rod(
        '#ffffff',
        [sin(a) * 2.2, 0.6, cos(a) * 2.2],
        [sin(a) * 2.35, 0, cos(a) * 2.35],
        0.08,
      )
      rubber(c).ball(
        '#20242e',
        sin(a) * 2.35,
        0.05,
        cos(a) * 2.35,
        0.13,
        0.08,
        0.13,
      )
    }
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * PI * 2
      brass(c).rod(
        '#dfe3ea',
        [sin(a) * 2.08, 0.62, cos(a) * 2.08],
        [sin(a) * 1.72, 0.58, cos(a) * 1.72],
        0.045,
      )
    }
  })
  const mat = named(limb(root, 0, 0.58, 0), 'mat')
  limb(mat, 0, 0, 0, (c) => {
    cloth(c, 0.9).lathe(['#1d3f9a', '#ffffff', '#1d3f9a'], 0, 0, 0, [
      [1.76, -0.03],
      [1.76, 0.02],
      [1.5, 0.025],
      [1.36, 0.028],
      [0, 0.03],
    ])
    const star: number[] = []
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * PI * 2
      const r = k % 2 ? 0.44 : 1.05
      star.push(sin(a) * r, cos(a) * r)
    }
    paint(c).plate('#ffc531', 0, 0.05, 0, star, 0.04, { x: PI / 2 })
  })
})

// ------------------------------------------------------------- the mascot

/** He plays for nobody and loves everybody. */
const mascot = model(
  2.2,
  (root) => {
    const body = gopher(root, { number: '1', cap: true })
    const hand = get(body, 'arm1')
    limb(hand, 0.13, -0.6, -0.06, (c) => {
      // A finger of foam, as big as he is.
      const f = c.as(MAT.latex, 0.2)
      const B = TEAM.gophers.trim
      f.soft(B, 0, -0.3, 0, 0.5, 0.5, 0.2, 0.09)
      f.soft(B, 0.09, -0.78, 0, 0.17, 0.66, 0.18, 0.08)
      f.soft(B, -0.28, -0.42, 0, 0.16, 0.3, 0.17, 0.07, { z: 0.5 })
      for (const s of [-1, 1])
        letters(
          f.at(0, -0.14, s * 0.11, {
            x: s > 0 ? PI : 0,
            y: s > 0 ? 0 : PI,
            z: s > 0 ? 0 : PI,
          }),
          '#ffffff',
          '1',
          0.3,
          0.03,
        )
    })
    scarfOf(body)
  },
  { furry: true },
)

/** A scarf in the colours of the team. */
function scarfOf(body: T.Object3D) {
  limb(body, 0, 0.78, 0, (c) => {
    knit(c).hoop('#1d3f9a', 0, 0.02, 0, 0.24, 0.075)
    for (let k = 0; k < 6; k++)
      knit(c).soft(
        k % 2 ? '#ffffff' : '#1d3f9a',
        0.17,
        -0.05 - k * 0.085,
        -0.33 - k * 0.012,
        0.14,
        0.088,
        0.04,
        0.012,
      )
  })
}

/** Arms up, knees up, and round we go. */
export function dance(o: T.Object3D, t: number, joy = 1) {
  const beat = t * 9
  const body = get(o, 'body')
  body.position.y = 0.36 + abs(sin(beat * 0.5)) * 0.12 * joy
  body.rotation.z = 0.12 * sin(beat * 0.5) * joy
  for (const s of [1, -1]) {
    get(o, `arm${s}`).rotation.z = s * (2.2 + 0.5 * sin(beat + s)) * joy
    get(o, `leg${s}`).rotation.x =
      max(0, sin(beat * 0.5 + (s > 0 ? 0 : PI))) * 0.9 * joy
  }
  const head = get(o, 'head')
  head.rotation.set(
    -0.08 + 0.08 * sin(beat),
    0.3 * sway(t),
    0.14 * sin(beat * 0.5 + 1),
  )
}

/** Runs with its arms out: `far` is the way it has come, in its own metres. */
export function jog(o: T.Object3D, far: number, reach = 0.8) {
  const a = far * 5
  const body = get(o, 'body')
  body.position.y = 0.36 + abs(sin(a)) * 0.07
  body.rotation.z = 0.08 * sin(a)
  for (const s of [1, -1]) {
    get(o, `leg${s}`).rotation.x = sin(a) * s * 0.9
    get(o, `arm${s}`).rotation.x = -sin(a) * s * 0.9
    get(o, `arm${s}`).rotation.z = s * reach
  }
}

export const TOWN: Record<string, Role> = {
  tubeman: {
    make: tubeman,
    radius: 6,
    always: true,
    reach: 220,
    play(o, p, f) {
      o.rotation.y = -p.yaw + PI + 0.3 * sin(f.t * 0.8)
      flap(o, f.t, p.id)
    },
  },
  garbage: {
    make: garbage,
    radius: 6.5,
    lens: 6,
    reach: 200,
    play(o, p, f, m) {
      const back = p.vAlong < 0
      o.rotation.y = -p.yaw + (back ? PI : 0)
      for (let i = 0; i < 3; i++)
        for (const s of [1, -1])
          get(o, `w${i}${s}`).rotation.x = -m.far / (0.3 * 2.6)
      const cab = get(o, 'cab')
      cab.position.y = 0.014 * sin(f.t * 23) + 0.01 * sin(f.t * 9)
      cab.rotation.z = 0.014 * sway(f.t * 2)
      const chew = max(0, sin(f.t * 2.2))
      get(o, 'hatch').rotation.x = -0.3 - 0.5 * chew
      get(o, 'arm').rotation.z = 0.2 + max(0, sin(f.t * 1.5)) * 1.7
      get(o, 'nose').scale.setScalar(1 + 0.12 * sin(f.t * 8))
      get(o, 'beacon').rotation.y = f.t * 7
      get(o, 'crew').rotation.z = 0.14 * sin(f.t * 5)
    },
  },
  hose: {
    make: hose,
    radius: 5,
    always: true,
    reach: 160,
    play(o, p, f) {
      // It rears up at the edge and hisses at whoever is inside its reach.
      o.position.set(p.x + cos(p.yaw) * 7.4, p.ground, p.z + sin(p.yaw) * 7.4)
      o.rotation.y = -p.yaw + PI / 2 + 0.35 * sin(f.t * 1.3)
      const mad = p.active ? 1 : p.cue ? 0.6 : 0.25
      for (let i = 0; i < 5; i++) {
        const g = get(o, `h${i}`)
        const base = [0.25, 0.1, -0.35, -0.6, -0.55][i]
        g.rotation.x = base * (0.8 + mad * 0.2) + 0.16 * mad * sin(f.t * 11 - i)
        g.rotation.z = (0.1 + 0.28 * mad) * sin(f.t * (3 + 5 * mad) - i * 0.9)
      }
      gaze(o, f.t, {
        shut: 0,
        x: sin(f.t * 19) * 0.4 * mad,
        y: cos(f.t * 15) * 0.4 * mad,
      })
    },
  },
  bin: {
    make: bin,
    radius: 2.4,
    reach: 150,
    play(o, p, f, m) {
      o.rotation.y = -p.yaw + (p.vAlong < 0 ? PI : 0) + 0.25 * sin(m.far * 0.5)
      get(o, 'all').rotation.x = 0.34 + 0.06 * sin(m.far * 2.3)
      get(o, 'lid').rotation.x = 0.5 + 0.5 * abs(sin(m.far * 1.7))
      for (const s of [1, -1]) get(o, `w${s}`).rotation.x = -m.far / 0.34
      gaze(o, f.t, { shut: 0, y: 0.1, x: 0.3 * sin(f.t * 5), blink: false })
    },
  },
  hoop: {
    make: trampoline,
    radius: 3.4,
    always: true,
    reach: 120,
    play(o, p, f, m) {
      o.position.y = p.ground
      if ((f.struck?.(p.id) ?? 0) > 0.96) m.b = f.t
      const u = clamp(1 - (f.t - m.b) / 0.9)
      get(o, 'mat').position.y = 0.58 + (m.b ? 0.5 * boing(u) : 0)
    },
  },
  mascot: {
    make: mascot,
    radius: 5,
    always: true,
    reach: 220,
    play(o, p, f, m) {
      // He turns to face the karts at either end of his run, and dances.
      const run = clamp(abs(p.vLat) / 6)
      m.a += (run - m.a) * min(1, f.dt * 5)
      o.rotation.y = -p.yaw + PI + (p.vLat > 0 ? 1.25 : -1.25) * m.a
      if (run > 0.5) jog(o, m.far / 2.2, 2.3)
      else dance(o, f.t)
      gaze(o, f.t, { shut: 0.02 })
    },
  },
}

export { mix }
