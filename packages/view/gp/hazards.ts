import * as T from 'three'
import { hazardPoseLap } from '../../gp/hazards'
import { at } from '../../gp/track'
import type { GpClass, GpHazardPose, GpTrack } from '../../gp/types'
import { type Land, reach } from './land'
import { type Bag, KIND } from './mesh'
import { joint, Rig } from './rig'
import type { Plot } from './world'

type Actor = {
  rig: Rig
  at: T.Vector3
  radius: number
  live: boolean
}

const HALF = Math.PI / 2

/** Two versions of one model, posed together. */
function actor(
  make: (far: boolean) => T.Group,
  phone: boolean,
  radius: number,
) {
  const near = make(phone)
  const rig = phone ? new Rig(near) : new Rig(near, [near, make(true)])
  return { rig, at: new T.Vector3(), radius, live: false }
}

// ---- Train ------------------------------------------------------------

const CAR = 8

function wheels(b: Bag, far: boolean, zs: number[], r: number) {
  for (const z of zs)
    for (const x of [-1.02, 1.02]) {
      b.tube('#2a3148', x - 0.12, r, z, r, x + 0.12, r, z, r, far ? 6 : 10)
      if (!far)
        b.tube(
          '#d9b04a',
          x + 0.13 * Math.sign(x) - 0.02,
          r,
          z,
          r * 0.4,
          x + 0.13 * Math.sign(x) + 0.02,
          r,
          z,
          r * 0.4,
          6,
        )
    }
}

function engine(b: Bag, far: boolean) {
  const n = far ? 7 : 12
  b.box('#22283c', 0, 0.86, 0.2, 2.2, 0.4, 7.2)
  b.tube('#1f5a43', 0, 2.05, 1.4, 1.06, 0, 2.05, -3, 1.02, n)
  b.tube('#e0b34a', 0, 2.05, -3, 1.1, 0, 2.05, -3.22, 1.06, n)
  b.tube('#22283c', 0, 2.05, -3.2, 0.9, 0, 2.05, -3.3, 0.86, n)
  if (!far)
    for (const z of [-1.8, -0.4, 1])
      b.tube('#e0b34a', 0, 2.05, z, 1.1, 0, 2.05, z - 0.14, 1.1, n, false)
  // Balloon stack, domes, bell.
  b.tube('#22283c', 0, 2.9, -2.4, 0.26, 0, 3.7, -2.4, 0.3, far ? 6 : 9, false)
  b.tube('#22283c', 0, 3.6, -2.4, 0.3, 0, 4.15, -2.4, 0.58, far ? 6 : 9)
  b.lump('#e0b34a', 0, 3.15, -0.9, 0.42, 0.42, 0.42, 2)
  b.lump('#c9402f', 0, 3.1, 0.4, 0.36, 0.36, 0.36, 4)
  // Cab.
  b.box('#c9402f', 0, 2.35, 2.5, 2.3, 2.6, 2.1)
  b.box('#fff3dc', 0, 3.75, 2.4, 2.7, 0.2, 2.8)
  b.box('#8fd6ea', 0, 2.95, 2.5, 2.36, 0.72, 1.1)
  // Headlamp and cow-catcher.
  b.glow = 1
  b.tube('#fff3b8', 0, 3.2, -3.0, 0.32, 0, 3.2, -3.42, 0.32, 7)
  b.glow = 0
  for (let i = far ? 1 : -2; i <= (far ? 1 : 2); i++)
    b.box('#e5382f', far ? 0 : i * 0.42, 0.62, -3.85, far ? 2.1 : 0.2, 0.9, 1, {
      x: -0.7,
    })
  wheels(b, far, [-2.6, -1.5], 0.44)
  wheels(b, far, far ? [0.6, 2.2] : [-0.2, 1.1, 2.4], 0.62)
}

function coach(b: Bag, far: boolean, tone: string, last: boolean) {
  b.box('#22283c', 0, 0.72, 0, 2.2, 0.34, 7.3)
  b.box(tone, 0, 1.66, 0, 2.3, 1.6, 7)
  b.box('#fff3dc', 0, 2.72, 0, 2.24, 0.56, 6.9)
  b.box('#5a3325', 0, 3.72, 0, 2.6, 0.24, 7.3)
  b.box('#6e4030', 0, 3.94, 0, 1.4, 0.3, 6.6)
  if (last) b.box('#c9402f', 0, 4.4, 0.4, 1.5, 0.8, 2)
  b.glow = 0.5
  if (far) b.box('#ffe9a8', 0, 2.3, 0, 2.36, 0.7, 6)
  else
    for (let i = 0; i < 5; i++)
      b.box('#ffe9a8', 0, 2.42, -2.6 + i * 1.3, 2.36, 0.72, 0.86)
  b.glow = 0
  wheels(b, far, far ? [-2.3, 2.3] : [-2.8, -1.8, 1.8, 2.8], 0.4)
}

function train(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => engine(b, far)).name = 'engine'
  const tones = ['#2f6a8f', '#8f3f33', '#3f7f5c', '#b06a2e', '#c9402f']
  tones.forEach((c, i) => {
    const car = joint(root, 0, 0, 0, (b) => coach(b, far, c, i === 4))
    car.name = `car${i}`
    // Passengers lean out and wave.
    joint(car, 0, 2.5, 0, (b) => {
      const n = far ? 1 : 3
      for (let k = 0; k < n; k++) {
        const z = n === 1 ? 0 : -2 + k * 2
        const side = (k + i) % 2 ? 1 : -1
        b.box(
          ['#ffc531', '#2f7fd0', '#ef7fb2'][(i + k) % 3],
          side * 1.25,
          0,
          z,
          0.34,
          0.5,
          0.36,
        )
        b.box('#e2b48a', side * 1.28, 0.38, z, 0.28, 0.3, 0.28)
        b.box('#e2b48a', side * 1.42, 0.62, z + 0.2, 0.1, 0.5, 0.1, {
          z: -side * 0.4,
        })
      }
    }).name = 'riders'
  })
  return root
}

function gate(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let g = 0; g < 2; g++) {
    const post = joint(root, 0, 0, 0, (b) => {
      b.box('#fff3dc', 0, 1.7, 0, 0.24, 3.8, 0.24)
      b.box('#22283c', 0, 0.3, 0, 0.7, 0.8, 0.7)
      for (const r of [0.75, -0.75])
        b.box('#ffffff', 0, 3.9, 0.02, 2.2, 0.3, 0.1, { z: r })
      b.box('#22283c', 0, 2.9, 0, 1.5, 0.12, 0.12)
    })
    post.name = `post${g}`
    joint(post, 0, 1.25, 0.2, (b) => {
      const n = far ? 5 : 9
      for (let i = 0; i < n; i++)
        b.box(
          i % 2 ? '#fff3dc' : '#e5382f',
          ((i + 0.5) * 11.6) / n,
          0,
          0,
          11.6 / n,
          0.26,
          0.14,
        )
    }).name = 'arm'
    for (let k = 0; k < 2; k++) {
      const x = k ? 0.6 : -0.6
      joint(post, x, 2.9, 0.12, (b) => {
        b.tube('#22283c', 0, 0, -0.1, 0.34, 0, 0, 0.02, 0.34, 8)
        b.tube('#5a1c1c', 0, 0, 0.02, 0.22, 0, 0, 0.06, 0.22, 7)
      })
      joint(post, x, 2.9, 0.16, (b) => {
        b.glow = 1
        b.tube('#ff3b30', 0, 0, 0, 0.25, 0, 0, 0.06, 0.25, 7)
      }).name = `lamp${k}`
    }
  }
  return root
}

function ranger() {
  const root = joint(null, 0, 0, 0, (b) => {
    b.box('#4a4032', -0.16, 0.4, 0, 0.24, 0.84, 0.28)
    b.box('#4a4032', 0.16, 0.4, 0, 0.24, 0.84, 0.28)
    b.box('#4e7d46', 0, 1.18, 0, 0.66, 0.84, 0.4)
    b.box('#ffc531', 0, 1.2, 0.02, 0.2, 0.84, 0.42)
    b.box('#e2b48a', 0, 1.84, 0, 0.42, 0.44, 0.42)
    b.tube('#8a5a34', 0, 2.04, 0, 0.5, 0, 2.1, 0, 0.5, 8)
    b.tube('#8a5a34', 0, 2.08, 0, 0.26, 0, 2.36, 0, 0.2, 6)
  })
  for (const s of [-1, 1])
    joint(root, s * 0.42, 1.52, 0, (b) => {
      b.box('#4e7d46', 0, -0.24, 0, 0.2, 0.56, 0.24)
      b.box('#e2b48a', 0, -0.58, 0, 0.16, 0.2, 0.2)
      if (s < 0) return
      // The stop paddle faces the drivers.
      b.box('#fff3dc', 0, -0.86, 0, 0.08, 0.9, 0.08)
      b.glow = 0.3
      b.tube('#e5382f', 0, -1.6, -0.05, 0.52, 0, -1.6, 0.05, 0.52, 8)
      b.tube('#e5382f', 0, -1.6, 0.05, 0.52, 0, -1.6, -0.05, 0.52, 8)
      b.box('#ffffff', 0, -1.6, 0, 0.7, 0.18, 0.13)
      b.glow = 0
    }).name = s < 0 ? 'left' : 'right'
  return root
}

// ---- Woods --------------------------------------------------------------

/** Lies along x, so that it rolls when turned about that axis. */
function log(b: Bag, far: boolean, r: number, half: number) {
  const n = far ? 7 : 10
  b.tube('#8a5232', -half, 0, 0, r, half, 0, 0, r * 0.96, n, false)
  for (const s of [-1, 1]) {
    b.tube(
      '#e8c08a',
      s * half,
      0,
      0,
      r * 0.98,
      s * (half + 0.02),
      0,
      0,
      r * 0.98,
      n,
    )
    if (!far)
      b.tube(
        '#b97c44',
        s * (half + 0.02),
        0,
        0,
        r * 0.5,
        s * (half + 0.04),
        0,
        0,
        r * 0.5,
        6,
      )
  }
  // Knots and a painted band show which way it rolls.
  b.tube('#e5382f', -0.28, 0, 0, r * 1.05, 0.28, 0, 0, r * 1.05, n, false)
  b.box('#6e4030', half * 0.55, r * 0.95, 0, 0.26, 0.5, 0.26)
  b.box('#6e4030', -half * 0.6, -r * 0.9, r * 0.2, 0.22, 0.5, 0.22)
  b.box('#fff3dc', 0, 0, r * 1.04, 0.5, 0.3, 0.12)
}

function logs(count: number, r: number, half: number) {
  return (far: boolean) => {
    const root = joint(null, 0, 0, 0)
    for (let i = 0; i < count; i++)
      joint(joint(root, 0, 0, 0), 0, r, 0, (b) => log(b, far, r, half))
    return root
  }
}

function pinecones(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < 3; i++)
    joint(joint(root, 0, 0, 0), 0, 0.6, 0, (b) => {
      b.lump('#8a5a34', 0, 0, 0, 0.62, 0.72, 0.62, 4 + i, 0, '#b07a44')
      if (!far)
        for (let k = 0; k < 7; k++) {
          const a = k * 2.4
          const y = -0.45 + k * 0.15
          b.box(
            '#6e4428',
            Math.cos(a) * 0.5,
            y,
            Math.sin(a) * 0.5,
            0.34,
            0.12,
            0.34,
            { y: a },
          )
        }
      b.cone('#6e4428', 0, 0.5, 0, 0.3, 0.4, 5)
    })
  return root
}

/** Squirrels throw the pinecones from a rope between two firs. */
function squirrels(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < 3; i++) {
    const one = joint(root, 0, 0, 0)
    joint(one, 0, 0, 0, (b) => {
      b.lump('#c2683a', 0, 0.42, 0, 0.34, 0.44, 0.32, 1, 0)
      b.box('#f3dcc0', 0, 0.38, 0.27, 0.3, 0.42, 0.12)
      b.lump('#c2683a', 0, 0.98, 0.04, 0.27, 0.25, 0.27, 2)
      if (!far)
        for (const s of [-1, 1]) {
          b.box('#8f4524', s * 0.15, 1.26, 0, 0.1, 0.18, 0.08)
          b.box('#1d2333', s * 0.11, 1.02, 0.28, 0.07, 0.09, 0.05)
        }
    })
    joint(one, 0, 0.3, -0.3, (b) => {
      b.lump('#a5522c', 0, 0.42, -0.14, 0.24, 0.62, 0.22, 3, 0, '#d9834e')
    }).name = 'tail'
  }
  return root
}

function elk(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < 4; i++) {
    const one = joint(root, 0, 0, 0)
    const bull = i % 2 === 0
    joint(one, 0, 0, 0, (b) => {
      b.box('#a8713f', 0, 1.62, 0.1, 0.92, 0.96, 1.9)
      b.box('#8a5a34', 0, 1.7, -0.8, 0.84, 1.06, 0.6)
      b.box('#f0dcb4', 0, 1.74, 1.02, 0.7, 0.66, 0.2)
      if (!far) b.box('#6e4428', 0, 2.12, 0, 0.5, 0.12, 1.6)
    }).name = 'body'
    joint(one, 0, 2.02, -0.96, (b) => {
      b.box('#6e4428', 0, 0.34, -0.16, 0.5, 1.04, 0.56, { x: -0.5 })
      b.box('#a8713f', 0, 0.92, -0.56, 0.42, 0.44, 0.76)
      b.box('#f0dcb4', 0, 0.84, -0.98, 0.32, 0.3, 0.22)
      if (!far)
        for (const s of [-1, 1]) {
          b.box('#1d2333', s * 0.22, 1.02, -0.68, 0.04, 0.12, 0.12)
          b.box('#8a5a34', s * 0.32, 1.18, -0.3, 0.32, 0.14, 0.2, {
            z: s * 0.4,
          })
        }
      if (bull)
        for (const s of [-1, 1]) {
          b.tube(
            '#ead6aa',
            s * 0.14,
            1.1,
            -0.42,
            0.07,
            s * 0.62,
            1.76,
            -0.1,
            0.06,
            4,
          )
          b.tube(
            '#ead6aa',
            s * 0.62,
            1.76,
            -0.1,
            0.06,
            s * 0.5,
            2.5,
            0.12,
            0.02,
            4,
          )
          b.tube(
            '#ead6aa',
            s * 0.42,
            1.5,
            -0.24,
            0.05,
            s * 0.34,
            1.86,
            -0.7,
            0.02,
            3,
          )
          if (!far)
            b.tube(
              '#ead6aa',
              s * 0.62,
              1.8,
              -0.08,
              0.05,
              s * 0.96,
              2.24,
              -0.24,
              0.02,
              3,
            )
        }
    }).name = 'head'
    for (const [k, x, z] of [
      [0, -0.3, -0.76],
      [1, 0.3, -0.76],
      [2, -0.3, 0.82],
      [3, 0.3, 0.82],
    ])
      joint(one, x, 1.3, z, (b) => {
        b.box('#6e4428', 0, -0.36, 0, 0.26, 0.76, 0.28)
        b.box('#5a3820', 0, -0.92, 0, 0.17, 0.5, 0.18)
        b.box('#2a2430', 0, -1.22, -0.02, 0.21, 0.18, 0.24)
      }).name = `leg${k}`
  }
  return root
}

function bigfoot(far: boolean) {
  const root = joint(null, 0, 0, 0)
  const fur = '#8a5636'
  const dark = '#6b3f28'
  joint(root, 0, 1.5, 0, (b) => {
    b.lump(fur, 0, 1.1, 0, 1.02, 1.3, 0.8, 3, far ? 0 : 1, '#a56a42')
    b.lump('#c9956a', 0, 0.96, -0.5, 0.64, 0.86, 0.38, 6)
  }).name = 'body'
  joint(root, 0, 3.6, -0.1, (b) => {
    b.lump(fur, 0, 0.42, 0, 0.66, 0.72, 0.6, 9, far ? 0 : 1, '#a56a42')
    b.lump('#e2b48a', 0, 0.34, -0.36, 0.44, 0.42, 0.32, 2)
    for (const s of [-1, 1]) {
      b.box('#ffffff', s * 0.18, 0.5, -0.66, 0.2, 0.2, 0.06)
      b.box('#1d2333', s * 0.17, 0.48, -0.7, 0.1, 0.12, 0.06)
    }
    b.box(dark, 0, 0.68, -0.64, 0.66, 0.12, 0.12)
    b.box('#5a2a24', 0, 0.12, -0.68, 0.34, 0.13, 0.06)
  }).name = 'head'
  for (const s of [-1, 1]) {
    joint(root, s * 0.98, 3.1, 0, (b) => {
      b.tube(fur, 0, 0.1, 0, 0.36, s * 0.2, -1.3, 0, 0.28, far ? 5 : 7)
      b.lump('#c9956a', s * 0.22, -1.56, 0, 0.32, 0.36, 0.32, 5)
    }).name = s < 0 ? 'armL' : 'armR'
    joint(root, s * 0.46, 1.6, 0, (b) => {
      b.tube(dark, 0, 0.1, 0, 0.42, 0, -1.3, 0, 0.32, far ? 5 : 7)
      b.box('#c9956a', 0, -1.44, -0.26, 0.62, 0.3, 1.12)
      if (!far)
        for (let i = 0; i < 4; i++)
          b.box('#e2b48a', -0.22 + i * 0.15, -1.44, -0.86, 0.12, 0.22, 0.14)
    }).name = s < 0 ? 'legL' : 'legR'
  }
  return root
}

// ---- Gorge --------------------------------------------------------------

function eagle(far: boolean) {
  const root = joint(null, 0, 0, 0, (b) => {
    b.tube('#4a3426', 0, 0, 1.1, 0.24, 0, 0.1, -0.7, 0.52, far ? 6 : 8)
    b.lump('#ffffff', 0, 0.26, -0.98, 0.4, 0.38, 0.44, 4)
    b.tube('#ffb52e', 0, 0.22, -1.3, 0.16, 0, 0.02, -1.78, 0, 5)
    b.box('#ffffff', 0, 0.02, 1.62, 1, 0.1, 1)
    for (const s of [-1, 1]) {
      b.box('#1d2333', s * 0.3, 0.36, -1.2, 0.08, 0.12, 0.12)
      b.box('#ffb52e', s * 0.26, -0.5, 0, 0.14, 0.44, 0.3)
    }
  })
  for (const s of [-1, 1]) {
    const wing = joint(root, s * 0.4, 0.2, -0.1, (b) => {
      b.box('#5f4430', s * 0.95, 0, 0, 1.9, 0.14, 1.15)
      b.box('#3a281e', s * 0.95, -0.03, 0.62, 1.9, 0.08, 0.5)
    })
    wing.name = s < 0 ? 'wingL' : 'wingR'
    joint(wing, s * 1.9, 0, 0, (b) => {
      b.box('#5f4430', s * 0.7, 0, 0.1, 1.4, 0.1, 0.9)
      for (let i = 0; i < (far ? 1 : 4); i++)
        b.box(
          '#3a281e',
          s * (1.55 + i * 0.04),
          0,
          -0.24 + i * 0.3,
          0.9,
          0.07,
          far ? 0.9 : 0.2,
          { y: -s * (i - 1) * 0.16 },
        )
    }).name = 'tip'
  }
  return root
}

function salmon(far: boolean) {
  const root = joint(null, 0, 0, 0)
  for (let i = 0; i < 4; i++) {
    const one = joint(
      root,
      (i % 2 ? 0.75 : -0.65) * (i > 1 ? 1.3 : 0.6),
      (i % 3) * 0.5 - 0.5,
      i * 0.9 - 1.3,
    )
    joint(one, 0, 0, 0, (b) => {
      b.tube('#f0645a', 0, 0, 0.5, 0.2, 0, 0, -0.35, 0.36, far ? 5 : 7)
      b.tube('#5f8f6a', 0, 0.02, -0.34, 0.36, 0, 0, -0.98, 0.06, far ? 5 : 7)
      b.box('#d9483f', 0, 0.4, 0, 0.06, 0.34, 0.5, { x: 0.3 })
      if (!far)
        for (const s of [-1, 1]) {
          b.box('#ffffff', s * 0.25, 0.1, -0.62, 0.06, 0.15, 0.15)
          b.box('#1d2333', s * 0.28, 0.1, -0.64, 0.05, 0.08, 0.08)
        }
    })
    joint(one, 0, 0, 0.5, (b) => {
      b.tube('#d9483f', 0, 0, 0, 0.2, 0, 0, 0.5, 0.05, far ? 4 : 6)
      b.box('#f28a5c', 0, 0.2, 0.62, 0.06, 0.5, 0.42, { x: -0.5 })
      b.box('#f28a5c', 0, -0.2, 0.62, 0.06, 0.5, 0.42, { x: 0.5 })
    }).name = 'tail'
  }
  return root
}

// ---- Mill -----------------------------------------------------------------

function saw(far: boolean) {
  const root = joint(null, 0, 0, 0)
  joint(root, 0, 0, 0, (b) => {
    b.box('#ffc531', 0, 0.16, 0, 1.3, 0.36, 2.2)
    for (let i = 0; i < 4; i++)
      b.box('#1d2333', 0, 0.18, -0.8 + i * 0.54, 1.33, 0.37, 0.2)
    b.box('#54606f', 0, 0.5, 0, 0.5, 0.5, 0.9)
  })
  joint(root, 0, 0.7, 0, (b) => {
    const teeth = far ? 10 : 18
    b.tube('#dfe7ee', -0.05, 0, 0, 1.24, 0.05, 0, 0, 1.24, teeth)
    b.tube('#dfe7ee', 0.05, 0, 0, 1.24, -0.05, 0, 0, 1.24, teeth)
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2
      b.box(
        '#aebac6',
        0,
        Math.cos(a) * 1.32,
        Math.sin(a) * 1.32,
        0.1,
        0.24,
        0.24,
        { x: a + 0.5 },
      )
    }
    b.tube('#e5382f', -0.09, 0, 0, 0.42, 0.09, 0, 0, 0.42, 8)
    b.tube('#e5382f', 0.09, 0, 0, 0.42, -0.09, 0, 0, 0.42, 8)
  }).name = 'blade'
  return root
}

function drone() {
  const root = joint(null, 0, 0, 0, (b) => {
    b.box('#fff3dc', 0, 0, 0, 0.9, 0.34, 0.9)
    b.box('#e5382f', 0, 0.2, 0, 0.6, 0.1, 0.6)
    b.glow = 1
    b.tube('#7df3ff', 0, -0.12, -0.42, 0.2, 0, -0.16, -0.62, 0.2, 7)
    b.glow = 0
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        b.box('#33405c', x * 0.5, 0.06, z * 0.5, 0.14, 0.1, 0.9, {
          y: x * z * 0.78,
        })
  })
  for (let i = 0; i < 4; i++)
    joint(root, i & 1 ? 0.78 : -0.78, 0.2, i & 2 ? 0.78 : -0.78, (b) =>
      b.box('#2f3a55', 0, 0, 0, 1, 0.04, 0.12),
    ).name = 'rotor'
  return root
}

// ---- Fixed parts ----------------------------------------------------------

/** Rails, vents, the squirrels' rope and the flume's trough. */
export function buildHazardGround(track: GpTrack, land: Land, plot: Plot) {
  const rail = track.hazards.find((h) => h.kind === 'train')!
  const p = track.samples[rail.s / 2]
  plot.at(rail.s).forEach((b, level) => {
    const far = level === 1
    b.place(p.x, p.y, p.z, p.yaw)
    const l = -reach(p, -1)
    const r = reach(p, 1)
    b.kind = KIND.rock
    b.box('#8d8580', (l - 62) / 2, -0.16, 0, 62 + l, 0.5, 4.4)
    b.box('#8d8580', (r + 62) / 2, -0.16, 0, 62 - r, 0.5, 4.4)
    b.kind = KIND.wood
    const step = far ? 4 : 1.3
    for (let x = -61; x <= 61; x += step)
      if (x < l || x > r) b.box('#7a4a2c', x, 0.12, 0, 0.42, 0.12, 3)
    b.box('#c98d52', (l + r) / 2, 0.03, 0, r - l, 0.1, 3.2)
    b.kind = KIND.plain
    for (const z of [-0.95, 0.95]) b.box('#c3ccd8', 0, 0.2, z, 124, 0.13, 0.15)
    // Warning paint before the crossing.
    if (!far)
      for (const z of [2.6, -2.6])
        b.box('#fff3dc', (l + r) / 2, 0.03, z, r - l - 1, 0.03, 0.4)
    b.home()
  })
  for (const h of track.hazards) {
    const q = track.samples[Math.round(h.s / 2) % track.samples.length]
    const l = -reach(q, -1)
    const r = reach(q, 1)
    if (h.kind === 'curtain' && h.periodTicks > 1)
      // Steam vents on both sides of the road.
      plot.both(h.s, (b) => {
        for (const lat of [l - 0.2, r + 0.2]) {
          b.place(
            q.x - q.nx * lat,
            q.y - q.ny * lat - 0.2,
            q.z - q.nz * lat,
            h.s + lat,
          )
          b.kind = KIND.rock
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2
            b.lump(
              '#8a7d80',
              Math.cos(a) * 0.9,
              0.2,
              Math.sin(a) * 0.9,
              0.6,
              0.6 + (i % 2) * 0.3,
              0.6,
              i + h.s,
              0,
              '#6fb04c',
            )
          }
          b.glow = 0.5
          b.cone('#dff6ff', 0, 0.1, 0, 0.6, 0.3, 6)
          b.glow = 0
          b.home()
          b.kind = KIND.plain
        }
      })
    if (h.kind === 'geyser')
      plot.at(h.s)[0].place(q.x - q.nx * h.b, q.y, q.z - q.nz * h.b)
    if (h.kind === 'geyser') {
      const b = plot.at(h.s)[0]
      b.wet = 1
      b.kind = KIND.rock
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        b.lump(
          '#a07a62',
          Math.cos(a) * h.c * 0.9,
          0,
          Math.sin(a) * h.c * 0.9,
          0.8,
          0.5,
          0.8,
          i,
          0,
          '#d9b98a',
        )
      }
      b.wet = 0
      b.kind = KIND.plain
      b.home()
    }
    if (h.kind === 'pinecone')
      plot.both(h.s, (b) => {
        b.place(q.x, q.y, q.z, q.yaw)
        b.kind = KIND.wood
        for (const x of [l - 2.6, r + 2.6])
          b.tube('#8a5232', x, -1, 0, 0.45, x, 11.4, 0, 0.3, 6)
        b.tube('#e8c58a', l - 2.6, 10.4, 0, 0.09, 0, 9.5, 0, 0.09, 4, false)
        b.tube('#e8c58a', 0, 9.5, 0, 0.09, r + 2.6, 10.4, 0, 0.09, 4, false)
        b.kind = KIND.plain
        // Bunting, so that the rope is seen from afar.
        for (let i = 0; i < 9; i++) {
          const x = l + ((r - l) * (i + 0.5)) / 9
          b.box(
            ['#e5382f', '#ffc531', '#fff3dc'][i % 3],
            x,
            9.36 + Math.abs(x) * 0.07,
            0,
            0.5,
            0.5,
            0.05,
            { z: 0.78 },
          )
        }
        b.home()
      })
    if (h.kind === 'flume')
      plot.at(h.s).forEach((b, level) => {
        b.place(q.x, q.y, q.z, q.yaw)
        b.kind = KIND.wood
        // The log leaves one chute and drops into the other.
        for (const [x, up, tip] of [
          [l - 4.4, 1.4, -0.34],
          [r + 4, 0, -0.16],
        ]) {
          b.box('#b97c44', x, up, 0, 8, 0.3, 4.4, { z: tip })
          for (const z of [-2.2, 2.2])
            b.box('#8a5232', x, up + 0.6, z, 8, 1.3, 0.3, { z: tip })
          if (level === 0)
            for (const z of [-2, 2]) b.box('#7d5233', x - 1, -1, z, 0.4, 5, 0.4)
        }
        b.home()
        b.kind = KIND.plain
      })
    if (h.kind === 'saw')
      plot.both(h.s, (b) => {
        b.place(q.x, q.y, q.z, q.yaw)
        b.box('#1d2333', 0, 0.03, 0, h.a * 2 + 1.2, 0.05, 0.5)
        for (let i = 0; i < 7; i++)
          b.box(
            '#ffc531',
            (i - 3) * ((h.a * 2) / 6),
            0.035,
            0.7,
            0.8,
            0.05,
            0.3,
          )
        b.home()
      })
  }
  void land
}

// ---- Motion ----------------------------------------------------------------

const part = (o: T.Object3D, name: string) => o.getObjectByName(name)!

export function buildHazards(track: GpTrack, phone: boolean) {
  const root = new T.Group()
  root.matrixAutoUpdate = false
  const flumeDef = track.hazards.find((h) => h.kind === 'flume')!
  const logDef = track.hazards.find((h) => h.kind === 'log')!
  const cast = {
    train: actor(train, phone, 26),
    gate: actor(gate, phone, 16),
    ranger: actor(ranger, phone, 3),
    logs: actor(logs(3, logDef.c, 1.9), phone, 16),
    pinecones: actor(pinecones, phone, 18),
    squirrels: actor(squirrels, phone, 16),
    elk: actor(elk, phone, 14),
    bigfoot: actor(bigfoot, phone, 5),
    eagle: actor(eagle, phone, 5),
    salmonA: actor(salmon, phone, 5),
    salmonB: actor(salmon, phone, 5),
    flume: actor(logs(1, flumeDef.c, 2), phone, 5),
    saw: actor(saw, phone, 3),
    drone: actor(drone, phone, 3),
  }
  for (const a of Object.values(cast)) a.rig.addTo(root)
  const steps = new Map<string, { x: number; z: number; d: number }>()
  const stride = (key: string, x: number, z: number) => {
    let s = steps.get(key)
    if (!s) steps.set(key, (s = { x, z, d: 0 }))
    const d = Math.hypot(x - s.x, z - s.z)
    if (d < 6) s.d += d
    s.x = x
    s.z = z
    return s.d
  }
  const put = (o: T.Object3D, p: GpHazardPose, turn = 0) => {
    o.position.set(p.x, p.y, p.z)
    o.rotation.set(0, -p.yaw + turn, 0)
  }

  // The gates and the squirrels stay where they are.
  const crossing = track.hazards.find((h) => h.kind === 'train')!
  for (let g = 0; g < 2; g++) {
    const post = part(cast.gate.rig.root, `post${g}`)
    const q = track.samples[Math.round((crossing.s - 5) / 2)]
    const side = g ? 1 : -1
    const lat = side * (reach(q, side) + 0.8)
    post.position.set(q.x - q.nx * lat, q.y - 0.3, q.z - q.nz * lat)
    post.rotation.y = -q.yaw
    if (g) part(post, 'arm').scale.x = -1
  }
  cast.gate.at.copy(part(cast.gate.rig.root, 'post0').position)
  const cones = track.hazards.filter((h) => h.kind === 'pinecone')
  cones.forEach((h, i) => {
    const o = cast.squirrels.rig.root.children[i]
    const q = at(track, h.s, h.a)
    o.position.set(q.x, q.y + 9.42 + Math.abs(h.a) * 0.07, q.z)
    // Face the drivers who are coming.
    o.rotation.y = -q.yaw
  })
  cast.squirrels.at.copy(cast.squirrels.rig.root.children[1].position)
  cast.pinecones.at.copy(cast.squirrels.at)

  function gallop(o: T.Object3D, gait: number, power: number) {
    part(o, 'body').position.y = Math.abs(Math.sin(gait)) * 0.14 * power
    const head = part(o, 'head')
    head.rotation.x = Math.sin(gait * 2) * 0.1 * power
    for (let k = 0; k < 4; k++)
      part(o, `leg${k}`).rotation.x =
        Math.sin(gait + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.7 * power
  }

  function onTrain(p: GpHazardPose, tick: number, t: number) {
    const a = cast.train
    a.live = p.cue || p.active
    a.at.set(p.x, p.y, p.z)
    a.radius = p.halfLength + 6
    const o = a.rig.root
    o.position.set(
      p.x + Math.sin(p.yaw) * (p.trainOffset ?? 0),
      p.y + 0.26,
      p.z - Math.cos(p.yaw) * (p.trainOffset ?? 0),
    )
    a.at.copy(o.position)
    o.rotation.y = -p.yaw
    const cars = Math.round((p.halfLength * 2) / CAR) - 1
    part(o, 'engine').position.z = -p.halfLength + CAR / 2
    for (let i = 0; i < 5; i++) {
      // The caboose always comes last.
      const slot = i === 4 ? cars : i + 1
      const car = part(o, `car${i}`)
      car.visible = i === 4 || i + 1 < cars
      car.position.z = -p.halfLength + CAR / 2 + slot * CAR
      car.rotation.z = Math.sin(t * 7 + i) * 0.012
      part(car, 'riders').position.y =
        2.5 + Math.max(0, Math.sin(t * 6 + i * 1.7)) * 0.16
    }
    const shut = p.cue || p.active ? (p.gateClosure ?? 0) : 0
    const flash = Math.floor(tick / 18) % 2
    cast.gate.live = true
    for (let g = 0; g < 2; g++) {
      const post = part(cast.gate.rig.root, `post${g}`)
      part(post, 'arm').rotation.z = (1 - shut) * 1.36 * (g ? -1 : 1)
      for (let k = 0; k < 2; k++)
        part(post, `lamp${k}`).visible = (p.cue || p.active) && flash === k
    }
  }

  return {
    root,
    /** Returns the poses, so that effects need not ask again. */
    update(tick: number, on: boolean, lap: number, t: number, klass: GpClass) {
      const poses = hazardPoseLap(track, tick, on, lap, klass)
      for (const a of Object.values(cast)) a.live = false
      let logI = 0
      let coneI = 0
      let elkI = 0
      let fishI = 0
      for (const p of poses) {
        const seen = p.active || p.cue
        switch (p.kind) {
          case 'train':
            onTrain(p, tick, t)
            break
          case 'ranger': {
            const a = cast.ranger
            a.live = true
            a.at.set(p.x, p.y, p.z)
            put(a.rig.root, p)
            const o = a.rig.root
            const arm = part(o, 'right').rotation
            // Paddle up while a train is on its way, a wave otherwise.
            arm.x = seen ? Math.PI : 0.2
            arm.z = seen ? Math.sin(t * 7) * 0.22 : 0
            part(o, 'left').rotation.z = seen
              ? -0.3
              : -2.5 + Math.sin(t * 5) * 0.4
            break
          }
          case 'log':
          case 'flume': {
            const flume = p.kind === 'flume'
            const a = flume ? cast.flume : cast.logs
            const o = a.rig.root.children[flume ? 0 : logI++]
            o.visible = seen
            put(o, p)
            // Rolls sideways: its axle points along the road.
            o.rotation.y = -p.yaw + HALF
            if (flume) o.position.y += p.active ? 0.2 : 1.1
            const roll = o.children[0]
            roll.rotation.x = -p.lateral / p.radius
            if (p.cue) {
              o.position.y += Math.abs(Math.sin(t * 14)) * 0.14
              roll.rotation.x += Math.sin(t * 20) * 0.1
            }
            if (seen) a.live = true
            if (logI === 2 || flume) a.at.copy(o.position)
            break
          }
          case 'pinecone': {
            const o = cast.pinecones.rig.root.children[coneI]
            const thrower = cast.squirrels.rig.root.children[coneI++]
            o.visible = seen
            put(o, p)
            o.children[0].rotation.x = p.active ? -tick * 0.2 : 0
            o.scale.setScalar(p.cue ? 0.75 : 1)
            cast.squirrels.live = true
            thrower.rotation.x = p.cue ? Math.sin(t * 24) * 0.12 : 0
            part(thrower, 'tail').rotation.x = Math.sin(t * 4 + coneI) * 0.25
            if (seen) cast.pinecones.live = true
            break
          }
          case 'elk': {
            const o = cast.elk.rig.root.children[elkI++]
            o.visible = seen
            put(o, p)
            const d = stride(`elk${elkI}`, p.x, p.z)
            gallop(o, d * 1.5 + elkI, p.active ? 1 : 0)
            // It paws the ground before it runs.
            if (p.cue) part(o, 'leg1').rotation.x = Math.sin(t * 9) * 0.5
            o.position.y += p.active ? Math.abs(Math.sin(d * 1.5)) * 0.12 : 0
            if (seen) cast.elk.live = true
            if (elkI === 1) cast.elk.at.set(p.x, p.y, p.z)
            break
          }
          case 'bigfoot': {
            const a = cast.bigfoot
            a.live = seen
            const o = a.rig.root
            a.at.set(p.x, p.y, p.z)
            put(o, p)
            const d = stride('foot', p.x, p.z)
            const walk = Math.sin(d * 1.7)
            // He stops in the middle of the road to stamp.
            const still = p.active && Math.abs(p.lateral - 3) < 0.01
            const stamp = still ? Math.max(0, Math.sin(t * 7.6)) : 0
            o.rotation.y = -p.yaw + (still ? Math.PI : -HALF)
            part(o, 'legL').rotation.x = still ? 0 : walk * 0.6
            part(o, 'legR').rotation.x = still ? stamp * 0.9 : -walk * 0.6
            part(o, 'armL').rotation.x = still ? 2.7 : -walk * 0.6
            part(o, 'armR').rotation.x = still ? 2.7 : walk * 0.6
            part(o, 'head').rotation.y = p.cue ? Math.sin(t * 6) * 0.4 : 0
            o.position.y += stamp * 0.3
            break
          }
          case 'eagle': {
            const a = cast.eagle
            a.live = on
            const o = a.rig.root
            a.at.set(p.x, p.y, p.z)
            put(o, p)
            const dive = p.active ? 1 : 0
            const flap = Math.sin(t * (dive ? 3 : 7)) * (dive ? 0.12 : 0.5)
            o.rotation.set(dive ? -0.5 : 0, -p.yaw, dive ? 0 : 0.35)
            for (const s of ['wingL', 'wingR']) {
              const way = s === 'wingL' ? -1 : 1
              part(o, s).rotation.set(0, dive * way * -0.6, way * flap)
              part(part(o, s), 'tip').rotation.z = way * flap * 0.8
            }
            break
          }
          case 'salmon': {
            const a = fishI++ ? cast.salmonB : cast.salmonA
            a.live = seen
            const o = a.rig.root
            a.at.set(p.x, p.y, p.z)
            put(o, p)
            o.children.forEach((f, i) => {
              const w = Math.sin(t * 13 + i * 1.4)
              f.rotation.y = w * 0.12
              part(f, 'tail').rotation.y = -w * 0.6
            })
            break
          }
          case 'saw': {
            const a = cast.saw
            a.live = on
            a.at.set(p.x, p.y, p.z)
            put(a.rig.root, p)
            part(a.rig.root, 'blade').rotation.x = -t * 17
            break
          }
          case 'drone': {
            const a = cast.drone
            a.live = true
            a.at.set(p.x, p.y, p.z)
            put(a.rig.root, p, Math.sin(t * 0.6) * 0.5)
            a.rig.root.position.y += Math.sin(t * 1.7) * 0.3
            a.rig.root.children.forEach((o) => {
              if (o.name === 'rotor') o.rotation.y = t * 30
            })
            break
          }
        }
      }
      for (const a of Object.values(cast)) if (a.live) a.rig.pose()
      return poses
    },
    /** Shows the hazards near this camera, distant ones in less detail. */
    view(
      cam: T.PerspectiveCamera,
      frustum: T.Frustum,
      fogFar: number,
      detail: number,
    ) {
      const ball = new T.Sphere()
      for (const a of Object.values(cast)) {
        const d = a.at.distanceTo(cam.position) - a.radius
        ball.center.copy(a.at)
        ball.radius = a.radius
        const show = a.live && d < fogFar && frustum.intersectsSphere(ball)
        a.rig.show(!show ? -1 : d < detail || a.rig.meshes.length < 2 ? 0 : 1)
      }
    },
  }
}
