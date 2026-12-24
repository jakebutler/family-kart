// What the festival left on the boards of the Orange Run: ribbons of paint,
// stars and stickers, the marks of everybody who rolled here before, arrows of
// light that run ahead, and a rail full of children.
import * as T from 'three'
import type { Actor } from '../../cast'
import { sampleAt } from '../../course'
import { hash, KIND } from '../../mesh'
import { ball } from '../../shapes'
import type { Stage } from '../../stage'
import { clock } from '../../world'
import { folk } from './folk'
import {
  CREAM,
  GAP,
  INK,
  JUICER,
  MINT,
  ORANGE,
  pickOf,
  RED,
  TIMBER,
  WHITE,
  YOLK,
} from './place'
import { disc, paint, paint as lay } from './play'
import { SHINE, still } from './still'
import { across, floorAt, roadSite, skinAt, sweep } from './sweep'

const TAU = Math.PI * 2
/** Boards with nothing else on them: from, to. */
const PLAIN = [
  [368, 396],
  [446, 500],
  [676, GAP.s0 - 5],
  [GAP.s1 + 3, JUICER - 9],
] as const
const [BANK, WAVES, STARS, LAST] = PLAIN

const round = (r: number, tall = r, n = 24) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU
    return [Math.cos(a) * r, -Math.sin(a) * tall] as const
  })
const star = (r: number, turn = 0) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * TAU + Math.PI / 2 + turn
    const q = i % 2 ? r * 0.46 : r
    return [Math.cos(a) * q, Math.sin(a) * q] as const
  }).reverse()
const ARROW = [
  [0, 1.5],
  [1.15, 0.05],
  [1.15, -1.05],
  [0, 0.4],
  [-1.15, -1.05],
  [-1.15, 0.05],
] as const

/** A ribbon on the wall. `mid` and `half` count in shares of its width. */
function ribbon(
  stage: Stage,
  [a, z]: readonly [number, number],
  mid: (s: number) => number,
  half: (s: number) => number,
  tones: readonly string[],
  o: { up?: number; worn?: number; kind?: number; seed?: number } = {},
) {
  const { up = 0.045, worn = 0.05, kind = KIND.plain, seed = 1 } = o
  sweep(
    stage,
    a,
    z,
    (s, p, far) => {
      const m = mid(s)
      // It starts and ends with one stroke of the brush.
      const h =
        half(s) * Math.sqrt(Math.max(0, Math.min(1, (s - a) / 5, (z - s) / 5)))
      return [-1, -0.33, 0.33, 1].map((k) => {
        const u = Math.max(-0.97, Math.min(0.97, m + h * k))
        const lat = u * (u < 0 ? p.leftW : p.rightW)
        return [lat, skinAt(p, lat, far) + up] as const
      })
    },
    (s, k) =>
      // Where many have been the wood shows through.
      (k !== 1 || worn > 0.2) && hash(s * 1.7 + k * 5.1 + seed) < worn
        ? null
        : tones[
            Math.floor(hash(Math.floor(s / 3) + k * 2.3 + seed) * tones.length)
          ],
    { step: 1, long: 4, kind },
  )
}

/** An orange with a face, seen by whoever rolls toward it. */
function face(stage: Stage, s: number, u: number, r: number, cool: boolean) {
  const p = sampleAt(stage.track, s)
  const lat = u * (u < 0 ? p.leftW : p.rightW)
  disc(
    stage,
    s,
    lat,
    [0.02, r * 0.5, r * 0.9, r],
    44,
    (i, k) =>
      i === 2 ? '#fff6df' : (i + (k >> 2)) % 2 ? '#ff9a24' : '#ff8d14',
    KIND.plain,
  )
  const put = (
    x: number,
    on: number,
    shape: readonly (readonly [number, number])[],
    c: string,
    up: number,
  ) => paint(stage, s + on * r, lat + x * r, shape, c, up, 0.08, KIND.plain)
  for (const e of [-1, 1]) {
    if (cool) put(e * 0.36, 0.2, round(r * 0.3, r * 0.21), INK, 0.075)
    else put(e * 0.32, 0.22, round(r * 0.13, r * 0.2), INK, 0.075)
    put(e * 0.32 - 0.05, 0.28, round(r * 0.06, r * 0.07, 10), WHITE, 0.095)
    put(e * 0.62, -0.12, round(r * 0.13, r * 0.1), '#ff6f4d', 0.075)
  }
  if (cool)
    put(
      0,
      0.26,
      [
        [r * 0.2, r * 0.05],
        [r * 0.2, -r * 0.05],
        [-r * 0.2, -r * 0.05],
        [-r * 0.2, r * 0.05],
      ],
      INK,
      0.08,
    )
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (1.12 + (i / 10) * 0.76)
    put(
      Math.cos(a) * 0.46,
      0.02 + Math.sin(a) * 0.46,
      round(r * 0.075, r * 0.075, 10),
      INK,
      0.075,
    )
  }
  // A leaf where its hair would be.
  put(
    0.1,
    1.08,
    [
      [r * 0.36, r * 0.16],
      [r * 0.2, -r * 0.1],
      [-r * 0.1, -r * 0.14],
      [0, r * 0.12],
    ],
    '#4fa03a',
    0.08,
  )
}

/** A sticker from a crate, as big as a door, with one corner that came off. */
function sticker(stage: Stage, s: number, u: number, i: number) {
  const p = sampleAt(stage.track, s)
  const lat = u * (u < 0 ? p.leftW : p.rightW)
  const c = ['#2f86c9', RED, '#3c9a63', '#7a55b8'][i % 4]
  const paint = (
    ...[stage, s, lat, shape, color, up]: Parameters<typeof lay>
  ) => lay(stage, s, lat, shape, color, up, 0.08, KIND.plain)
  paint(stage, s, lat, round(1.5, 1.05, 30), CREAM, 0.05)
  paint(stage, s, lat, round(1.32, 0.88, 30), c, 0.065)
  if (i % 3 === 0) {
    paint(stage, s, lat, round(0.56, 0.56), ORANGE, 0.08)
    paint(stage, s + 0.62, lat + 0.18, round(0.3, 0.14, 12), '#8fd05a', 0.085)
  } else if (i % 3 === 1) paint(stage, s, lat, star(0.72), YOLK, 0.08)
  else
    for (const e of [-1, 0, 1])
      paint(stage, s, lat + e * 0.62, round(0.24, 0.42, 14), WHITE, 0.08)
}

/** Who watches: two rows of children behind a white rail at the lip. */
function gallery(stage: Stage, a: number, z: number, side: number) {
  const lip = (s: number) => {
    const p = sampleAt(stage.track, s)
    return {
      x: side < 0 ? p.leftW : p.rightW,
      y: floorAt(p, side * (side < 0 ? p.leftW : p.rightW)),
    }
  }
  sweep(
    stage,
    a,
    z,
    (s) => {
      const { x, y } = lip(s)
      const cut = [
        [x + 0.5, y - 0.9],
        [x + 0.5, y - 0.35],
        [x + 1.7, y - 0.35],
        [x + 1.7, y + 0.15],
        [x + 3, y + 0.15],
        [x + 3, y - 1],
      ].map(([lat, up]) => [side * lat, up] as const)
      return side < 0 ? cut.reverse() : cut
    },
    (s, k) => pickOf(TIMBER, Math.floor(s) + k),
    { step: 1, long: 8, kind: KIND.wood, both: true },
  )
  for (let s = a + 0.5, i = 0; s < z; s += 2.2, i++) {
    const { x, y } = lip(s)
    const next = lip(Math.min(z, s + 2.2))
    across(stage, s, (b, far) => {
      b.kind = KIND.gloss
      b.box(WHITE, side * (x + 0.56), y + 0.1, 0, 0.09, 0.95, 0.09)
      b.tube(
        WHITE,
        side * (x + 0.56),
        y + 0.55,
        0,
        0.055,
        side * (next.x + 0.56),
        next.y + 0.55,
        -2.2,
        0.055,
        far ? 4 : 7,
      )
      b.box('#8a5a36', side * (x + 2.6), y - 2.6, 0, 0.24, 5, 0.24)
      b.kind = KIND.fabric
      if (!far)
        // Everybody hung something over it.
        b.box(
          [ORANGE, YOLK, MINT, CREAM, RED][i % 5],
          side * (x + 0.5),
          y + 0.2,
          -1.1,
          0.03,
          0.62,
          1.5,
          { z: side * 0.06 },
        )
      b.kind = KIND.plain
    })
    for (const row of [0, 1]) {
      if (hash(s * 3 + row) < 0.1) continue
      const q = s - 0.6 + row * 0.9 + hash(s + row) * 0.5
      const seed = q * 2.3 + row * 9
      stage.stand(
        roadSite(stage, q, side * (x + 1.12 + row * 1.2), y - 0.33 + row * 0.5),
        (b, far) =>
          folk(b, far, {
            seed,
            size: 0.68 + hash(seed) * 0.12,
            pose: hash(seed * 3) > 0.35 ? 'cheer' : 'wave',
            hop: hash(seed * 7),
            hat: [undefined, ORANGE, undefined, YOLK, MINT][
              Math.floor(hash(seed * 9) * 5)
            ],
            skirt: hash(seed * 13) > 0.6,
          }),
        1,
        (side * Math.PI) / 2 + (hash(seed * 5) - 0.5) * 0.5,
      )
    }
  }
}

export function* murals(stage: Stage) {
  // Two families of ribbons that swing up and down the walls.
  for (const side of [-1, 1]) {
    const swing = (s: number, k: number) =>
      side * (0.56 + 0.15 * Math.sin(s * 0.17 + side + k * 0.24) + k * 0.125)
    for (const [k, tones] of [
      ['#ff8f1f', '#ff9a33'],
      ['#fff3da', '#fdeccb'],
      ['#35a79c', '#3db1a6'],
    ].entries())
      ribbon(
        stage,
        WAVES,
        (s) => swing(s, k - 1),
        () => 0.05,
        tones,
        {
          seed: k + side * 3,
        },
      )
    yield 'ribbons'
    // Candy stripes just below the lip, all the way to the juicer.
    for (const part of [BANK, WAVES, STARS, LAST])
      sweep(
        stage,
        part[0],
        part[1],
        (_, p, far) => {
          const w = side < 0 ? p.leftW : p.rightW
          const cut = [0.87, 0.96].map((u) => {
            const lat = side * u * w
            return [lat, skinAt(p, lat, far) + 0.05] as const
          })
          return side < 0 ? cut.reverse() : cut
        },
        (s) =>
          hash(s * 2.1 + side) < 0.05
            ? null
            : Math.floor(s / 2) % 2
              ? '#fff3da'
              : part === LAST
                ? '#e24a34'
                : '#ff8a22',
        { step: 1, long: 4, kind: KIND.plain },
      )
    yield 'stripes'
    // A road for giants, in cream and red, that ends where it gets sticky.
    for (const [k, tones] of [
      ['#e5533d', '#dd4b36'],
      ['#ffd45a', '#ffcb46'],
    ].entries())
      ribbon(
        stage,
        STARS,
        (s) => side * (0.38 + k * 0.11 + 0.05 * Math.sin(s * 0.21)),
        () => 0.042,
        tones,
        { seed: 20 + k + side },
      )
    ribbon(
      stage,
      LAST,
      () => side * 0.42,
      () => 0.1,
      ['#ffb02e', '#ffa51c'],
      { seed: 31 + side },
    )
    yield 'ribbons'
  }
  face(stage, 455, -0.42, 2.3, false)
  face(stage, 486, 0.4, 2.5, true)
  face(stage, 704, -0.62, 2.6, true)
  face(stage, 757, 0.62, 2, false)
  yield 'faces'
  for (const [i, [s, u, r]] of (
    [
      [450, 0.72, 0.9],
      [463, 0.3, 0.7],
      [471, -0.3, 1],
      [478, -0.74, 0.8],
      [494, -0.4, 1.1],
      [497, 0.76, 0.8],
      [679, 0.66, 1.3],
      [686, -0.66, 1.4],
      [694, 0.7, 1.1],
      [701, 0.62, 0.8],
      [712, 0.68, 1.4],
      [716, -0.7, 1],
      [722, 0.66, 0.9],
      [751, -0.66, 1.1],
      [764, -0.7, 0.9],
    ] as const
  ).entries())
    paint(
      stage,
      s,
      u * sampleAt(stage.track, s).rightW,
      star(r, i),
      [YOLK, CREAM, '#ffb02e'][i % 3],
      0.07,
      0.15,
      KIND.plain,
    )
  yield 'stars'
  for (const [i, [s, u]] of (
    [
      [376, 0.5],
      [388, -0.45],
      [459, 0.52],
      [467, -0.62],
      [481, -0.24],
      [682, -0.3],
      [690, 0.36],
      [698, -0.34],
      [709, 0.32],
      [719, -0.4],
      [755, -0.34],
      [770, 0.66],
    ] as const
  ).entries())
    sticker(stage, s, u, i)
  yield 'stickers'
  // Thousands have rolled down here, and each of them left a line.
  for (const part of PLAIN)
    for (let k = 0; k < 4; k++)
      ribbon(
        stage,
        part,
        (s) =>
          (k - 1.5) * 0.13 +
          0.3 * Math.sin(s * (0.06 + k * 0.013) + k * 2.1 + part[0]),
        (s) => 0.014 + 0.008 * Math.sin(s * 0.9 + k),
        k % 2 ? ['#5d3d25', '#68452b'] : ['#d9a873', '#cf9c66'],
        { up: 0.085, worn: 0.24, kind: KIND.planks, seed: 40 + k },
      )
  yield 'marks'
  // Glass arrows: what lights them runs ahead of everybody.
  for (const { s, lat } of arrowsAt(stage)) {
    paint(
      stage,
      s,
      lat,
      ARROW.map(([x, y]) => [x * 1.16, y * 1.2 - 0.03]),
      INK,
      0.075,
    )
    paint(stage, s, lat, ARROW, '#ffa726', 0.095, 0.3, KIND.plain)
  }
  for (const part of PLAIN)
    for (let s = part[0] + 1; s < part[1]; s += 2)
      across(stage, s, (b, far, p) => {
        if (far) return
        for (const e of [-1, 1]) {
          const lat = e * ((e < 0 ? p.leftW : p.rightW) + 0.02)
          b.kind = KIND.gloss
          b.glow = 0.25
          ball(
            b,
            '#ffcf7a',
            lat,
            floorAt(p, lat) + 0.3,
            0,
            0.17,
            undefined,
            9,
            6,
          )
          b.glow = 0
          b.kind = KIND.plain
        }
      })
  yield 'arrows'
  gallery(stage, 454, 494, -1)
  yield 'gallery'
  gallery(stage, 680, 708, 1)
  yield 'gallery'
}

/** Two rows of arrows, one on each wall. */
function arrowsAt(stage: Stage) {
  const list: { s: number; lat: number }[] = []
  for (const [a, z] of PLAIN)
    for (let s = a + 3; s < z - 2; s += 6.5)
      for (const e of [-1, 1]) {
        const p = sampleAt(stage.track, s)
        list.push({ s, lat: e * 0.2 * (e < 0 ? p.leftW : p.rightW) })
      }
  return list
}

/** Light that runs down the arrows and along both lips, faster than a kart. */
export function chase(stage: Stage): Actor[] {
  return PLAIN.map(([a, z]) => {
    const middle = sampleAt(stage.track, (a + z) / 2)
    const at = { x: middle.x, y: middle.y + 2, z: middle.z }
    const pos: number[] = []
    const uv: number[] = []
    const run: number[] = []
    const idx: number[] = []
    /** A square of light on the floor, `r` metres to each side. */
    const glow = (
      s: number,
      lat: number,
      r: number,
      kind: number,
      up: number,
    ) => {
      const from = pos.length / 3
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const p = sampleAt(stage.track, s + v * r)
        const x = lat + u * r
        const y = kind ? floorAt(p, lat) : skinAt(p, x)
        pos.push(
          p.x - p.nx * x - at.x,
          p.y - p.ny * x + y + up - at.y,
          p.z - p.nz * x - at.z,
        )
        uv.push(u, v, kind)
        run.push(s)
      }
      idx.push(from, from + 1, from + 2, from + 1, from + 3, from + 2)
    }
    for (const { s, lat } of arrowsAt(stage))
      if (s > a && s < z) glow(s, lat, 2.4, 0, 0.14)
    for (let s = a + 1; s < z; s += 2)
      for (const e of [-1, 1]) {
        const p = sampleAt(stage.track, s)
        glow(s, e * ((e < 0 ? p.leftW : p.rightW) + 0.02), 0.85, 1, 0.42)
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('aAt', new T.Float32BufferAttribute(uv, 3))
    geo.setAttribute('aRun', new T.Float32BufferAttribute(run, 1))
    geo.setIndex(idx)
    const mesh = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        vertexShader: `
attribute vec3 aAt;
attribute float aRun;
varying vec3 vAt;
varying float vRun;
void main() {
  vAt = aAt;
  vRun = aRun;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
        fragmentShader: `
uniform float uTime;
uniform float uNight;
varying vec3 vAt;
varying float vRun;
void main() {
  // One wave in 26 m, 40 m each second.
  float w = fract(vRun / 26.0 - uTime * 1.55);
  float on = pow(w, 2.6) * 1.5 + 0.14;
  vec3 c = vec3(1.0, 0.56, 0.12);
  float a;
  if (vAt.z > 0.5) {
    float r = length(vAt.xy);
    a = exp(-r * r * 26.0) * 1.6 + 0.3 * exp(-r * r * 4.0) * (1.0 - smoothstep(0.8, 1.0, r));
    c = mix(c, vec3(1.0, 0.8, 0.4), 0.5);
  } else {
    // The same arrow as below it, in shares of 2.4 m.
    vec2 p = vAt.xy * 2.4;
    float x = abs(p.x) / 1.15;
    float d = max(p.y - (1.5 - 1.45 * x), (0.4 - 1.45 * x) - p.y);
    d = max(d, abs(p.x) - 1.15);
    a = smoothstep(0.1, -0.12, d) * 1.1 + 0.34 * exp(-max(d, 0.0) * 2.6) * (1.0 - smoothstep(0.7, 1.0, max(abs(vAt.x), abs(vAt.y))));
  }
  gl_FragColor = vec4(c * a * on * mix(1.5, 0.95, uNight), 0.0);
}`,
        uniforms: { uTime: clock.uTime, uNight: clock.uNight },
        ...SHINE,
      }),
    )
    return still(mesh, at, (z - a) / 2 + 14)
  })
}
