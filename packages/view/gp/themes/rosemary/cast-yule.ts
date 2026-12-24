import type { Role } from '../../cast'
import { blend, egg, pill, twin } from '../../../cast/anatomy'
import {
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
  limb,
  max,
  min,
  mix,
  model,
  named,
  paint,
  PI,
  rise,
  sin,
  split,
  sway,
  wet,
  wood,
} from './critter'
import { KICK } from '../../../../gp/courses/rosemary'

/** What moves on the last hundred metres before the chimney. */

const BROWN = '#a86a38'
const PALE = '#f0d8b0'
const DARK = '#5a3620'
const RED = '#e5243a'
const BULBS = ['#ff4438', '#ffd23c', '#31d67b', '#4aa3ff', '#ff7ac4']

/**
 * One of eight, off duty. He stands with his back to the road, looks over his
 * shoulder and kicks. The road is at -z.
 */
const reindeer = model(
  2.1,
  (root) => {
    const body = named(limb(root, 0, 0, 0), 'body')
    limb(body, 0, 0, 0, (c) => {
      fuzz(c, 0.05).sculpt(
        (x, y, z) =>
          mix(
            BROWN,
            PALE,
            max(
              rise(1.0, 0.7, y),
              // A pale seat, as they have.
              rise(-0.35, -0.6, z) * rise(0.34, 0.14, Math.abs(x)),
            ),
          ),
        blend(
          0.2,
          egg(0, 1.12, 0, 0.42, 0.42, 0.72),
          egg(0, 1.16, -0.42, 0.4, 0.42, 0.4),
          egg(0, 1.2, 0.5, 0.36, 0.42, 0.36),
          pill([0, 1.35, 0.62], [0, 1.85, 0.72], 0.24, 0.19),
        ),
        [0, 1.2, 0.1],
        1.5,
        { fine: 1.3 },
      )
      // Front legs.
      c.both((p) => {
        fuzz(p, 0.025).skin(BROWN, [
          [0.2, 1.0, 0.5, 0.15],
          [0.21, 0.6, 0.5, 0.09],
          [0.21, 0.2, 0.52, 0.075],
          [0.21, 0.1, 0.52, 0.08],
        ])
        wet(p, 0.5).ball(DARK, 0.21, 0.07, 0.5, 0.1, 0.09, 0.13)
      })
      // A blanket with bells along its hem.
      cloth(c, 0.4).skin(
        RED,
        [
          [0, 1.14, -0.28, 0.44, 0.45],
          [0, 1.15, 0, 0.455, 0.465],
          [0, 1.17, 0.26, 0.43, 0.45],
        ],
        { steps: 10, sides: 26 },
      )
      for (const z of [-0.3, 0.28])
        for (let k = 0; k < 11; k++) {
          const a = -1.7 + (k / 10) * 3.4
          brass(c).ball('#f5cf6a', sin(a) * 0.47, 1.16 + cos(a) * 0.48, z, 0.05)
        }
      fuzz(c, 0.05).ball(PALE, 0, 1.38, -0.8, 0.13, 0.17, 0.12)
    })
    // The legs that matter.
    for (const s of [1, -1]) {
      const thigh = named(limb(body, s * 0.22, 1.1, -0.42), `leg${s}`)
      limb(thigh, 0, 0, 0, (c) => {
        fuzz(c, 0.035).skin(
          (u) => mix(BROWN, DARK, u * 0.4),
          [
            [0, 0.05, 0, 0.22, 0.24],
            [0, -0.3, -0.04, 0.16, 0.18],
            [0, -0.5, -0.1, 0.1, 0.11],
          ],
          { steps: 10 },
        )
      })
      const shin = named(limb(thigh, 0, -0.5, -0.1), `shin${s}`)
      limb(shin, 0, 0, 0, (c) => {
        fuzz(c, 0.025).skin(BROWN, [
          [0, 0, 0, 0.1],
          [0, -0.26, 0.06, 0.075],
          [0, -0.48, 0.08, 0.08],
        ])
        cloth(c, 0.3).hoop(
          s > 0 ? '#2fae5e' : RED,
          0,
          -0.36,
          0.07,
          0.085,
          0.03,
          { x: PI / 2 },
        )
        wet(c, 0.5).ball(DARK, 0, -0.54, 0.05, 0.11, 0.1, 0.15)
      })
    }
    // His head is turned round to see whom he hits.
    const head = named(limb(body, 0, 1.92, 0.7), 'head')
    limb(head, 0, 0, 0, (c) => {
      fuzz(c, 0.035).sculpt(
        (x, y, z) =>
          mix(BROWN, PALE, max(rise(-0.3, -0.5, z), rise(0, -0.16, y))),
        blend(
          0.12,
          egg(0, 0.06, 0, 0.27, 0.27, 0.28),
          pill([0, 0, -0.14], [0, -0.06, -0.5], 0.19, 0.15),
          twin(pill([0.2, 0.2, 0.06], [0.5, 0.26, 0.1], 0.09, 0.05)),
        ),
        [0, 0.05, -0.1],
        0.7,
        { fine: 1.4 },
      )
      glow(c, 0.9).ball('#ff2f2f', 0, 0.02, -0.66, 0.12)
      cloth(c, 0.4).hoop('#2fae5e', 0, -0.26, 0.06, 0.24, 0.07, {
        x: PI / 2 + 0.2,
      })
      brass(c).ball('#ffd76a', 0, -0.36, -0.2, 0.1)
      // Antlers, and what the children hung in them.
      c.both((p, side) => {
        const w = wood(p, 0.5)
        const beam: [number, number, number, number][] = [
          [0.1, 0.24, 0.06, 0.05],
          [0.26, 0.5, 0.14, 0.045],
          [0.46, 0.72, 0.12, 0.04],
          [0.52, 1.02, 0.04, 0.02],
        ]
        w.skin('#d9b98a', beam, { steps: 14, sides: 8 })
        w.skin(
          '#d9b98a',
          [
            [0.26, 0.5, 0.14, 0.035],
            [0.3, 0.68, -0.08, 0.015],
          ],
          { steps: 5, sides: 7 },
        )
        w.skin(
          '#d9b98a',
          [
            [0.46, 0.72, 0.12, 0.035],
            [0.7, 0.88, 0.06, 0.015],
          ],
          { steps: 5, sides: 7 },
        )
        void side
        for (let k = 0; k < 4; k++)
          glow(p, 0.8).ball(
            BULBS[k],
            0.24 + k * 0.1,
            0.42 + k * 0.14,
            0.06 - k * 0.02,
            0.055,
            0.075,
            0.055,
          )
      })
    })
    eyes(head, {
      at: [0.16, 0.14, -0.2],
      r: 0.105,
      iris: '#3a2214',
      lid: BROWN,
      out: 0.35,
    })
  },
  { furry: true, weave: 1.3 },
)

/** A present that fell off the sleigh and is on its way down again. */
const parcel = (paper: string, dots: string, ribbon: string) =>
  model(1.5, (root) => {
    const all = named(limb(root, 0, 0, 0), 'all')
    limb(all, 0, 0, 0, (c) => {
      paint(c, 0.1).sculpt(
        (x, y, z) =>
          split(
            paper,
            dots,
            (0.13 -
              Math.hypot(
                (((x + z) * 1.6 + 9) % 0.6) - 0.3,
                ((y * 1.6 + 9) % 0.6) - 0.3,
              )) *
              9,
          ),
        (x, y, z) => {
          const q = [
            Math.abs(x) - 0.62,
            Math.abs(y - 0.72) - 0.56,
            Math.abs(z) - 0.62,
          ]
          return (
            Math.hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) +
            min(0, max(q[0], q[1], q[2])) -
            0.08
          )
        },
        [0, 0.72, 0],
        1.1,
        { fine: 1.4 },
      )
      const satin = cloth(c, 0.2)
      satin.soft(ribbon, 0, 0.72, 0, 0.26, 1.31, 1.43, 0.03)
      satin.soft(ribbon, 0, 0.72, 0, 1.43, 1.31, 0.26, 0.03)
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * PI * 2
        satin.skin(
          ribbon,
          [
            [0, 1.36, 0, 0.1, 0.03],
            [sin(a) * 0.3, 1.66, cos(a) * 0.3, 0.14, 0.03],
            [sin(a) * 0.52, 1.6, cos(a) * 0.52, 0.13, 0.03],
            [sin(a) * 0.3, 1.38, cos(a) * 0.3, 0.06, 0.03],
          ],
          { steps: 10, sides: 8, across: [cos(a), 0, -sin(a)] },
        )
      }
      satin.ball(ribbon, 0, 1.44, 0, 0.13)
      // Snow it has picked up.
      fuzz(c, 0.02).ball('#ffffff', 0.1, 0.12, -0.66, 0.6, 0.13, 0.16)
    })
    eyes(all, {
      at: [0.3, 0.92, -0.7],
      r: 0.17,
      iris: '#2f68dc',
      lid: paper,
      out: 0.1,
    })
  })

const KINDS = [
  parcel('#e5243a', '#ffffff', '#ffd23c'),
  parcel('#2f7be0', '#ffe27a', '#ffffff'),
  parcel('#2f9f5b', '#ff9fc4', RED),
]

export const YULE: Record<string, Role> = {
  reindeer: {
    make: reindeer,
    radius: 6,
    always: true,
    reach: 170,
    play(o, p, f, m) {
      const side = p.side ?? -1
      const [turn, half] = [p.turn ?? 0, KICK / 2]
      // He stands where the bar that he swings has its pin, and stays there.
      const road = p.yaw + side * (PI / 2 - turn)
      o.position.set(p.x - sin(p.yaw) * half, p.ground, p.z + cos(p.yaw) * half)
      const out = road + (side * PI) / 2
      o.position.x += sin(out) * 1.6
      o.position.z -= cos(out) * 1.6
      o.rotation.y = -(out + PI)
      if (p.active && f.t - m.b > 1.2) m.b = f.t
      const hit = f.struck?.(p.id) ?? 0
      // He draws his knees up before he strikes.
      m.a += ((p.cue ? 1 : 0) - m.a) * min(1, f.dt * 12)
      const u = m.b ? clamp((f.t - m.b) / 0.7) : 1
      // Out at once, back in his own time.
      const kick = u < 0.18 ? u / 0.18 : 1 - rise(0.3, 1, u)
      const body = get(o, 'body')
      body.rotation.x = 0.34 * kick - 0.1 * m.a
      body.position.y = 0.35 * kick - 0.12 * m.a + 0.02 * sin(f.t * 2.4)
      for (const s of [1, -1]) {
        get(o, `leg${s}`).rotation.x = 1.62 * kick - 0.55 * m.a
        get(o, `shin${s}`).rotation.x =
          -0.25 * (1 - kick) + 0.95 * m.a * (1 - kick)
      }
      const head = get(o, 'head')
      head.rotation.set(
        -0.1 + 0.2 * kick,
        0.45 * sway(f.t, 1) * (1 - m.a),
        0.14 * sin(f.t * 1.3) + hit * 0.4,
      )
      gaze(o, f.t, { shut: kick > 0.4 ? 0.6 : 0.08, x: sway(f.t, 2) * 0.4 })
    },
  },
  ...Object.fromEntries(
    KINDS.map((make, i) => [
      `parcel${i}`,
      {
        make,
        radius: 2.4,
        reach: 150,
        play(o, p, f, m) {
          const hit = f.struck?.(p.id) ?? 0
          if (hit > 0.96) m.b = f.t
          const y = m.b ? boing(clamp(1 - (f.t - m.b) / 1.1)) : 0
          const all = get(o, 'all')
          // It slides, turns slowly, and leans into every bend.
          o.rotation.y = -p.yaw + 0.7 * sin(f.t * 1.3 + i * 2)
          all.rotation.set(0.1 * sin(f.t * 5 + i), 0, 0.14 * cos(f.t * 3.7 + i))
          all.position.y = 0.06 * Math.abs(sin(f.t * 9))
          all.scale.set(1 + y * 0.14, 1 - y * 0.2, 1 + y * 0.14)
          gaze(o, f.t, { shut: 0, x: sin(f.t * 7) * 0.4, blink: false })
        },
      } satisfies Role,
    ]),
  ),
}
