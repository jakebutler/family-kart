// The runway and all that stands around it.
import { SEGUNDO } from '../../../../gp/courses/segundo'
import { type Bag, hash, KIND } from '../../mesh'
import { lathe, plate } from '../../shapes'
import type { Stage } from '../../stage'
import { fan } from '../../kit'
import {
  across,
  anywhere,
  between,
  C,
  type Corner,
  loft,
  pave,
  stripe,
} from './draw'
import { APRON, FIELD } from './ground'
import { hangarLine } from './jumbo'
import { FLEET, parked } from './planes'

const { runway: R0, lip: LIP } = SEGUNDO

/** Where the jets come from: a hangar on either side of the runway. */
export const SHED = { s: 518, mouth: 62, deep: 42, wide: 46, high: 21 }

/** Paint on the runway. */
function markings(stage: Stage) {
  const bar = (
    s0: number,
    s1: number,
    lat0: number,
    lat1: number,
    color = '#f4f1e6',
    glow = 0,
  ) =>
    loft(
      stage,
      s0,
      s1,
      Math.min(6, s1 - s0),
      [
        [lat0, 0.035],
        [lat1, 0.035],
      ],
      () => ({ color, glow }),
    )
  // The threshold: piano keys.
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1]) {
      const a = side * (1.6 + i * 1.9)
      bar(520, 531, Math.min(a, a + side * 1.2), Math.max(a, a + side * 1.2))
    }
  for (let s = 552; s < 600; s += 12) bar(s, s + 6, -0.45, 0.45, '#f4f1e6', 0.3)
  // Lights set into the road: a white line that turns red before the lip, and
  // two rows on either side that draw together like the lines of a comic.
  for (let s = R0 + 6; s < LIP - 3; s += 4) {
    const red = s > 606 && Math.round(s / 4) % 2
    bar(s, s + 1.1, -0.2, 0.2, red ? '#ff3a24' : '#fff3c8', 1)
  }
  for (let s = 534, i = 0; s < 604; s += 6, i++)
    for (const side of [-1, 1]) {
      const a = side * (9.6 - i * 0.36)
      bar(s, s + 0.7, a - 0.7, a + 0.7, i % 3 ? '#8fe8ff' : '#ffd25a', 1)
    }
  for (const side of [-1, 1])
    for (const [s, n] of [
      [566, 3],
      [584, 2],
    ])
      for (let i = 0; i < n; i++) {
        const a = side * (4.4 + i * 1.7)
        bar(s, s + 7, Math.min(a, a + side * 1.1), Math.max(a, a + side * 1.1))
      }
  // "25" and "L", read from the slide.
  const digit = (rows: readonly string[], lat: number, s: number, u = 0.62) => {
    rows.forEach((row, j) => {
      let from = -1
      for (let i = 0; i <= row.length; i++) {
        const on = row[i] === '#'
        if (on && from < 0) from = i
        if (!on && from >= 0) {
          bar(
            s + (rows.length - 1 - j) * 1.05,
            s + (rows.length - j) * 1.05 + 0.02,
            lat + from * u,
            lat + i * u,
          )
          from = -1
        }
      }
    })
  }
  const TWO = ['####', '   #', '   #', '####', '#   ', '#   ', '####']
  const FIVE = ['####', '#   ', '#   ', '####', '   #', '   #', '####']
  const ELL = ['#   ', '#   ', '#   ', '#   ', '#   ', '#   ', '####']
  digit(TWO, -4.6, 535)
  digit(FIVE, -1.2, 535)
  digit(ELL, 2.2, 535)
}

/** Lamps along both edges, blue on the taxiways, green where it starts. */
function lights(stage: Stage) {
  const lamp = (s: number, lat: number, color: string, y: number, r = 0.24) =>
    stage.stand(across(stage, s, lat, y - between(stage, s).y), (b, far) => {
      if (!far && r > 0.2) b.box('#ffb01f', 0, 0.1, 0, 0.3, 0.3, 0.3)
      b.glow = 1
      b.lump(color, 0, 0.42, 0, r, r * 1.2, r, 1)
      b.glow = 0
    })
  for (let s = R0 + 4; s < LIP; s += 8)
    for (const side of [-1, 1]) {
      const y = between(stage, s).y + 0.44
      lamp(s, side * 14.9, s > 606 ? '#ff4a2a' : '#ffd25a', y, 0.3)
      if (Math.round((s - R0) / 8) % 2 === (side < 0 ? 0 : 1))
        stage.lamp(
          across(stage, s, side * 14.4),
          s > 606 ? '#ff5a2a' : '#ffdf9a',
          13,
          1.9,
          1.4,
        )
      if (s < 640) {
        lamp(s + 4, side * 31.4, '#2f6bff', FIELD + 0.1, 0.34)
        stage.lamp(
          across(stage, s + 4, side * 31.4, FIELD - between(stage, s + 4).y),
          '#2f6bff',
          9,
          1,
          1.2,
        )
      }
    }
  // Floodlight along the middle.
  for (let s = R0 + 8; s < 610; s += 15)
    stage.lamp(across(stage, s, 0), '#bfdcff', 14, 1, 5)
  for (let i = -6; i <= 6; i++)
    if (Math.abs(i) > 0) lamp(514.6, i * 2, '#4dff8a', 19.66, 0.16)
  // Lights that lead out over the dunes, on a pier of their own.
  for (let k = 0; k < 7; k++) {
    const p = between(stage, LIP)
    const d = 14 + k * 11
    const x = p.x + p.tx * d
    const z = p.z + p.tz * d
    const at = { ...anywhere(stage, x, null, z - 24), yaw: p.yaw }
    const top = 15 - k * 1.1
    stage.stand(at, (b, far) => {
      const h = Math.max(2, top - at.y)
      b.tube('#ff7a2f', 0, -0.6, 0, 0.3, 0, h, 0, 0.24, 5)
      b.box('#f4f1e6', 0, h, 0, 9, 0.3, 0.4)
      b.glow = 1
      for (let i = 0; i < (far ? 3 : 7); i++)
        b.lump(
          '#fff3c4',
          (i / (far ? 2 : 6) - 0.5) * 8.4,
          h + 0.4,
          0,
          0.36,
          0.36,
          0.36,
          i,
        )
      b.glow = 0
    })
  }
}

/** The end of the runway bends up like a ski jump on a steel frame. */
function jump(stage: Stage) {
  for (let s = 612; s < LIP; s += 6)
    for (const side of [-1, 1]) {
      const p = between(stage, s)
      const h = p.y - FIELD
      if (h < 1) continue
      stage.stand(across(stage, s, side * 14.7, -h), (b) => {
        b.box(C.red, 0, h / 2, 0, 0.6, h, 0.6)
        b.box(C.white, 0, h - 0.4, 0, 0.8, 0.6, 0.8)
      })
    }
  // The drop below its lip.
  stage.stand(across(stage, LIP + 1, 0), (b, far) => {
    const n = far ? 7 : 14
    for (let i = 0; i < n; i++)
      b.box(
        i % 2 ? C.yellow : '#262b34',
        ((i + 0.5) / n - 0.5) * 28,
        -4.6,
        0,
        28 / n + 0.02,
        8.6,
        0.8,
      )
  })
  // Boards count down to it.
  for (const [s, text] of [
    [562, '3'],
    [588, '2'],
    [614, '1'],
  ] as const)
    for (const side of [-1, 1]) {
      const at = across(stage, s, side * 16.6, FIELD + 2 - between(stage, s).y)
      stage.signs.add(
        text,
        { back: '#262b34', edge: '#ffc42e', ink: '#ffc42e', lit: true },
        at.x,
        at.y,
        at.z,
        at.yaw,
        3.4,
        2.6,
      )
      stage.stand(at, (b) => {
        for (const x of [-1.2, 1.2]) b.box(C.orange, x, -1.4, 0, 0.2, 1.4, 0.2)
        b.box(C.orange, 0, 0, -0.14, 3.6, 2.8, 0.16)
      })
    }
}

/** A hangar with a barrel roof; the jets roll out of its open side at +z. */
export function shed(b: Bag, far: boolean, base: number) {
  const { wide: w, deep: d, high: h } = SHED
  const n = far ? 6 : 12
  const arch = (r: number): Corner[] =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = Math.PI * (1 - i / n)
      return [(Math.cos(a) * (w + r)) / 2, 11 + Math.sin(a) * (h - 11 + r / 2)]
    })
  const outer = arch(0)
  const inner = arch(-1.2)
  // Walls and the plinth that they stand on.
  for (const s of [-1, 1]) {
    b.box('#e9e4d6', (s * w) / 2, (11 - base) / 2, -d / 2, 1.2, 11 + base, d)
    b.box(C.teal, (s * w) / 2, 1, -d / 2, 1.5, 2, d + 0.2)
    b.box(C.orange, (s * w) / 2, 10.6, -d / 2, 1.5, 0.9, d + 0.2)
    // The stripes of the old airline sweep along the side, over a row of
    // windows with the night shift behind them.
    ;['#ffc42e', '#ff8b3d', '#e5562f'].forEach((c, i) => {
      b.box(c, (s * w) / 2, 4 + i * 0.95, -d / 2, 1.36 + i * 0.04, 0.96, d)
      b.box(
        c,
        (s * w) / 2,
        5.6 + i * 0.7,
        -d * 0.86,
        1.4 + i * 0.04,
        0.7,
        9.6,
        {
          x: 0.36,
        },
      )
    })
    b.kind = KIND.glass
    for (let i = 0; i < 6; i++) {
      b.phase = hash(i * 3 + s)
      b.box('#ffd98a', (s * w) / 2, 8.4, -4 - i * 6.6, 1.4, 1.5, 4)
    }
    b.phase = 0
    b.kind = KIND.plain
  }
  b.box('#dcd6c6', 0, (h - 3 - base) / 2 - 1, -d + 0.4, w, h - 3 + base, 0.8)
  if (base > 1) b.box('#cfc8b6', 0, -base / 2 - 0.1, -d / 2, w - 0.4, base, d)
  for (let i = 0; i < n; i++) {
    const [ax, ay] = outer[i]
    const [bx, by] = outer[i + 1]
    const len = Math.hypot(bx - ax, by - ay)
    const z = { z: Math.atan2(by - ay, bx - ax) }
    b.box(
      i % 2 ? '#f7f3e8' : '#ff8b3d',
      (ax + bx) / 2,
      (ay + by) / 2,
      -d / 2,
      len + 0.2,
      0.7,
      d + 2,
      z,
    )
    const [cx, cy] = inner[i]
    const [ex, ey] = inner[i + 1]
    b.box('#262b34', (cx + ex) / 2, (cy + ey) / 2, 0.7, len + 0.2, 0.9, 0.9, z)
    if (far) continue
    b.glow = 1
    b.lump('#fff0b0', cx, cy, 1.4, 0.34, 0.34, 0.3, i)
    b.glow = 0
  }
  // The gable at the back, and a floor that glows with work lights.
  plate(b, '#e2dccb', [...outer, [w / 2, 9], [-w / 2, 9]], -d + 1, -d)
  // The back is a postcard: a sun going down behind three waves.
  const sun = (r: number, color: string, z: number) => {
    const m = far ? 7 : 16
    plate(
      b,
      color,
      Array.from({ length: m + 1 }, (_, i) => {
        const a = (Math.PI * i) / m
        return [Math.cos(a) * r, 3.4 + Math.sin(a) * r] as const
      }),
      -d - z,
      -d,
    )
  }
  sun(13.4, '#ffd98a', 0.1)
  sun(10.4, '#ffb52e', 0.2)
  sun(7.4, C.orange, 0.3)
  if (!far)
    for (let i = 1; i < 8; i++) {
      const a = (Math.PI * i) / 8
      const at = (r: number, o: number) =>
        [Math.cos(a + o) * r, 3.4 + Math.sin(a + o) * r] as const
      plate(
        b,
        '#ff8b3d',
        [at(14, -0.07), at(14, 0.07), at(16.6, 0)],
        -d - 0.2,
        -d,
      )
    }
  for (let i = 0; i < 3; i++) {
    const m = far ? 6 : 14
    const top = Array.from({ length: m + 1 }, (_, k) => {
      const x = -w / 2 + (w * k) / m
      return [x, 4.4 - i * 1.7 + (k % 2 ? 0.7 : -0.3)] as const
    })
    plate(
      b,
      ['#5ec6cc', C.teal, '#0f6f78'][i],
      [...top, [w / 2, -1.6 - base * 0.2], [-w / 2, -1.6 - base * 0.2]],
      -d - 0.4 - i * 0.12,
      -d,
    )
  }
  b.glow = 0.14
  b.box('#8c9499', 0, 0.02, -d / 2 + 1, w - 1.4, 0.1, d)
  b.glow = 0
  for (const x of [-12, 0, 12]) {
    b.glow = 1
    b.box('#fff6d8', x, h - 4.4, -d / 2, 1.2, 0.3, d * 0.7)
    b.glow = 0
  }
}

function sheds(stage: Stage) {
  const { seat } = hangarLine(stage)
  for (const side of [-1, 1]) {
    const at = seat(SHED.s, side * SHED.mouth, FIELD + 0.1 - 25)
    // Its mouth looks at the runway.
    const site = { ...at, yaw: at.yaw + (side * Math.PI) / 2 }
    const base = side < 0 ? 9.6 : 2
    stage.lamps.add(at.x, FIELD + 12, at.z, '#ffcf8a', 34, 1.6)
    stage.lamps.add(at.x, FIELD + 9, at.z + side * -22, '#ffcf8a', 30, 1.6)
    stage.stand(site, (b, far) => shed(b, far, base))
    // The way out to the runway.
    const z0 = at.z + (side < 0 ? -SHED.mouth + 32 : 2)
    const z1 = at.z + (side < 0 ? 2 : SHED.mouth - 32)
    const x0 = at.x - 21
    const x1 = at.x + 21
    const [lo, hi] = [Math.min(z0, z1), Math.max(z0, z1)]
    pave(
      stage,
      [x0, lo, x1, hi],
      FIELD + 0.13,
      9,
      (_x, _z, i, j) => ['#6b727c', '#666d77'][(i + j) % 2],
    )
    if (side < 0) {
      // Its bank above the town.
      stage.stand(
        { ...anywhere(stage, x1, FIELD, (lo + hi) / 2), yaw: Math.PI / 2 },
        (b) => {
          b.box('#cfc8b6', 0, -4.8, -0.6, hi - lo, 9.6, 1.2)
          b.box(C.cream, 0, 0.1, -0.4, hi - lo, 0.5, 1.8)
        },
      )
      stage.stand(anywhere(stage, (x0 + x1) / 2, FIELD, lo + 18), () => {})
    }
    for (const dx of [-0.6, 0.6])
      stripe(
        stage,
        C.yellow,
        at.x + dx * 8,
        side < 0 ? hi : lo,
        at.x + dx * 8 - 6,
        side < 0 ? lo : hi,
        FIELD + 0.17,
        0.5,
      )
  }
  const word = (
    text: string,
    x: number,
    y: number,
    z: number,
    yaw: number,
    w: number,
    h: number,
  ) =>
    stage.signs.add(
      text,
      {
        back: '#0f5e63',
        edge: '#ffd98a',
        ink: '#fff3dc',
        lit: true,
        font: '"Arial Black", Impact, sans-serif',
      },
      x,
      y,
      z,
      yaw,
      w,
      h,
      false,
    )
  // Seen from Main Street, on the long wall.
  const s = seat(SHED.s, -SHED.mouth - SHED.deep / 2)
  const face = s.x + SHED.wide / 2 + 0.75
  word("STEVE'S HANGAR", face, FIELD + 7.6, s.z, -Math.PI / 2, 30, 4)
  word("MARY'S RULES", face, FIELD + 4, s.z, -Math.PI / 2, 21, 3)
}

/** A big dish, a windsock, fuel, fire engines and people on ladders. */
function sides(stage: Stage) {
  const { seat } = hangarLine(stage)
  const place = (s: number, lat: number, turn = 0) => {
    const at = seat(s, lat, FIELD - 25)
    return { ...at, yaw: at.yaw + (lat < 0 ? -1 : 1) * (Math.PI / 2) + turn }
  }
  // North: a row of small hangars, a dish and a fire station.
  const row: [number, string, string][] = [
    [566, C.red, 'FIRE TRUCKS NAP HERE'],
    [596, C.teal, 'SNACK STORAGE'],
    [626, C.orange, 'SPARE WINGS'],
  ]
  for (const [s, color, text] of row) {
    const at = place(s, 58)
    stage.stand(at, (b, far) => {
      b.box('#e9e4d6', 0, 4, -7, 25, 8, 14)
      const n = far ? 5 : 9
      for (let i = 0; i < n; i++) {
        const a = Math.PI * ((i + 0.5) / n)
        b.box(
          i % 2 ? '#f7f3e8' : color,
          Math.cos(a) * 12.7,
          8 + Math.sin(a) * 4.4,
          -7,
          (Math.PI * 9.6) / n,
          0.6,
          15.4,
          { z: a + Math.PI / 2 },
        )
      }
      b.box(color, 0, 0.7, 0.05, 25.2, 1.4, 0.4)
      b.box('#5b6675', 0, 3.1, 0.1, 15, 6, 0.3)
      if (far) return
      for (let i = 0; i < 6; i++)
        b.box('#4c5663', 0, 0.9 + i * 0.95, 0.3, 15, 0.12, 0.1)
      for (const x of [-10, 10]) {
        b.glow = 0.7
        b.box('#ffe9a8', x, 4.4, 0.06, 2.4, 1.6, 0.2)
        b.glow = 0
      }
    })
    stage.letter(at, text, 7.3, 0.35, 13, 1.9, {
      back: '#262b34',
      edge: '#ffc42e',
      ink: '#ffffff',
      lit: true,
    })
    stage.land.cast(at.x, at.z, 10, 6, 0.3)
  }
  stage.stand(place(581, 49), (b, far) => fireTruck(b, far))
  stage.stand(place(572, 47, 0.5), (b, far) => fireTruck(b, far))
  stage.stand(place(642, 50), (b, far) => {
    // A dish that listens for the time.
    b.box('#e9e4d6', 0, 1.6, 0, 6, 3.2, 6)
    b.tube('#c4ced6', 0, 3, 0, 1, 0, 7, 0, 0.7, far ? 5 : 8)
    lathe(
      b,
      '#f7f3e8',
      0,
      7,
      0,
      [
        [0.4, 0],
        [3, 0.8],
        [5.4, 2.6],
        [5.7, 2.8],
      ],
      far ? 8 : 16,
    )
    lathe(
      b,
      '#c9d2d9',
      0,
      7,
      0,
      [
        [5.7, 2.8],
        [5.3, 2.7],
        [2.9, 1.1],
        [0, 0.4],
      ],
      far ? 8 : 16,
    )
    b.tube(C.orange, 0, 7.4, 0, 0.12, 0, 11, 0, 0.12, 4)
    b.glow = 1
    b.lump('#ff4636', 0, 11.2, 0, 0.4, 0.4, 0.4, 1)
    b.glow = 0
  })
  // South: plane spotters on ladders along the fence, with lunch.
  for (let i = 0; i < 9; i++) {
    const s = 556 + i * 9.6
    const at = place(s, -46.5 - (i % 3))
    stage.stand(at, (b, far) => {
      const high = 0.9 + (i % 3) * 0.7
      for (const x of [-0.5, 0.5])
        b.tube('#ffb01f', x, 0, 0.6, 0.07, x * 0.7, high, 0, 0.07, 4)
      for (const x of [-0.5, 0.5])
        b.tube('#ffb01f', x, 0, -0.6, 0.07, x * 0.7, high, 0, 0.07, 4)
      b.box('#ffb01f', 0, high, 0, 0.9, 0.12, 0.6)
      fan(b, 0, high, 0, i * 5 + 3, far)
      fan(b, 1.6, 0, 0.5, i * 7 + 1, far)
      fan(b, -1.7, 0, 0.3, i * 3 + 9, far)
      if (!far && i % 2) {
        b.box('#e5382f', 2.8, 0.3, 0.8, 1, 0.6, 0.6)
        b.box('#ffffff', 2.8, 0.64, 0.8, 1.06, 0.12, 0.66)
      }
    })
  }
  stage.signs.add(
    'PLANE SPOTTERS CLUB',
    { slim: true, back: '#fff3dc', edge: C.orange, ink: C.deep },
    ...spot(place(598, -52), 4.4),
    -Math.PI / 2 + 0.5,
    11,
    2.1,
  )
  stage.stand(place(598, -52, -0.5), (b) => {
    for (const x of [-4.6, 4.6]) b.box('#8a5733', x, 1.8, 0, 0.3, 5, 0.3)
  })
  // The windsock.
  stage.stand(place(540, -45), (b, far) => {
    b.tube(C.white, 0, -0.4, 0, 0.16, 0, 9, 0, 0.1, 6)
    for (let i = 0; i < 5; i++) {
      b.sway = 0.1 + i * 0.12
      b.phase = 0.3
      b.tube(
        i % 2 ? C.white : C.orange,
        -i * 1.3,
        8.6 - i * 0.12,
        0,
        0.9 - i * 0.11,
        -(i + 1) * 1.3,
        8.6 - (i + 1) * 0.12,
        0,
        0.8 - i * 0.11,
        far ? 5 : 9,
        false,
      )
      b.sway = 0
    }
  })
  // Ground crew with wands, in pairs down the runway.
  for (const s of [524, 538, 566, 594])
    for (const side of [-1, 1])
      stage.stand(
        { ...across(stage, s, side * 16.3, FIELD - between(stage, s).y) },
        (b, far) => crew(b, far, s + side),
      )
}

const spot = (at: { x: number; y: number; z: number }, up: number) =>
  [at.x, at.y + up, at.z] as const

/** Somebody in a yellow vest with two light wands. */
export function crew(b: Bag, far: boolean, seed: number) {
  b.box('#2b3a55', 0, 0.45, 0, 0.42, 0.9, 0.3)
  b.phase = hash(seed)
  b.cheer = 0.25
  b.box('#ffd21f', 0, 1.18, 0, 0.62, 0.7, 0.4)
  if (!far) {
    b.box(C.orange, 0, 1.2, 0, 0.66, 0.14, 0.44)
    b.box('#e2b48a', 0, 1.74, 0, 0.4, 0.42, 0.4)
    b.box('#ff8b3d', 0, 1.98, 0, 0.5, 0.16, 0.5)
    // Ear defenders.
    for (const s of [-1, 1])
      b.box('#e5382f', s * 0.24, 1.74, 0, 0.12, 0.26, 0.26)
  }
  for (const s of [-1, 1]) {
    b.box('#ffd21f', s * 0.5, 1.7, 0, 0.16, 0.8, 0.16, { z: -s * 0.7 })
    b.glow = 1
    b.box('#ff7a2f', s * 0.98, 2.4, 0, 0.2, 1, 0.2, { z: -s * 0.5 })
    b.glow = 0
  }
  b.cheer = 0
}

function fireTruck(b: Bag, far: boolean) {
  b.box('#c8ff3a', 0, 1.7, 0, 2.8, 2.2, 8)
  b.box('#e5382f', 0, 1.1, 0, 2.9, 0.4, 8.1)
  b.box('#20262f', 0, 2.3, 3.6, 2.6, 1, 1)
  b.tube('#dfe5ea', 0, 3.2, 2, 0.24, 0, 3.8, 5, 0.2, 5)
  b.glow = 1
  for (const x of [-0.9, 0.9]) b.box('#ff4636', x, 3, 2.6, 0.5, 0.3, 0.5)
  b.glow = 0
  for (const z of far ? [-2.4, 2.4] : [-3, -1.2, 2.6])
    for (const x of [-1.3, 1.3])
      b.tube(
        '#20262f',
        x - 0.25,
        0.7,
        z,
        0.7,
        x + 0.25,
        0.7,
        z,
        0.7,
        far ? 6 : 9,
      )
}

/** Planes at rest, each in a place that somebody drives past. */
function guests(stage: Stage) {
  const put = (
    x: number,
    z: number,
    turn: number,
    n: number,
    y = FIELD,
    scale = 1,
  ) => {
    stage.stand(
      { ...anywhere(stage, x, y, z), yaw: (turn * Math.PI) / 180 },
      (b, far) => parked(b, far, FLEET[n]),
      scale,
    )
    stage.land.cast(x, z, 9, 4, 0.35)
  }
  // Below Gate 7, straight ahead of whoever comes out of the hall.
  put(168, -168, -90, 5, APRON, 1.15)
  put(172, -224, -76, 0, APRON)
  put(120, -254, 178, 3, APRON)
  put(76 + 78, -122, -60, 7, APRON, 0.9)
  // On the roof, north of the jumbo.
  put(44, -212, 180, 2)
  put(2, -214, 180, 6)
}

/** Three loops of cable, a mast and a lamp: the edge of the apron at night. */
function masts(stage: Stage) {
  for (const [x, z, y] of [
    [138, -214, APRON],
    [148, -146, APRON],
    [96, -226, APRON],
    [70, -168, FIELD],
    [24, -182, FIELD],
    [-26, -186, FIELD],
  ]) {
    stage.lamps.add(x, y + 14, z, '#ffeccb', 30, 1.5)
    stage.stand(anywhere(stage, x, y, z), (b, far) => {
      b.tube('#dfe5ea', 0, -0.3, 0, 0.36, 0, 17, 0, 0.18, far ? 4 : 7)
      b.box('#5b6675', 0, 17, 0, 4.6, 0.5, 0.8)
      b.glow = 1
      for (const s of [-1.6, 0, 1.6])
        b.box('#fff6d8', s, 16.7, 0.5, 1.2, 0.8, 0.3)
      for (const s of [-1.6, 0, 1.6])
        b.box('#fff6d8', s, 16.7, -0.5, 1.2, 0.8, 0.3)
      b.glow = 0
    })
  }
}

export function* airfield(stage: Stage) {
  markings(stage)
  yield 'markings'
  lights(stage)
  yield 'lights'
  jump(stage)
  yield 'jump'
  sheds(stage)
  yield 'sheds'
  sides(stage)
  yield 'sides'
  guests(stage)
  yield 'guests'
  masts(stage)
  yield 'masts'
}
