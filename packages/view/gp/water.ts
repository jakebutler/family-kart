import * as T from 'three'
import { at, spanOf } from '../../gp/track'
import type { GpSample, GpTrack } from '../../gp/types'
import { type Land, reach } from './land'
import { lit, litDefines, LIT_PARS } from './light'
import { hash } from './mesh'
import type { Sight } from './sight'
import { clock, Pieces, ROUND_FOG } from './world'

const RIVER = 0
const CREEK = 1
const FALL = 2
const CURRENT = 3
const DRAFT = 4
const SHAFT = 5
const RAINBOW = 6
const VEIL = 7

/** The great falls stand where the gorge bends, straight ahead of the leap. */
export const FALLS = { s0: 782, s1: 822, top: 37.4 }

const VERTEX = `
attribute vec4 flow;
varying vec4 vFlow;
varying vec3 vPlace;
#include <common>
#include <fog_pars_vertex>
void main() {
  vFlow = flow;
  vPlace = position;
  vec4 mvPosition = viewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  ${ROUND_FOG}
}`

const FRAGMENT = `
uniform float uTime, uUnder, uRain;
uniform vec3 uSky, uSunTint;
uniform sampler2D uNoise;
varying vec4 vFlow;
varying vec3 vPlace;
#include <common>
#include <fog_pars_fragment>
${LIT_PARS}
#ifdef FINE
uniform sampler2D uRelief;
#endif
float tex(vec2 p) { return texture2D(uNoise, p).g; }
void main() {
  float kind = floor(vFlow.z + 0.5);
  float u = vFlow.x, v = vFlow.y, k = vFlow.w;
  vec3 col = vec3(1.0);
  float a = 0.0;
  if (kind < 1.5) {
    float speed = kind < 0.5 ? 1.0 : 2.4;
    vec2 p = vec2(u * 0.028 - uTime * 0.03 * speed, v * 0.05);
    float r = tex(p) * 0.55 + tex(p * 2.3 + vec2(uTime * -0.021, 0.013 * uTime)) * 0.45;
    float line = 1.0 - smoothstep(0.0, 0.035, abs(r - 0.5));
    float foam = smoothstep(0.62 - k * 0.55, 0.7 - k * 0.5, r + k * 0.25);
    vec3 deep = kind < 0.5 ? vec3(0.02, 0.29, 0.36) : vec3(0.06, 0.40, 0.46);
    vec3 view = normalize(cameraPosition - vPlace);
    float graze = pow(1.0 - abs(view.y), 2.2);
    col = mix(deep, uSky, 0.18 + 0.62 * graze);
    col = mix(col, vec3(0.86, 0.98, 1.0), line * 0.42);
    col = mix(col, vec3(1.0), foam * (0.55 + 0.45 * k));
    a = mix(kind < 0.5 ? 0.6 : 0.88, 0.96, max(graze * 0.6, foam));
    if (!gl_FrontFacing) {
      // Seen from below: a bright, moving ceiling.
      col = mix(vec3(0.10, 0.56, 0.62), vec3(0.75, 1.0, 0.96), line * 0.85 + foam * 0.4);
      a = 0.62;
    }
#ifdef FINE
    else {
      // Ripples that bend what they mirror, and a bed that shows in the shallows.
      vec2 run = vec2(uTime * 0.05 * speed, uTime * 0.012);
      vec2 at = vec2(u, v);
      vec2 w = texture2D(uRelief, at * 0.045 - run).rg + texture2D(uRelief, at.yx * 0.11 + run.yx * vec2(1.0, -1.7)).rg
        + 0.7 * texture2D(uRelief, at * 0.29 - run * 3.1).rg - 1.35;
      float eye = distance(cameraPosition, vPlace);
      vec3 n = normalize(vec3(w.x * 0.36, 1.0 + eye * 0.014, w.y * 0.36));
      float sun = sunAt(vPlace, vec3(0.0, 1.0, 0.0)) * cloudAt(vPlace.xz);
      float bed = texture2D(uOpen, (vPlace.xz - uOpenBox.xy) * uOpenBox.zw).b;
      float depth = kind < 0.5 ? max(0.0, vPlace.y - bed) : 0.8;
      vec3 shoal = vec3(0.13, 0.62, 0.56);
      vec3 basin = vec3(0.012, 0.19, 0.31);
      vec3 body = mix(shoal, basin, smoothstep(0.3, 6.5, depth)) * (0.45 + 0.7 * sun);
      float f = 0.03 + 0.97 * pow(1.0 - max(0.0, dot(view, n)), 5.0);
      vec3 ray = reflect(-view, n);
      ray.y = abs(ray.y);
      vec3 sky = skyAt(ray);
      // Lace: thin foam that rides on the ripples, thick at the banks.
      float web = texture2D(uRelief, at * 0.034 - run * 0.7 + w * 0.02).b;
      float lace = (1.0 - smoothstep(0.02, 0.2, web)) * smoothstep(0.5, 0.68, r + k * 0.5);
      float wash = sin(uTime * 1.1 + r * 9.0) * 0.16;
      float shore = kind < 0.5 ? 1.0 - smoothstep(0.25, 1.15 + wash, depth + (r - 0.5) * 0.9) : 0.0;
      float white = clamp(max(lace * 0.75, max(foam * k, shore * 0.85)), 0.0, 1.0);
      col = mix(body, sky, min(1.0, f + 0.1));
      col = mix(col, uSky * 0.35 + (uSunHue * 0.95 * sun + 0.25) * (1.0 - 0.8 * uNight), white);
      float hot = pow(max(0.0, dot(ray, uSunDir)), 220.0) * 9.0 + pow(max(0.0, dot(ray, uSunDir)), 40.0) * 0.35;
      col += uSunHue * hot * sun * (1.0 - white);
      col += lampGleam(vPlace, ray) * (0.25 + f);
      a = clamp(max(mix(0.34, 0.93, smoothstep(0.1, 4.2, depth)), max(f + 0.12, white)), 0.0, 1.0);
      if (kind > 0.5) a = max(a, 0.86);
    }
#endif
  } else if (kind < 2.5) {
    // Three speeds of falling water, darker where it breaks up.
    float d = -uTime * 0.62;
    float s1 = tex(vec2(v * 0.045, u * 0.006 + d * 0.35));
    float s2 = tex(vec2(v * 0.13, u * 0.011 + d * 0.62));
    float s3 = tex(vec2(v * 0.31, u * 0.021 + d));
    float body = s1 * 0.45 + s2 * 0.35 + s3 * 0.2;
#ifdef FINE
    // Fine threads break up the edges of the sheets.
    body += (tex(vec2(v * 0.71, u * 0.034 + d * 1.5)) - 0.5) * 0.3 + (tex(vec2(v * 1.7, u * 0.06 + d * 2.1)) - 0.5) * 0.14;
#endif
    col = mix(vec3(0.33, 0.68, 0.80), vec3(0.97, 1.0, 1.0), smoothstep(0.34, 0.6, body));
    col *= 0.9 + 0.1 * uSunTint;
    a = smoothstep(0.0, 0.3, k - (0.62 - body) * 0.8) * 0.96;
  } else if (kind < 3.5) {
    float s = tex(vec2(v * 0.11, u * 0.012 - uTime * 0.21));
    float t = tex(vec2(v * 0.23 + 0.4, u * 0.02 - uTime * 0.34));
    float line = smoothstep(0.58, 0.72, s * 0.6 + t * 0.4);
    col = mix(vec3(0.35, 0.95, 1.0), vec3(1.0), line);
    a = (0.07 + line * 0.55) * k * smoothstep(3.0, 16.0, distance(cameraPosition, vPlace));
  } else if (kind < 4.5) {
    float s = tex(vec2(v * 0.09 + u * 0.006, u * 0.012 - uTime * 0.16));
    float line = smoothstep(0.6, 0.74, s);
    col = mix(vec3(0.82, 0.97, 1.0), vec3(1.0, 0.95, 0.7), line * 0.5);
    a = (0.04 + line * 0.5) * k * smoothstep(5.0, 26.0, distance(cameraPosition, vPlace));
  } else if (kind < 5.5) {
    float s = 0.6 + 0.4 * sin(uTime * 0.7 + v);
    col = vec3(0.75, 1.0, 0.95);
    a = k * 0.2 * s * uUnder;
  } else if (kind > 6.5) {
    // Ropes of water with clear gaps, so the road beyond stays in view.
    float s = tex(vec2(v * 0.21, u * 0.008 - uTime * 0.5));
    float t = tex(vec2(v * 0.47 + 0.3, u * 0.016 - uTime * 0.8));
    float line = smoothstep(0.5, 0.66, s * 0.6 + t * 0.4);
    col = mix(vec3(0.62, 0.88, 0.96), vec3(1.0), line);
    a = 0.05 + line * 0.7;
  } else {
    vec3 hue = clamp(abs(fract(v * 0.82 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
    col = mix(vec3(1.0), hue, 0.75);
    a = sin(v * 3.1416) * 0.42 * k * (1.0 - uRain * 0.8);
  }
  if (a < 0.012) discard;
#ifdef FINE
  if (kind > 1.5 && kind < 2.5 || kind > 6.5) {
    float sun = sunAt(vPlace, uSunDir);
    col *= mix(vec3(0.62, 0.74, 0.88), vec3(1.02) + uSunHue * 0.12, sun);
  }
#endif
  if (kind > 0.5 && !(kind > 5.5 && kind < 6.5)) col *= 1.0 - 0.72 * uNight;
  col += lampAt(vPlace, vec3(0.0, 1.0, 0.0)) * 0.2;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`

class Sheet {
  pos: number[] = []
  flow: number[] = []
  idx: number[] = []
  marks: number[] = [0]

  vert(
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    kind: number,
    k = 0,
  ) {
    this.pos.push(x, y, z)
    this.flow.push(u, v, kind, k)
    return this.pos.length / 3 - 1
  }

  /** Rows of vertices, joined into quads. */
  grid(rows: number[][]) {
    for (let j = 0; j + 1 < rows.length; j++)
      for (let i = 0; i + 1 < rows[j].length; i++) {
        const a = rows[j][i]
        const b = rows[j][i + 1]
        const c = rows[j + 1][i]
        const d = rows[j + 1][i + 1]
        this.idx.push(a, b, d, a, d, c)
      }
  }

  /** Ends one piece that is shown or hidden as a whole. */
  cut() {
    this.marks.push(this.idx.length)
  }
}

export function buildWater(track: GpTrack, land: Land, sight?: Sight) {
  const w = track.water[0]
  const sheet = new Sheet()
  const lip = track.glide[0].s
  const sample = (s: number) =>
    track.samples[Math.round(s / 2) % track.samples.length]
  const spot = (p: GpSample, lat: number) => ({
    x: p.x - p.nx * lat,
    z: p.z - p.nz * lat,
  })

  // Tubes of fast water, and shafts of light, lie below the surface.
  for (const c of track.currents) {
    const rows: number[][] = []
    for (let s = c.s0; s <= c.s1; s += 4) {
      const p = at(track, s, c.lateral)
      const fade = Math.min(1, (s - c.s0) / 8, (c.s1 - s) / 8)
      const row: number[] = []
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const r = c.radius * 0.92
        row.push(
          sheet.vert(
            p.x + Math.cos(p.yaw) * Math.cos(a) * r,
            c.y + Math.sin(a) * r,
            p.z + Math.sin(p.yaw) * Math.cos(a) * r,
            s,
            i,
            CURRENT,
            fade,
          ),
        )
      }
      rows.push(row)
    }
    sheet.grid(rows)
  }
  for (let i = 0; i < 16; i++) {
    const p = sample(708 + i * 15)
    const o = spot(p, (hash(i * 3.3) - 0.5) * 22)
    const size = 1.2 + hash(i) * 2
    const lean = 3 + hash(i * 7) * 2
    sheet.grid([
      [
        sheet.vert(o.x - size, 0, o.z, 0, i, SHAFT, 1),
        sheet.vert(o.x + size, 0, o.z + 0.6, 0, i, SHAFT, 1),
      ],
      [
        sheet.vert(o.x - size * 2 + lean, -8, o.z + lean, 8, i, SHAFT, 0),
        sheet.vert(o.x + size * 2 + lean, -8, o.z + lean, 8, i, SHAFT, 0),
      ],
    ])
  }

  // The great falls, from the river on the rim to the pool.
  const curve: [number, number][] = [
    [9, 0.2],
    [5.4, 0],
    [2.2, -1.6],
    [0.9, -7],
    [0.4, -18],
    [0.1, -FALLS.top - 0.4],
  ]
  const falls: number[][] = []
  curve.forEach(([out, drop], j) => {
    const row: number[] = []
    for (let s = FALLS.s0; s <= FALLS.s1; s += 4) {
      const p = sample(s)
      const o = spot(p, -reach(p, -1) - out)
      const edge = Math.min(1, (s - FALLS.s0 + 1) / 5, (FALLS.s1 - s + 1) / 5)
      row.push(
        sheet.vert(
          o.x,
          FALLS.top + drop,
          o.z,
          -drop * 6,
          s,
          FALL,
          0.45 + edge * 0.7,
        ),
      )
    }
    falls.push(row)
  })
  sheet.grid(falls)
  const feeder: number[][] = []
  for (let out = 7; out <= 47; out += 10) {
    const row: number[] = []
    for (let i = 0; i <= 4; i++) {
      const p = sample(FALLS.s0 + ((FALLS.s1 - FALLS.s0) * i) / 4)
      const o = spot(p, -reach(p, -1) - out)
      row.push(sheet.vert(o.x, FALLS.top + 0.25, o.z, -out, i * 10, CREEK, 0.2))
    }
    feeder.push(row)
  }
  sheet.grid(feeder)
  sheet.cut()
  // Two small cascades beside the leap.
  for (const side of [-1, 1]) {
    const rows: number[][] = []
    for (let s = lip + 4; s <= w.s0 + 4; s += 4) {
      const p = sample(s)
      const row: number[] = []
      for (let i = 0; i <= 2; i++) {
        const lat = side * (reach(p, side) - 0.4 - i * 1.6)
        const o = spot(p, lat)
        row.push(
          sheet.vert(
            o.x,
            p.y - p.ny * lat + 0.35,
            o.z,
            (s - lip) * 8,
            i * 1.6 + side * 9,
            FALL,
            i === 1 ? 1.1 : 0.55,
          ),
        )
      }
      rows.push(side < 0 ? row : row.reverse())
    }
    sheet.grid(rows)
  }
  sheet.cut()
  // The river fills the gorge from wall to wall. It hides what lies behind it,
  // seen from above or from below, so it comes after those parts.
  const river: number[][] = []
  for (let s = w.s0 - 6; s <= w.s1 + 8; s += 4) {
    const p = sample(s)
    const l = -reach(p, -1) - 1.6
    const r = reach(p, 1) + 1.6
    const row: number[] = []
    for (let i = 0; i <= 6; i++) {
      const u = [0, 0.09, 0.28, 0.5, 0.72, 0.91, 1][i]
      const lat = l + (r - l) * u
      const o = spot(p, lat)
      const plunge =
        Math.max(0, 1 - Math.max(0, FALLS.s0 - s, s - FALLS.s1) / 14) *
        Math.max(0, 1 - (lat - l) / 15)
      const weir = Math.max(0, 1 - (s - w.s0 + 6) / 14)
      const shore = i === 0 || i === 6 ? 0.55 : 0
      const beach = Math.max(0, (s - w.s1 + 14) / 24)
      row.push(
        sheet.vert(
          o.x,
          0,
          o.z,
          s,
          lat,
          RIVER,
          Math.max(plunge, weir, shore, beach),
        ),
      )
    }
    river.push(row)
  }
  for (let j = 0; j + 1 < river.length; j += 8) {
    sheet.grid(river.slice(j, j + 9))
    sheet.cut()
  }

  for (const d of track.updrafts) {
    const p = at(track, d.s, d.lateral)
    const rows: number[][] = []
    for (let j = 0; j <= 4; j++) {
      const y = 0.4 + j * 6.4
      const row: number[] = []
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * Math.PI * 2
        const r = d.radius * (0.55 + j * 0.1)
        row.push(
          sheet.vert(
            p.x + Math.cos(a) * r,
            y,
            p.z + Math.sin(a) * r,
            y,
            i * 1.1,
            DRAFT,
            j === 0 || j === 4 ? 0 : 1,
          ),
        )
      }
      rows.push(row)
    }
    sheet.grid(rows)
    sheet.cut()
  }
  const bow = sample(772)
  const arc: number[][] = [[], []]
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI
    const fade = Math.min(1, i / 3, (18 - i) / 3)
    ;[17, 20.4].forEach((r, j) => {
      const o = spot(bow, -7 + Math.cos(a) * r * 0.86)
      arc[j].push(sheet.vert(o.x, Math.sin(a) * r, o.z, i, j, RAINBOW, fade))
    })
  }
  sheet.grid(arc)
  sheet.cut()

  // Creeks under the log jump and the trestle.
  const trestle = spanOf(track, 'trestle')
  for (const [s, wide, y] of [
    [393, 5.4, -5.5],
    [trestle.s0 + 38, 7, -6.7],
  ]) {
    const p = sample(s)
    const rows: number[][] = []
    for (let lat = -54; lat <= 54; lat += 9) {
      const o = spot(p, lat)
      const bend = Math.sin(lat * 0.07) * 3
      rows.push(
        [-1, -0.5, 0.5, 1].map((e) => {
          const along = e * wide + bend
          return sheet.vert(
            o.x + p.tx * along,
            Math.max(y, Math.min(y + 1.5, land.height(o.x, o.z) + 0.2)),
            o.z + p.tz * along,
            lat,
            e * wide,
            CREEK,
            Math.abs(e) === 1 ? 0.6 : 0.1,
          )
        }),
      )
    }
    sheet.grid(rows)
    sheet.cut()
  }

  // Water spills from the mill flume, right across the road.
  for (const h of track.hazards) {
    if (h.kind !== 'curtain' || h.periodTicks > 1) continue
    const p = sample(h.s)
    const l = -reach(p, -1)
    const r = reach(p, 1)
    const rows = [6.1, 4, 2, 0].map((y) =>
      Array.from({ length: 6 }, (_, i) => {
        const o = spot(p, l + ((r - l) * i) / 5)
        return sheet.vert(o.x, p.y + y, o.z, (6 - y) * 7, i * 3.4, VEIL, 1)
      }),
    )
    sheet.grid(rows)
    sheet.cut()
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(sheet.pos, 3))
  geo.setAttribute('flow', new T.Float32BufferAttribute(sheet.flow, 4))
  geo.setIndex(sheet.idx)
  const mat = new T.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    // Draw both faces in one call; the shader tells them apart.
    forceSinglePass: true,
    fog: true,
    defines: litDefines(),
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ...lit,
      uUnder: { value: 0 },
      uSunTint: { value: new T.Color('#ffffff') },
      uTime: clock.uTime,
      uRain: clock.uRain,
      uSky: clock.uSky,
      uNoise: clock.uNoise,
    },
  })
  const pieces = new Pieces(geo, mat, sheet.marks, sight)
  pieces.mesh.renderOrder = 1
  return {
    pieces,
    mesh: pieces.mesh,
    view(cam: T.PerspectiveCamera, fogFar: number, under: number, bin: number) {
      mat.uniforms.uUnder.value = under
      pieces.view(cam, fogFar, bin)
    },
    tint(sun: T.Color) {
      mat.uniforms.uSunTint.value.copy(sun)
    },
  }
}
