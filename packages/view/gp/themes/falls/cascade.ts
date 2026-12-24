// Water that falls: sheets that leave the lip in a curve, break on the ledges
// below, and land in clouds of spray. All of its motion is in the shader.
import * as T from 'three'
import type { GpTrack } from '../../../../gp/types'
import type { Actor } from '../../cast'
import type { Land } from '../../land'
import { lit, LIT_PARS, litDefines } from '../../light'
import { clamp, ease, hash, noise2 } from '../../mesh'
import type { Steps } from '../../steps'
import { clock } from '../../world'
import { type Column, column, dice, outAt } from './crag'
import { FALLS } from './falls'

type Fall = {
  s0: number
  s1: number
  side: number
  /** Metres a second with which it leaves the lip. */
  leap: number
  /** Metres that it is wider at the foot than at the lip, on each side. */
  spread: number
  /** Rocks at the lip that part it: where, how wide, for how many seconds. */
  parts?: readonly (readonly [s: number, wide: number, long: number])[]
  /** How much spray it throws up. */
  power: number
}

/** The great falls first, then the others from the leap to the landing. */
export const FALLS_ALL: readonly Fall[] = [
  {
    ...FALLS,
    side: -1,
    leap: 2.3,
    spread: 1,
    parts: [
      [791.6, 2.3, 1.15],
      [804.4, 3.2, 1.7],
      [815.2, 1.8, 0.9],
    ],
    power: 1,
  },
  { s0: 729, s1: 734, side: -1, leap: 1.1, spread: 2.4, power: 0.34 },
  { s0: 842, s1: 848.5, side: -1, leap: 1.3, spread: 2.6, power: 0.36 },
  { s0: 760, s1: 764.5, side: 1, leap: 1.1, spread: 2, power: 0.3 },
  { s0: 806, s1: 811.5, side: 1, leap: 1.2, spread: 2.2, power: 0.34 },
  { s0: 874, s1: 878, side: -1, leap: 0.9, spread: 1.6, power: 0.26 },
]

/** Where the shader finds what is common to all of them. */
const power = { value: 1 }
/** Makes the water swell after rain. 1 is a fair day. */
export const swell = (k: number) => void (power.value = k)

const LIGHT = `
#ifdef FINE
  float sunny = sunAt(p, face) * cloudAt(p.xz);
  vec3 sun = uSunHue * sunny;
  vec3 sky = ambientAt(face);
#else
  vec3 sun = vec3(0.42) * (1.0 - 0.6 * uNight);
  vec3 sky = vec3(0.6) * (1.0 - 0.6 * uNight);
#endif`

const SHEET_VERTEX = `
attribute vec4 flow;
attribute vec4 way;
uniform float uTime, uPower;
uniform sampler2D uNoise;
varying vec3 vPlace;
varying vec4 vFlow;
varying vec4 vWay;
#include <common>
void main() {
  vec3 p = position;
  float layer = way.w;
  if (layer < 2.5) {
    // Heavy lumps of water that fall faster than the eye can follow.
    float run = flow.y - uTime;
    float free = smoothstep(0.0, 1.3, flow.y);
    float surge = textureLod(uNoise, vec2(flow.x * 0.031 + layer * 0.37, run * 0.11), 0.0).g - 0.5;
    float lump = textureLod(uNoise, vec2(flow.x * 0.093 + layer * 0.21, run * 0.27), 0.0).g - 0.5;
    p += way.xyz * (surge * 1.5 + lump * 1.0) * free * (0.3 + 0.35 * layer);
    p += way.xyz * flow.w * lump * 0.9;
  } else {
    // Where it lands, it heaves.
    float a = textureLod(uNoise, p.xz * 0.045 + vec2(uTime * 0.11, -uTime * 0.07), 0.0).g;
    float b = textureLod(uNoise, p.zx * 0.09 - vec2(uTime * 0.16, uTime * 0.13), 0.0).g;
    p.y += flow.w * uPower * (a * 1.5 + b * 1.1 - 0.7);
  }
  vPlace = p;
  vFlow = flow;
  vWay = way;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`

const SHEET = `
uniform float uTime, uPower;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec3 vPlace;
varying vec4 vFlow;
varying vec4 vWay;
#include <common>
${LIT_PARS}
/** How much water there is: x metres across, t seconds on its way. */
float bodyAt(float x, float run, float seed) {
  float broad = texture2D(uNoise, vec2(x * 0.034 + seed, run * 0.105)).g;
  float mid = texture2D(uNoise, vec2(x * 0.117 + seed * 2.0, run * 0.21)).g;
  float thin = texture2D(uNoise, vec2(run * 0.36, x * 0.083 + seed)).a;
  return broad * 0.42 + mid * 0.33 + thin * 0.25;
}
void main() {
  vec3 p = vPlace;
  float layer = vWay.w;
  float dense = clamp(vFlow.z, 0.0, 1.0);
  vec3 col;
  float a;
  vec3 out_ = normalize(vWay.xyz);
  vec3 across = normalize(vec3(out_.z, 0.0, -out_.x));
  if (layer < 2.5) {
    float t = vFlow.y;
    float run = t - uTime * (0.94 + 0.1 * layer);
    float seed = layer * 0.31;
    // Strands swing a little on their way down.
    float x = vFlow.x + sin(t * 2.1 + vFlow.x * 0.7 + uTime * 0.6) * 0.16 * t;
    float body = bodyAt(x, run, seed);
    float left = bodyAt(x - 0.32, run, seed), right = bodyAt(x + 0.32, run, seed);
    float drops = texture2D(uNoise, vec2(x * 0.31, run * 0.47)).g * 0.6 + texture2D(uNoise, vec2(x * 0.83 + 0.4, run * 0.71)).a * 0.4;
    float away = length(cameraPosition - p);
    float close = 1.0 - smoothstep(14.0, 46.0, away);
    body += (drops - 0.5) * 0.24 * close;
    // Glassy at the lip, torn to spray toward the foot.
    float torn = smoothstep(0.15, 1.7, t);
    float cover = body + dense * mix(0.62, 0.4, torn) * uPower - 0.62 - layer * 0.07;
    a = smoothstep(0.0, mix(0.1, 0.24, torn), cover) * smoothstep(0.0, 0.3, dense);
    float froth = clamp(smoothstep(0.02, 0.34, cover) * mix(0.35, 1.0, torn) + vFlow.w * 0.9, 0.0, 1.0);
    vec3 face = normalize(out_ * 0.75 + vec3(0.0, 0.35, 0.0) - across * (right - left) * 3.4);
    ${LIGHT}
    float nl = dot(face, uSunDir);
    // White water is a cloud: light also comes through from behind.
    float soak = 0.3 + 0.7 * max(0.0, nl) + 0.3 * max(0.0, -nl);
    float groove = mix(0.62, 1.1, smoothstep(0.36, 0.66, body));
    vec3 white = vec3(0.93, 0.965, 0.98) * (sky * groove + sun * soak * groove);
    vec3 clear_ = vec3(0.12, 0.3, 0.33) * (sky + sun * 0.5) + uSky * 0.16;
    col = mix(clear_, white, froth);
    col += lampAt(p, face) * vec3(0.8, 0.93, 1.0) * (0.35 + 0.65 * froth);
    // Sun in the drops.
    float spark = smoothstep(0.7, 0.86, drops) * close;
    col += sun * spark * 0.5 * froth;
    a *= mix(0.74, 0.97, froth);
    a *= smoothstep(-1.6, -0.6, t);
    if (layer < 0.5) {
      // Behind the white strands runs a sheet of clear water, never bare rock.
      float sheet = smoothstep(0.2, 0.55, dense) * smoothstep(-1.6, -0.6, t) * min(1.0, uPower);
      vec3 pane = clear_ * (0.75 + 0.9 * body) + (sky * 0.3 + sun * 0.22) * smoothstep(0.3, 0.7, body);
      col = mix(pane, col, clamp(a * 1.25, 0.0, 1.0));
      a = max(min(1.0, a * 1.25), 0.9 * sheet);
    }
  } else {
    float lace = texture2D(uNoise, p.xz * 0.12 + vec2(uTime * 0.05, -uTime * 0.09)).g;
    float grain = texture2D(uNoise, p.zx * 0.42 - vec2(uTime * 0.12, uTime * 0.08)).g;
    float body = lace * 0.6 + grain * 0.4;
    a = smoothstep(0.24, 0.62, body * 0.75 + dense * uPower * 0.85 - 0.3) * smoothstep(0.0, 0.25, dense);
    vec3 face = normalize(vec3((grain - 0.5) * 1.6, 1.0, (lace - 0.5) * 1.6) + out_ * 0.3);
    ${LIGHT}
    col = vec3(0.92, 0.965, 0.98) * (sky * mix(0.7, 1.05, body) + sun * (0.35 + 0.65 * max(0.0, dot(face, uSunDir))));
    col = mix(col * vec3(0.55, 0.8, 0.84), col, smoothstep(0.3, 0.6, body));
    col += lampAt(p, face) * 0.8;
  }
  if (a < 0.01) discard;
  gl_FragColor = vec4(airOver(col, p), a);
  #include <colorspace_fragment>
}`

const MIST_VERTEX = `
attribute vec4 from;
attribute vec4 drift;
attribute vec4 grow;
uniform float uTime, uPower;
varying vec2 vAt;
varying vec4 vTone;
varying vec3 vLit;
varying vec3 vDim;
varying vec3 vPlace;
varying vec2 vSun;
uniform vec3 uSky;
uniform sampler2D uNoise;
#include <common>
${LIT_PARS}
void main() {
  float life = fract(uTime / drift.w + from.w);
  vec3 at = from.xyz + drift.xyz * (life * (1.6 - 0.6 * life));
  float size = mix(grow.x, grow.y, sqrt(life));
  vec4 eye = viewMatrix * vec4(at, 1.0);
  float near = -eye.z;
  float turn = from.w * 40.0 + life * (fract(from.w * 7.0) - 0.5) * 1.6;
  mat2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
  vec2 q = position.xy;
  eye.xy += q * size;
  // It thins out before the lens is in it.
  float alpha = grow.z * uPower * pow(sin(3.1416 * life), 0.8) * smoothstep(size * 0.9, size * 2.2, near);
  vec3 p = at;
  vec3 face = vec3(0.0, 1.0, 0.0);
  ${LIGHT}
  vLit = sun;
  vDim = sky + lampAt(p, face) * 0.8;
  vec3 to = (viewMatrix * vec4(uSunDir, 0.0)).xyz;
  vSun = to.xy;
  // Bright rims when the sun stands behind it.
  vLit *= 0.55 + 0.9 * pow(max(0.0, -to.z), 2.0);
  vAt = q;
  vTone = vec4(spin * q, life + from.w * 9.0, alpha);
  vPlace = (vec4(at, 1.0)).xyz;
  vPlace.y += q.y * size;
  gl_Position = alpha < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * eye;
}`

const MIST = `
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec2 vAt;
varying vec4 vTone;
varying vec3 vLit;
varying vec3 vDim;
varying vec3 vPlace;
varying vec2 vSun;
#include <common>
${LIT_PARS}
float heap(vec2 q) {
  vec2 w = vTone.xy + (q - vAt);
  return texture2D(uNoise, w * 0.075 + vTone.z * vec2(0.13, 0.071)).g * 0.62
    + texture2D(uNoise, w * 0.21 - vTone.z * vec2(0.09, 0.15)).g * 0.38;
}
void main() {
  float d = length(vAt);
  float soft = 1.0 - smoothstep(0.25, 1.0, d);
  float body = heap(vAt);
  float a = vTone.w * soft * smoothstep(0.22, 0.72, body + soft * 0.24);
  // It lies on the river, and does not reach below it.
  a *= smoothstep(-0.1, 1.1, vPlace.y);
  if (a < 0.004) discard;
  float lee = heap(vAt + vSun * 0.35);
  vec3 col = vec3(0.95, 0.98, 1.0) * (vDim * (0.82 + 0.2 * vAt.y) + vLit * (0.45 + 0.9 * clamp(body - lee + 0.4, 0.0, 1.0)));
  gl_FragColor = vec4(airOver(col, vPlace), a);
  #include <colorspace_fragment>
}`

const uniforms = () => ({
  ...lit,
  uTime: clock.uTime,
  uSky: clock.uSky,
  uNoise: clock.uNoise,
  uPower: power,
})

const water = (vertexShader: string, fragmentShader: string) =>
  new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: litDefines(),
    uniforms: uniforms(),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })

/** One column of water on its way down. */
type Drop = { o: number; y: number; t: number; hit: number }

/** Falls from the rim, slides where it meets rock, and flies on. */
function fly(c: Column, leap: number, over: number): Drop[] {
  const rim = c.points.findIndex((p, i) => (c.points[i + 1]?.what ?? 9) > 2)
  const lip = c.points[rim]
  const out: Drop[] = []
  // On the rim: slow and level, from a few metres back.
  const river = c.top > FALLS.top - 2 && c.side < 0 && over > 4
  const level = (o: number) => {
    if (river) return FALLS.top + 0.22 - 0.3 * ease(3, 0, o - lip.o)
    for (let i = rim; i + 1 < c.points.length; i++) {
      const [a, b] = [c.points[i], c.points[i + 1]]
      if (b.o > o && b.o > a.o)
        return a.y + ((b.y - a.y) * (o - a.o)) / (b.o - a.o) + 0.16
    }
    return lip.y + 0.2
  }
  for (let k = 5; k > 0; k--) {
    const back = (k / 5) * over
    out.push({
      o: lip.o + back,
      y: level(lip.o + back),
      t: -back / 2.4,
      hit: 0,
    })
  }
  let o = lip.o - 0.1
  let y = Math.min(out[4].y, level(lip.o) + 0.04)
  let vo = leap
  let vy = 0.5
  let hit = 0
  const dt = 0.03
  for (let t = 0; t < 7 && y > -0.35; t += dt) {
    out.push({ o, y, t, hit })
    vy = Math.min(vy + 9.8 * dt, 19)
    y -= vy * dt
    o -= vo * dt
    hit *= 0.965
    const wall = outAt(c, Math.max(y, 0.4)) - 0.16
    if (o <= wall) continue
    // The harder it lands, the whiter it leaves.
    const push = o - wall
    if (push > 0.08) {
      hit = Math.min(1, hit + push * 1.6 + vy * 0.012)
      vy *= clamp(1 - push * 0.55, 0.3, 1)
      vo = Math.max(vo * 0.6, leap * 0.55 + vy * 0.05)
    }
    o = wall
  }
  out.push({ o, y: -0.35, t: out[out.length - 1].t + dt, hit })
  return out
}

/** The same flight, cut into `n` even steps of time. */
function even(list: Drop[], n: number): Drop[] {
  const [a, z] = [list[0].t, list[list.length - 1].t]
  let i = 0
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = a + ((z - a) * k) / n
    while (i + 2 < list.length && list[i + 1].t < t) i++
    const [p, q] = [list[i], list[i + 1]]
    const u = clamp((t - p.t) / (q.t - p.t || 1), 0, 1)
    const mix = (f: (d: Drop) => number) => f(p) + (f(q) - f(p)) * u
    return {
      o: mix((d) => d.o),
      y: mix((d) => d.y),
      t,
      hit: mix((d) => d.hit),
    }
  })
}

class Sheets {
  pos: number[] = []
  flow: number[] = []
  way: number[] = []
  idx: number[] = []

  put(x: number, y: number, z: number, flow: number[], way: number[]) {
    this.pos.push(x, y, z)
    this.flow.push(...flow)
    this.way.push(...way)
    return this.pos.length / 3 - 1
  }

  grid(rows: number[][]) {
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i + 1 < rows[j].length; i++) {
        const [a, b, c, d] = [
          rows[j][i],
          rows[j][i + 1],
          rows[j + 1][i],
          rows[j + 1][i + 1],
        ]
        this.idx.push(a, b, d, a, d, c)
      }
  }

  build() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('flow', new T.Float32BufferAttribute(this.flow, 4))
    geo.setAttribute('way', new T.Float32BufferAttribute(this.way, 4))
    geo.setIndex(this.idx)
    geo.computeBoundingSphere()
    return geo
  }
}

const mean = (list: readonly number[]) =>
  list.reduce((a, b) => a + b, 0) / list.length

/** The sheets of one fall, and the pool that boils at its foot. */
function* sheets(track: GpTrack, land: Land, f: Fall, phone: boolean) {
  const great = f.power === 1
  const out = new Sheets()
  const mid = (f.s0 + f.s1) / 2
  const half = (f.s1 - f.s0) / 2
  const wide = half + f.spread + 0.4
  const step = phone ? 1.2 : 0.42
  const cols = Math.max(4, Math.round((wide * 2) / step))
  const rows = phone ? 16 : great ? 48 : 46
  const lines: { s: number; c: Column }[] = []
  for (let i = 0; i <= cols; i++) {
    const s = mid - wide + (2 * wide * i) / cols
    const c = column(track, land, s, f.side)
    if (c) lines.push({ s, c })
    if (i % 24 === 23) yield 'falls'
  }
  if (lines.length < 3) return null
  yield 'falls'
  const feet: { s: number; c: Column; o: number }[] = []
  const layers = phone ? [1] : [0, 1, 2]
  for (const layer of layers) {
    const leap = f.leap * [0.72, 1, 1.32][layer] + (great ? 0 : layer * 0.15)
    const raw: ReturnType<typeof even>[] = []
    for (const { c } of lines) {
      raw.push(even(fly(c, leap, great ? 7 : 2.6), rows))
      if (raw.length % 24 === 0) yield 'falls'
    }
    // Water does not follow every dent, and is one sheet from side to side.
    const flight: Drop[][] = []
    for (const [i, col] of raw.entries()) {
      const { c } = lines[i]
      const drops = col.map((d, j): Drop => {
        const near = [i - 2, i - 1, i, i + 1, i + 2].map(
          (k) => raw[clamp(k, 0, raw.length - 1)][j],
        )
        const o = mean(near.map((n) => n.o)) * 0.65 + d.o * 0.35
        return {
          ...d,
          o: Math.min(o, d.o + 0.1) - layer * 0.12,
          y: mean(near.map((n) => n.y)) * 0.7 + d.y * 0.3,
          t: mean(near.map((n) => n.t)),
        }
      })
      // Between two rows a ledge may stand out. The water goes over it.
      const ys = drops.map((d) => d.y)
      drops.forEach((d, j) => {
        if (d.t <= 0) return
        const [high, low] = [ys[j - 1], ys[j + 1] ?? d.y]
        for (let k = 0; k <= 6; k++) {
          const y = Math.max(0.4, high + ((low - high) * k) / 6)
          d.o = Math.min(d.o, outAt(c, y) - 0.2 - layer * 0.06)
        }
      })
      flight.push(drops)
      if (i % 24 === 23) yield 'falls'
    }
    yield 'falls'
    const grid = Array.from({ length: rows + 1 }, () => [] as number[])
    for (const [i, { s, c }] of lines.entries()) {
      if (i % 24 === 23) yield 'falls'
      const a = c.at(0, 0)
      const b = c.at(-1, 0)
      flight[i].forEach((d, j) => {
        const q = c.at(d.o, d.y)
        const t = Math.max(0, d.t)
        // It frays along its sides, and widens as it falls.
        const ragged = (noise2(s * 0.9, t * 1.7 + layer * 5) - 0.5) * 1.1
        const room =
          half + f.spread * ease(0, 2.4, t) - Math.abs(s - mid) + ragged
        let dense = ease(-0.1, great ? 2.2 : 1.3, room)
        for (const [at, w, long] of f.parts ?? []) {
          const gap = w * (1 - ease(0.1, long, t)) * 0.5
          dense *= ease(gap * 0.55, gap + 0.5, Math.abs(s - at) + 0.001)
        }
        dense *= 0.82 + 0.3 * noise2(s * 0.32 + layer * 3, 4.2)
        grid[j].push(
          out.put(
            q.x,
            q.y,
            q.z,
            [s, d.t, dense, d.hit],
            [b.x - a.x, 0, b.z - a.z, layer],
          ),
        )
      })
      if (layer === layers[layers.length >> 1])
        feet.push({ s, c, o: flight[i][rows].o })
    }
    out.grid(grid)
    yield 'falls'
  }
  yield 'falls'
  // The pool below.
  const reach = great ? 9 : 4.2
  const back = great ? 2.6 : 1.4
  const grid: number[][] = []
  const deep = phone ? 5 : 12
  for (let j = 0; j <= deep; j++) {
    const row: number[] = []
    feet.forEach(({ s, c, o }, i) => {
      if (i % 2) return
      const u = j / deep
      const at = o + back - u * (reach + back)
      const q = c.at(at, 0.04)
      const side = ease(wide, wide * 0.55, Math.abs(s - mid))
      const here = Math.abs(at - o + 0.4)
      const rise = Math.exp(-here * here * (great ? 0.16 : 0.5)) * side
      row.push(
        out.put(
          q.x,
          0.04 + rise * (great ? 0.75 : 0.32),
          q.z,
          [
            s,
            0,
            ease(1, 0.15, u) * side * (j ? 1 : 0.4),
            rise * (great ? 0.8 : 0.4),
          ],
          [0, 0, 0.001, 3],
        ),
      )
    })
    grid.push(row)
  }
  out.grid(grid)
  return { geo: out.build(), feet }
}

type Puff = {
  x: number
  y: number
  z: number
  to: [number, number, number]
  life: number
  size: [number, number]
  alpha: number
}

/** Clouds that roll away from the foot, and veils that peel off on the way. */
function* puffs(
  f: Fall,
  feet: { s: number; c: Column; o: number }[],
  phone: boolean,
): Generator<Puff> {
  const great = f.power === 1
  const many = Math.round((great ? 64 : 11) * (phone ? 0.35 : 1))
  for (let i = 0; i < many; i++) {
    const r = (k: number) => dice(i, k, Math.round(f.s0))
    const u = r(1)
    const { c, o } =
      feet[Math.min(feet.length - 1, Math.floor(u * feet.length))]
    const high = i % 4 === 3
    const at = c.at(o - r(2) * (great ? 3.5 : 1.2), 0)
    const away = c.at(o - 1, 0)
    const home = c.at(o, 0)
    const [dx, dz] = [away.x - home.x, away.z - home.z]
    const far = (great ? 3 + r(3) * 6.5 : 1.4 + r(3) * 2) * (high ? 0.5 : 1)
    const slip = (r(4) - 0.5) * (great ? 9 : 2.4)
    yield {
      x: at.x,
      y: high ? 3 + r(5) * c.top * 0.62 : 0.2 + r(5) * (great ? 1.6 : 0.4),
      z: at.z,
      to: [
        dx * far - dz * slip,
        high ? -2 - r(6) * 3 : great ? 2.5 + r(6) * 8 : 1 + r(6) * 2.2,
        dz * far + dx * slip,
      ],
      life: great ? 4.5 + r(7) * 4 : 2.6 + r(7) * 1.6,
      size: great
        ? [1.6 + r(8) * 1.4, high ? 4 + r(9) * 2 : 5.5 + r(9) * 4.5]
        : [0.7, 2.2 + r(9) * 1.4],
      alpha: (high ? 0.2 : great ? 0.42 : 0.36) * (0.7 + 0.6 * r(10)),
    }
  }
}

/** Plays the part of a `Rig` for a mesh whose shader does all the moving. */
class Still {
  readonly root = new T.Group()
  constructor(readonly meshes: readonly T.Mesh[]) {
    for (const m of meshes) {
      m.frustumCulled = false
      m.matrixAutoUpdate = false
      m.updateMatrix()
    }
  }
  addTo(o: T.Object3D) {
    for (const m of this.meshes) o.add(m)
  }
  pose() {}
  show(level: number) {
    for (const m of this.meshes) m.visible = level >= 0
  }
}

export function* falling(
  track: GpTrack,
  land: Land,
  phone: boolean,
): Steps<Actor[]> {
  const body = water(SHEET_VERTEX, SHEET)
  const cloud = water(MIST_VERTEX, MIST)
  const card = new T.PlaneGeometry(2, 2)
  const out: Actor[] = []
  for (const f of FALLS_ALL) {
    const made = yield* sheets(track, land, f, phone)
    if (!made) continue
    const { geo, feet } = made
    const { c } = feet[feet.length >> 1]
    const at = c.at(3, 0)
    const sheet = new T.Mesh(geo, body)
    sheet.renderOrder = 2
    const list = [...puffs(f, feet, phone)]
    const mist = new T.InstancedBufferGeometry()
    mist.setAttribute('position', card.getAttribute('position'))
    mist.setIndex(card.index)
    const add = (name: string, of: (p: Puff, i: number) => number[]) =>
      mist.setAttribute(
        name,
        new T.InstancedBufferAttribute(new Float32Array(list.flatMap(of)), 4),
      )
    add('from', (p, i) => [p.x, p.y, p.z, hash(i * 3.7 + f.s0)])
    add('drift', (p) => [...p.to, p.life])
    add('grow', (p) => [...p.size, p.alpha, 0])
    mist.instanceCount = list.length
    const veil = new T.Mesh(mist, cloud)
    veil.renderOrder = 2.5
    out.push({
      rig: new Still([sheet, veil]) as unknown as Actor['rig'],
      at: new T.Vector3(at.x, c.top / 2, at.z),
      radius: c.top / 2 + (f.s1 - f.s0) / 2 + 9,
      live: true,
    })
  }
  return out
}
