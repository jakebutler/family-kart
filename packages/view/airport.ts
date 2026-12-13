import * as T from 'three'
import { pose, type Race } from '../sim'
import type { RaceRoute } from '../routes'
import { group, part, disc, plate, sides, soft } from './garage'
import { box, batch } from './geometry'
import { station, panel, beside, type DistrictPlan } from './district'

const cream = '#f6faff',
  navy = '#1d2c54',
  sky = '#62d5fa',
  red = '#ff3829',
  blue = '#1b6bca',
  yellow = '#ffb921'

/** Local +X points toward the front. Body width is 1.56m, length 3.48m. */
export function shuttle(g: T.Group) {
  soft(g, yellow, 0, 0.7, 0, 3.48, 0.89, 1.56, 0.15)
  soft(g, cream, -0.12, 1.22, 0, 3.08, 1.3, 1.49, 0.14)
  box(g, navy, -0.12, 1.36, 0, 3.1, 0.68, 1.51)
  box(g, sky, 1.45, 1.45, 0, 0.06, 0.35, 1.32).rotation.z = 0.06
  box(g, blue, 0, 0.75, 0, 3.49, 0.22, 1.58)
  box(g, cream, 1.73, 0.36, 0, 0.09, 0.12, 1.54)
  box(g, '#ffc630', -0.11, 1.945, 0, 0.63, 0.19, 0.74)
  for (const side of sides) {
    box(g, cream, 1.75, 0.62, 0.54 * side, 0.08, 0.22, 0.28)
    box(g, red, -1.74, 0.62, 0.58 * side, 0.08, 0.26, 0.24)
    box(g, cream, -0.12, 1.77, 0.76 * side, 3.04, 0.17, 0.078)
    for (let i = -1; i < 3; i++) {
      box(g, sky, -0.43 + i * 0.72, 1.49, 0.76 * side, 0.61, 0.28, 0.02)
      box(g, cream, -0.78 + i * 0.72, 1.34, 0.76 * side, 0.07, 0.66, 0.04)
    }
    for (const dx of [-1.07, 1.07]) {
      disc(g, navy, dx, 0.34, side * 0.74, 0.34, 0.17)
      disc(g, cream, dx, 0.34, side * 0.83, 0.18, 0.04)
    }
  }
}

function tower(g: T.Group) {
  g.scale.setScalar(0.72)
  const level = (r: number, b: number, y: number, h: number, c: string) =>
    part(g, c, new T.CylinderGeometry(r, b, h, 10), 0, y, 0)
  level(2.3, 4.2, 9, 18, '#cfd9e7')
  level(4, 3, 5, 2, blue)
  for (const i of sides) {
    box(g, cream, i * 1.96, 10, 1.6, 0.6, 20, 1.12)
    box(g, navy, i * 0.88, 9, 3, 0.51, 16, 0.47)
  }
  level(6, 2.2, 18, 3.6, cream)
  level(6, 6, 19.7, 0.46, red)
  level(5.2, 4.24, 21.5, 3.54, navy)
  level(5.36, 4.8, 22.15, 1.72, sky)
  level(6, 6.25, 23.44, 0.68, cream)
  level(3.66, 4.14, 24.3, 1.08, blue)
  for (let j = 0; j < 10; j++) {
    const p = group(g, 0, 0, 0)
    p.rotation.y = (j * Math.PI) / 5
    box(p, navy, 0, 21.56, 4.93, 0.27, 3.28, 0.34).rotation.x = 0.3
    box(p, red, 0, 24, 5.33, 0.22, 0.46, 0.21)
  }
  level(0.14, 0.21, 26.3, 4, navy)
  box(g, red, 0, 28.5, 0, 0.43, 0.54, 0.45)
  box(g, cream, 0, 25.45, 0, 5.61, 0.66, 0.44)
}
function terminal(g: T.Group) {
  box(g, cream, 0, 4, 0, 26, 8, 9)
  box(g, navy, 0, 4.7, 4.5, 25.98, 5.82, 0.2)
  box(g, '#2699ea', 0, 5.92, 4.65, 25.8, 2.66, 0.11)
  box(g, sky, 0, 6.44, 4.71, 25.77, 0.56, 0.07)
  for (let i = -6; i <= 6; i++) {
    box(g, cream, i * 2, 4.41, 4.79, 0.13, 6.95, 0.18)
    box(g, cream, i * 2, 2, 4.93, 0.14, 4, 0.18)
  }
  box(g, blue, 0, 4.04, 5.2, 26.3, 0.68, 3.14)
  box(g, yellow, 0, 3.75, 6.8, 26.31, 0.12, 0.1)
  for (const side of sides) {
    box(g, cream, 6.71 * side, 8.74, 0, 13.7, 0.83, 12).rotation.z =
      0.132 * side
    box(g, blue, 6.71 * side, 8.78, 5.99, 13.82, 0.34, 0.26).rotation.z =
      0.132 * side
  }
  box(g, navy, 0, 8.8, 6.05, 7.5, 2.1, 0.26)
  panel(g, 0, 8.8, 6.2, 7.24, 1.83, (c) => {
    c.fillStyle = navy
    c.fillRect(0, 0, 512, 128)
    c.fillStyle = cream
    c.font = 'italic 900 94px sans-serif'
    c.textAlign = 'center'
    c.fillText('L A X', 256, 99)
  })
}

function saucer(g: T.Group) {
  // Suspended restaurant and intersecting white arches at the airport.
  for (const angle of [0, Math.PI / 2]) {
    const span = group(g, 0, 0, 0)
    span.rotation.y = angle
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * (i + 0.5)) / 24
      const dx = -13 * Math.sin(a),
        dy = 16 * Math.cos(a)
      const post = box(
        span,
        cream,
        13 * Math.cos(a),
        16 * Math.sin(a),
        0,
        Math.hypot(dx, dy) * 0.136,
        0.96,
        1.12,
      )
      post.rotation.z = Math.atan2(dy, dx)
    }
  }
  for (const [a, b, h, y, c] of [
    [1, 2, 9, 4.5, '#adbcd4'],
    [7, 1, 2, 7.28, cream],
    [7.35, 7.2, 1.55, 9, navy],
    [7.22, 8.3, 0.51, 10.05, cream],
    [7.2, 8.5, 0.24, 9.8, red],
  ] as const)
    part(g, c, new T.CylinderGeometry(a, b, h, 24), 0, y, 0)
  for (let i = 0; i < 30; i++) {
    const a = group(g, 0, 0, 0)
    a.rotation.y = (i * Math.PI) / 15
    box(a, sky, 0, 9, 7.28, 1.24, 0.87, 0.17)
  }
}

function airliner(g: T.Group) {
  // Local +X points toward the nose. A swept wing tapers into a folded winglet.
  const body = (
    x: number,
    y: number,
    h: number,
    rear: number,
    front: number,
    c: string,
  ) => {
    const m = part(g, c, new T.CylinderGeometry(front, rear, h, 14), x, y, 0)
    m.rotation.z = -Math.PI / 2
    return m
  }
  body(1, 0, 15, 1.61, 1.61, cream)
  body(9.65, 0, 2.35, 1.61, 0.96, cream)
  body(11.17, -0.08, 0.92, 1.01, 0.49, cream)
  body(11.72, -0.12, 0.21, 0.49, 0.22, cream)
  body(-9.3, 0.28, 6, 0.39, 1.65, cream).rotation.z = -Math.PI / 2 - 0.1
  plate(g, blue, -10, 0.78, 0, [-2, 0, -3.25, 5.11, -1.73, 5.11, 2.51, 0], 0.34)
  plate(
    g,
    red,
    -10,
    0.78,
    0,
    [-3.24, 5.12, -1.74, 5.12, -0.91, 4.11, -3, 4.11],
    0.39,
  )
  box(g, sky, 1, -0.58, 0, 15, 0.63, 3.14)
  box(g, blue, 1, -1.04, 0, 15, 0.39, 2.52)
  box(g, navy, 9.44, 0.62, 0, 1.73, 0.59, 2.61)
  for (const i of sides) {
    for (let j = -6; j <= 7; j++)
      box(g, navy, j + 0.35, 0.31, i * 1.56, 0.48, 0.43, 0.12)
    const wing = group(g, 0, -0.68, 0)
    wing.rotation.x = (i * Math.PI) / 2
    plate(
      wing,
      '#e3eafe',
      0,
      0,
      0,
      [-2.5, 1.15, 3, 1.15, -3.4, 11.74, -5.28, 11.74],
      0.27,
    )
    plate(
      wing,
      blue,
      0,
      0,
      0,
      [-3.73, 9, -1.77, 9, -3.38, 11.76, -5.29, 11.76],
      0.29,
    )
    box(g, red, -4.42, 0.03, i * 11.79, 1.71, 1.5, 0.24).rotation.z = 0.28
    plate(
      wing,
      cream,
      0,
      1,
      -0.92 * i,
      [-12, 0.27, -8, 0.27, -10.21, 4.31, -12.25, 4.31],
      0.25,
    )
    box(g, cream, 0.47, -1.16, i * 4.64, 0.84, 1.6, 0.25)
    for (const [x, r, w, c] of [
      [1, 0.97, 2.76, blue],
      [2.34, 0.99, 0.29, cream],
      [2.51, 0.79, 0.12, navy],
      [2.59, 0.23, 0.13, sky],
      [-0.5, 0.73, 0.62, navy],
    ] as const)
      disc(g, c, x, -1.91, i * 4.64, r, w, 12, true)
  }
}

export function airTraffic(parent: T.Group, r: RaceRoute) {
  const flights = [
    station(r, 'Runway 25L', 0.25),
    station(r, 'Terminal Loop', 0.6),
  ]
  const jets = flights.map((s, i) => {
    const p = pose(s)
    const anchor = group(parent, p.x, 0, p.z)
    anchor.rotation.y = -p.yaw
    const jet = group(anchor, 0, 0, 0)
    airliner(jet)
    batch(jet)
    jet.rotation.y = i ? Math.PI + 0.19 : -0.11
    jet.rotation.z = 0.13
    return jet
  })
  return (race: Race) => {
    for (const [i, jet] of jets.entries()) {
      // Phase the first pass to meet the pack entering the straight.
      const t = race.tick / 60 - flights[i] / 16.5 + 2.15
      const d = ((((t % 11) + 16.5) % 11) - 5.5) * 31
      jet.position.set(
        (i ? -1 : 1) * d,
        Math.max(12.5, 13 + d * 0.125),
        d * (i ? 0.19 : 0.11),
      )
    }
  }
}

export function airport(plan: DistrictPlan) {
  const { route: r, section, lots, instance } = plan
  const runway = station(r, 'Runway 25L', 0.25)
  const start = Math.max(
    10,
    Math.min(station(r, 'Imperial Highway', 0.1), runway) - 18,
  )
  const end = Math.min(
    r.length - 20,
    Math.max(
      station(r, 'Airport Express', 0.8),
      station(r, 'Baggage Claim', 0.7),
    ) + 32,
  )
  runwayGate(plan, Math.max(8, runway - 91))
  beside(plan, station(r, 'Control Tower', 0.3), 1, 19, 7, tower)
  beside(plan, station(r, 'LAX', 0.42), -1, 25, 14, saucer)
  for (const name of ['Terminal Loop', 'Baggage Claim']) {
    const s = station(r, name, 0.6)
    beside(plan, s, 1, 23, 14, terminal)
  }
  for (const h of r.hazards) {
    if (h.kind !== 'traffic') continue
    const p = pose(h.s)
    const g = group(section(h.s), p.x, 0, p.z)
    g.rotation.y = -p.yaw
    for (const sign of sides) {
      for (let j = 0; j < 6; j++)
        box(
          g,
          yellow,
          sign * (j + 0.48) * 0.87,
          0.036,
          sign * 1.35,
          0.54,
          0.012,
          0.17,
        )
      for (const side of sides) {
        const x = side * 8.7
        box(g, navy, x, 1.57, sign * 2, 0.17, 3.14, 0.17)
        box(g, navy, x, 3.05, sign * 2, 0.99, 0.69, 0.31)
        for (const i of sides)
          disc(g, red, x + 0.22 * i, 3.05, sign * 2 + 0.18, 0.18, 0.09)
      }
      lots.reserve(pose(h.s, sign * 9), 3.5)
    }
  }
  for (let s = start, k = 0; s < end; s += 5, k++) {
    for (const side of sides) {
      const p = pose(s, side * 6.1)
      const g = group(section(s), p.x, 0, p.z)
      g.rotation.y = -p.yaw
      // Apron markings, guard lines and expansion joints.
      const edge = group(g, side * 6, 0, 0)
      box(edge, navy, 0, 0.001, 0, 0.32, 0.005, 5)
      box(edge, yellow, 0, 0.009, 0, 0.16, 0.005, 5)
      box(edge, '#8593b3', side * 9, 0.002, 0, 18, 0.004, 0.071)
      if (k % 2 === 0) box(edge, cream, side * 2.1, 0.008, 0, 0.22, 0.006, 2.82)
      if (k % 4 === 0) {
        box(edge, '#788eaa', -1.36 * side, 0.006, 1.5, 1.45, 0.009, 4.12)
      }
      box(g, navy, 0, 0.24, 0, 0.3, 0.23, 0.7)
      box(g, k % 3 === 0 ? yellow : '#27f2ff', 0, 0.43, 0, 0.28, 0.21, 0.55)
      if (k % 4 === 0) {
        const post = pose(s, side * 10.3)
        if (lots.space(post, 1) > 0.99) {
          lots.reserve(post, 1)
          const mast = group(section(s), post.x, 0, post.z)
          mast.rotation.y = -p.yaw
          box(mast, navy, 0, 0.57, 0, 0.59, 1.14, 0.59)
          box(
            mast,
            [sky, '#d366ff', '#23ceb2', blue, '#ec5daf'][Math.floor(k / 4) % 5],
            0,
            5.15,
            0,
            0.6,
            8 + (k % 5),
            0.62,
          )
          box(mast, cream, 0, 9.13 + (k % 5) / 2, 0, 0.63, 0.32, 0.66)
        }
      }
      if (k % 9 === (side === 1 ? 1 : 5)) {
        const point = pose(s, side * 14.3)
        if (lots.space(point, 2) === 2) {
          instance(
            s,
            'luggage',
            baggageCart,
            point,
            -p.yaw - (side * Math.PI) / 2,
          )
          lots.reserve(point, 2)
        }
      }
      if (k % 19 === (side === 1 ? 7 : 12)) {
        const point = pose(s, side * 26)
        if (lots.space(point, 15) === 15) {
          instance(
            s,
            'jet',
            (model) => {
              const plane = group(model, 0, 4.06, 0)
              airliner(plane)
              for (const pos of [7.22, -1.84]) {
                box(model, navy, pos, 1.6, 0, 0.18, 2.43, 0.18)
                disc(model, navy, pos, 0.61, 0, 0.61, 0.92)
              }
              box(model, '#8292ad', 0, 0.004, 0, 25, 0.009, 9)
            },
            point,
            -p.yaw - side * 0.79,
          )
          lots.reserve(point, 15)
        }
      }
      if (k % 7 === 3) {
        const point = pose(s, side * 35)
        if (lots.space(point, 14) >= 14) {
          instance(s, 'concourse', hangar, point, -p.yaw - (side * Math.PI) / 2)
          lots.reserve(point, 14)
        }
      }
    }
  }
  return (s: number) => s >= start && s < end
}
function hangar(g: T.Group) {
  box(g, '#b5cae4', 0, 3, 0, 22, 6, 11)
  box(g, navy, 0, 2.67, 5.6, 18, 5.33, 0.23)
  for (let j = -3; j <= 3; j++)
    box(g, sky, 2.55 * j, 4.38, 5.72, 2.15, 0.78, 0.12)
  box(g, cream, 0, 6.2, 0, 23, 0.42, 12)
  box(g, blue, 0, 5.8, 5.86, 22.9, 0.6, 0.2)
}

function baggageCart(g: T.Group) {
  box(g, navy, 0, 0.49, 0, 3.16, 0.33, 1.32)
  for (const i of sides) {
    box(g, cream, i * 1.37, 1.12, 0, 0.12, 1.25, 1.33)
    for (const j of sides) {
      disc(g, navy, 1.01 * i, 0.31, j * 0.59, 0.31, 0.23, 8)
      disc(g, cream, 1.01 * i, 0.31, j * 0.73, 0.16, 0.09, 8)
    }
  }
  for (let i = 0; i < 4; i++) {
    box(
      g,
      [red, blue, yellow, '#43b693'][i],
      1.01 - 0.66 * i,
      0.96,
      0,
      0.6,
      0.75,
      1.18,
    )
    box(g, cream, 1.01 - 0.66 * i, 0.96, 0, 0.089, 0.77, 1.21)
    box(g, navy, 1.01 - 0.66 * i, 1.36, 0, 0.26, 0.14, 0.28)
  }
  box(g, red, -0.35, 1.57, 0, 1.2, 0.43, 1.19)
  box(g, navy, -0.35, 1.57, 0, 0.14, 0.47, 1.21)
  box(g, navy, 0, 1.8, 0, 3.17, 0.12, 1.47)
  box(g, yellow, 0, 1.89, 0, 3.21, 0.07, 1.5)
}
function runwayGate(plan: DistrictPlan, s: number) {
  const p = pose(s),
    g = group(plan.section(s), p.x, 0, p.z)
  g.rotation.y = -p.yaw
  for (const side of sides) {
    box(g, navy, side * 7.05, 3.4, 0, 0.36, 6.8, 0.35)
    box(g, yellow, side * 7.05, 1, 0, 0.64, 2, 0.63)
    for (let j = 0; j < 4; j++)
      box(g, navy, side * 7.05, 0.34 + j * 0.47, 0, 0.67, 0.22, 0.67)
    panel(g, side * 3.48, 6.42, 0.29, 6.66, 1.69, (c) => {
      const label = side < 0 ? 'TERMINALS' : '25L'
      c.fillStyle = side < 0 ? blue : red
      c.fillRect(0, 0, 512, 128)
      c.fillStyle = cream
      c.font = '900 82px sans-serif'
      c.textAlign = 'center'
      c.fillText(label, 256, 96, 456)
    })
    plan.lots.reserve(pose(s, side * 7.05), 1.45)
  }
  box(g, navy, 0, 6.42, 0, 14.61, 2.06, 0.49)
  box(g, cream, 0, 7.54, 0, 14.68, 0.16, 0.6)
}
