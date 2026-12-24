// The water in the tank: light that dances over its walls and its floor, the
// surface overhead, and beams that fall in through the round windows.
import * as T from 'three'
import type { GpSample, GpTrack } from '../../../../gp/types'
import type { Actor } from '../../cast'
import { sampleAt } from '../../course'
import { hash } from '../../mesh'
import { clock } from '../../world'
import { FORK } from './place'
import { SHINE, still } from './still'
import { skinAt } from './sweep'

/** Middle and radius of the tank above the floor of its chute. */
export const TANK = { up: 1.9, r: 4.15, sides: 14 }
/** The angle at which side `k` of the tank begins, from right to left. */
export const sideAt = (k: number) => Math.PI * (-0.12 + (1.24 * k) / TANK.sides)
/** Four metres of every twelve have a window on each side. */
export const windowAt = (s: number) =>
  Math.floor((s - FORK.s0 - 1) / 4) % 3 === 1
/** The first of its windows, and the metres from one to the next. */
export const WINDOW = { s: FORK.s0 + 5, long: 4, every: 12 }
/** First and last side of each window. */
export const PANES = [
  [2, 5],
  [9, 12],
] as const
/** The floor lies flat, and climbs a little where it meets the walls. */
export const FLOOR = [-3.8, -3.1, -1.1, 1.1, 3.1, 3.8]
export const floorOf = (p: GpSample, lat: number, far = false) =>
  Math.max(
    skinAt(p, 3.1, far),
    skinAt(p, lat, far) + (Math.abs(lat) > 3.2 ? 0.04 : 0),
  )
/** Metres from the floor to the surface. */
const LEVEL = 5

const VERTEX = `
attribute vec3 at;
uniform float uTime;
varying vec3 vAt;
void main() {
  vAt = at;
  vec3 p = position;
  if (at.z > 0.5 && at.z < 1.5)
    p.y += 0.09 * sin(at.y * 1.3 + uTime * 1.7) + 0.07 * sin(at.x * 2.1 - uTime * 2.3 + at.y * 0.4);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`

const FRAGMENT = `
uniform float uTime, uNight;
varying vec3 vAt;
/** Where waves gather the light: bright threads with dark cells between them. */
float net(vec2 q, float t) {
  vec2 p = mod(q * 6.2831853, 6.2831853) - 250.0;
  vec2 i = p;
  float c = 1.0;
  for (int n = 1; n < 5; n++) {
    float k = t * (1.0 - 3.5 / float(n));
    i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + k) / 0.005), p.y / (cos(i.y + k) / 0.005)));
  }
  c = 1.17 - pow(c / 4.0, 1.4);
  return pow(abs(c), 8.0);
}
void main() {
  vec3 c;
  if (vAt.z < 0.5) {
    float fine = net(vAt.xy * 0.26, uTime * 0.55);
    float broad = net(vAt.yx * 0.11 + 0.3, uTime * 0.35 + 4.0);
    c = vec3(0.45, 1.0, 0.88) * (fine * 0.55 + broad * 0.3);
  } else if (vAt.z < 1.5) {
    // From below it is a mirror with holes full of sky.
    float w = net(vAt.xy * vec2(0.2, 0.13) + 0.6, uTime * 0.8);
    float rim = smoothstep(2.0, 2.9, abs(vAt.x));
    c = mix(vec3(0.03, 0.2, 0.2), vec3(0.85, 1.0, 0.95), min(1.0, w * 0.85)) + vec3(0.25, 0.5, 0.45) * rim;
  } else if (vAt.z > 2.5) {
    // Two bright bars across a pane, and a rim of green.
    float bar = fract((vAt.x + vAt.y) * 0.55 + 0.1);
    float lit = smoothstep(0.3, 0.33, bar) * (1.0 - smoothstep(0.46, 0.49, bar)) + 0.5 * smoothstep(0.54, 0.56, bar) * (1.0 - smoothstep(0.6, 0.62, bar));
    c = vec3(0.02, 0.09, 0.085) + vec3(0.5, 0.85, 0.85) * lit * 0.13;
  } else {
    float across = sin(3.14159 * fract(vAt.x));
    float streaks = 0.55 + 0.45 * sin(vAt.x * 31.0 + uTime * 0.9) * sin(vAt.x * 13.0 - uTime * 0.6);
    c = vec3(0.75, 1.0, 0.9) * across * streaks * vAt.y * vAt.y * 0.34;
  }
  gl_FragColor = vec4(c * mix(1.0, 0.75, uNight), 0.0);
  #include <colorspace_fragment>
}`

/** Everything in the tank that moves by itself, in one mesh. */
export function tankWater(track: GpTrack): Actor {
  const pos: number[] = []
  const at: number[] = []
  const idx: number[] = []
  const put = (p: GpSample, lat: number, up: number, q: readonly number[]) => {
    pos.push(p.x - p.nx * lat, p.y - p.ny * lat + up, p.z - p.nz * lat)
    at.push(...q)
    return pos.length / 3 - 1
  }
  const sheet = (
    s0: number,
    s1: number,
    step: number,
    row: (s: number, p: GpSample) => number[],
  ) => {
    let last = row(s0, sampleAt(track, s0))
    for (let s = s0; s < s1 - 0.01; s += step) {
      const t = Math.min(s1, s + step)
      const next = row(t, sampleAt(track, t))
      for (let k = 0; k + 1 < last.length; k++)
        idx.push(
          last[k],
          last[k + 1],
          next[k],
          last[k + 1],
          next[k + 1],
          next[k],
        )
      last = next
    }
  }
  const r = TANK.r - 0.07
  const [a, z] = [FORK.s0 + 1, FORK.s1]
  sheet(a, z, 2, (s, p) =>
    Array.from({ length: TANK.sides + 1 }, (_, k) => {
      const q = sideAt(k)
      return put(p, Math.cos(q) * r, TANK.up + Math.sin(q) * r, [q * r, s, 0])
    }),
  )
  sheet(a + 2, z - 2, 2, (s, p) =>
    FLOOR.map((lat) => put(p, lat, floorOf(p, lat) + 0.05, [lat, s, 0])),
  )
  const half = Math.sqrt(r * r - (LEVEL - TANK.up) ** 2)
  sheet(a + 1, z - 1, 1, (s, p) =>
    [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) =>
      put(p, u * half, LEVEL, [u * half, s, 1]),
    ),
  )
  // Each window lets three thin sheets of light in, one behind the other.
  for (let s = WINDOW.s; s < z - 4; s += WINDOW.every) {
    for (const [k0, k1] of PANES)
      sheet(s, s + WINDOW.long, 2, (q, p) =>
        Array.from({ length: k1 - k0 + 1 }, (_, i) => {
          const a = sideAt(k0 + i)
          const w = TANK.r - 0.02
          return put(p, Math.cos(a) * w, TANK.up + Math.sin(a) * w, [
            q - s,
            i * 0.9,
            3,
          ])
        }),
      )
    for (const e of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const q = s + 0.2 + i * 1.2
        const lean = 1.6 + hash(q + e) * 1.4
        const [p0, p1, p2, p3] = [q, q + 1.4, q + lean, q + lean + 2].map((v) =>
          sampleAt(track, Math.min(z, v)),
        )
        const n = pos.length / 3
        put(p0, e * 2.95, 4.75, [0, 1, 2])
        put(p1, e * 2.95, 4.75, [0.999, 1, 2])
        put(p2, e * -1.6, 0.4, [0, 0.12, 2])
        put(p3, e * -1.6, 0.4, [0.999, 0.12, 2])
        idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('at', new T.Float32BufferAttribute(at, 3))
  geo.setIndex(idx)
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: { uTime: clock.uTime, uNight: clock.uNight },
      ...SHINE,
    }),
  )
  const m = sampleAt(track, (a + z) / 2)
  return still(mesh, { x: m.x, y: m.y + 3, z: m.z }, (z - a) / 2 + 6)
}
