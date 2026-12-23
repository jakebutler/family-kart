import * as T from 'three'
import { clock } from './world'

export type LapSky = {
  zenith: string
  horizon: string
  fog: string
  near: number
  far: number
  sun: string
  hemiSky: string
  hemiGround: string
  /** Where the sun hangs: degrees clockwise from north, then up. */
  at: [number, number]
  cloud: string
  cover: number
  rain: number
  sunPower: number
  hemiPower: number
  /** 0 by day, 1 on a dark night: lamps, windows, stars and glowing paint. */
  night?: number
  /** Brightness of the finished picture. 1 if left out. */
  exposure?: number
  /** Glare around lamps, fire and sun: 0 is none, 1 is usual. */
  bloom?: number
  /** Strength of colours: 1 leaves them as they are. */
  saturation?: number
  /** Tints of bright and of dark parts: white and black change nothing. */
  gain?: string
  lift?: string
}

/** What a sky has where it does not say. */
const USUAL = {
  night: 0,
  exposure: 1,
  bloom: 1,
  saturation: 1.08,
  gain: '#ffffff',
  lift: '#000000',
}

/**
 * A clear frosty night under a full moon, to start from. Keep `sun` pale blue
 * and `sunPower` low, and let lamps and glowing paint carry the light.
 */
export const NIGHT_SKY: LapSky = {
  zenith: '#0b1440',
  horizon: '#3a4f94',
  fog: '#2c3c78',
  near: 34,
  far: 200,
  sun: '#a9c4ff',
  hemiSky: '#6f86d6',
  hemiGround: '#3a3f6e',
  at: [212, 34],
  cloud: '#4a5a9a',
  cover: 0.34,
  rain: 0,
  sunPower: 1.15,
  hemiPower: 0.95,
  night: 1,
  exposure: 1.1,
  bloom: 1.35,
  saturation: 1.12,
  lift: '#04061a',
}

/** A bright morning, a mountain shower, then the last lap at sunset. */
export const LAP_SKY: LapSky[] = [
  {
    zenith: '#2f86d8',
    horizon: '#c4ecf4',
    fog: '#b4deea',
    near: 60,
    far: 225,
    sun: '#fff0cc',
    hemiSky: '#e4f4ff',
    hemiGround: '#8fa86a',
    at: [232, 38],
    cloud: '#ffffff',
    cover: 0.5,
    rain: 0,
    sunPower: 2.5,
    hemiPower: 1.75,
  },
  {
    zenith: '#51708c',
    horizon: '#b3c8cc',
    fog: '#a3bcc2',
    near: 26,
    far: 165,
    sun: '#e2ecf0',
    hemiSky: '#d5e4ea',
    hemiGround: '#758a80',
    at: [232, 46],
    cloud: '#dbe6ea',
    cover: 0.78,
    rain: 1,
    sunPower: 1.35,
    hemiPower: 1.95,
  },
  {
    zenith: '#4c3b8f',
    horizon: '#ffc185',
    fog: '#f0ac86',
    near: 40,
    far: 200,
    sun: '#ffcf96',
    hemiSky: '#ffd6bd',
    hemiGround: '#7a5a78',
    at: [250, 13],
    cloud: '#ffb3a0',
    cover: 0.46,
    rain: 0,
    sunPower: 2.55,
    hemiPower: 1.6,
  },
]

export const WATER_FOG = { color: '#1c8fa6', near: 3, far: 62 }

/** Sky settings part-way between two laps, so that weather rolls in. */
export class SkyMix {
  readonly zenith = new T.Color()
  readonly horizon = new T.Color()
  readonly fog = new T.Color()
  readonly sun = new T.Color()
  readonly hemiSky = new T.Color()
  readonly hemiGround = new T.Color()
  readonly cloud = new T.Color()
  readonly dir = new T.Vector3()
  near = 0
  far = 0
  cover = 0
  rain = 0
  sunPower = 0
  hemiPower = 0
  night = 0
  exposure = 1
  bloom = 1
  saturation = 1
  readonly gain = new T.Color(1, 1, 1)
  readonly lift = new T.Color(0, 0, 0)
  private lap = -1
  private from = 0
  private u = 1
  private a = new T.Color()

  /** Returns true while the sky is still changing. */
  step(lap: number, dt: number, instant: boolean) {
    const to = Math.max(0, Math.min(2, lap - 1))
    if (to !== this.lap) {
      this.from = this.lap < 0 || instant ? to : this.lap
      this.lap = to
      this.u = this.from === to ? 1 : 0
    } else if (this.u >= 1) return false
    this.u = Math.min(1, this.u + dt / 5)
    const p = LAP_SKY[this.from]
    const q = LAP_SKY[to]
    const u = this.u * this.u * (3 - 2 * this.u)
    for (const k of [
      'zenith',
      'horizon',
      'fog',
      'sun',
      'hemiSky',
      'hemiGround',
      'cloud',
    ] as const)
      this[k].set(p[k]).lerp(this.a.set(q[k]), u)
    for (const k of [
      'near',
      'far',
      'cover',
      'rain',
      'sunPower',
      'hemiPower',
    ] as const)
      this[k] = p[k] + (q[k] - p[k]) * u
    for (const k of ['night', 'exposure', 'bloom', 'saturation'] as const) {
      const a = p[k] ?? USUAL[k]
      this[k] = a + ((q[k] ?? USUAL[k]) - a) * u
    }
    // Grades are read as they look on the screen.
    for (const k of ['gain', 'lift'] as const)
      this[k]
        .set(p[k] ?? USUAL[k])
        .convertLinearToSRGB()
        .lerp(this.a.set(q[k] ?? USUAL[k]).convertLinearToSRGB(), u)
    const az = ((p.at[0] + (q.at[0] - p.at[0]) * u) * Math.PI) / 180
    const up = ((p.at[1] + (q.at[1] - p.at[1]) * u) * Math.PI) / 180
    this.dir.set(
      Math.sin(az) * Math.cos(up),
      Math.sin(up),
      -Math.cos(az) * Math.cos(up),
    )
    return true
  }
}

const VERTEX = `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(position * 200.0 + cameraPosition, 1.0);
  gl_Position = p.xyww;
}`

const FRAGMENT = `
uniform vec3 uZenith, uHorizon, uFog, uSun, uCloud, uDir;
uniform float uTime, uCover, uNight;
uniform sampler2D uNoise;
varying vec3 vDir;
float peak(float a, float n, float seed) {
  float u = a * n;
  float i = floor(u);
  float f = u - i;
  float h0 = fract(sin(mod(i, n) * 91.7 + seed) * 4375.5);
  float h1 = fract(sin(mod(i + 1.0, n) * 91.7 + seed) * 4375.5);
  return mix(h0, h1, f);
}
void main() {
  vec3 d = normalize(vDir);
  float up = max(0.0, d.y);
  vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.75, up), 0.72));
  float s = max(0.0, dot(d, uDir));
  col += uSun * (pow(s, 7.0) * 0.22 + pow(s, 60.0) * 0.4);
  if (uNight > 0.0 && d.y > 0.0) {
    // Stars that twinkle a little.
    vec3 g = d * 90.0;
    vec3 cell = floor(g);
    float seed = fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5);
    vec3 spot = 0.3 + 0.4 * fract(seed * vec3(17.0, 131.0, 977.0));
    float glint = smoothstep(0.16, 0.0, length(g - cell - spot)) * step(0.93, seed);
    col += vec3(0.85, 0.92, 1.0) * glint * uNight * smoothstep(0.02, 0.25, d.y)
      * (1.2 + 0.6 * sin(uTime * 2.0 + seed * 900.0)) * (0.4 + 40.0 * (seed - 0.93));
  }
  // The sun glares. The moon is a cool, larger disc with grey seas.
  float disc = mix(smoothstep(0.9982, 0.9990, s), smoothstep(0.9968, 0.9974, s), uNight);
  vec3 moon = vec3(1.5, 1.6, 1.8) * (0.72 + 0.5 * texture2D(uNoise, d.xz * 2.3).g);
  col = mix(col, mix(vec3(5.0, 4.6, 3.6), moon, uNight), disc);
  // Puffy, two-tone clouds.
  if (d.y > 0.015) {
    vec2 q = d.xz / (d.y + 0.22) * 0.075 + vec2(uTime * 0.0011, 0.0);
    float a = texture2D(uNoise, q).g * 0.62 + texture2D(uNoise, q * 2.7 + 0.3).g * 0.38;
    float body = smoothstep(1.0 - uCover, 1.06 - uCover, a) * smoothstep(0.015, 0.13, d.y);
    float lit = smoothstep(1.02 - uCover, 1.2 - uCover, a);
    vec3 shadeTone = mix(uCloud * 0.8, uHorizon, 0.35);
    col = mix(col, mix(shadeTone, uCloud, lit), body * 0.9);
  }
  // The Cascades, then Mount Si standing over the valley.
  float az = atan(d.x, -d.z) / 6.2831853 + 0.5;
  float far = 0.035 + 0.075 * peak(az, 34.0, 1.0) + 0.02 * peak(az, 90.0, 5.0);
  float si = az * 6.2831853 - 3.1415927 - 1.02;
  si = atan(sin(si), cos(si));
  float crag = 0.27 - abs(si) * (si < 0.0 ? 0.75 : 0.42) + 0.035 * (peak(az, 60.0, 9.0) - 0.5);
  crag = max(crag, 0.2 - abs(si - 0.34) * 0.8 + 0.03 * (peak(az, 74.0, 3.0) - 0.5));
  float front = max(0.018 + 0.045 * peak(az, 22.0, 8.0), crag);
  if (d.y < far) {
    float snow = smoothstep(far - 0.03, far - 0.022, d.y + 0.012 * peak(az, 120.0, 2.0)) * step(0.075, far);
    vec3 rock = mix(uZenith, uHorizon, 0.55);
    col = mix(rock, vec3(0.96, 0.98, 1.0) * (1.0 - 0.72 * uNight), snow * 0.8);
    col = mix(uFog, col, smoothstep(-0.01, 0.09, d.y));
  }
  if (d.y < front) {
    float facet = peak(az, 150.0, 4.0);
    float snow = step(0.17, front) * smoothstep(0.17, 0.176, d.y + 0.05 * (facet - 0.5));
    vec3 rock = mix(uZenith * 0.55 + vec3(0.03, 0.07, 0.06), uHorizon, 0.22) * (0.86 + 0.28 * facet);
    col = mix(rock, vec3(0.97, 0.99, 1.0) * (1.0 - 0.72 * uNight) * (0.86 + 0.16 * facet), snow);
    col = mix(uFog, col, smoothstep(-0.02, 0.13, d.y));
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`

/** One dome with everything beyond the fog painted by its shader. */
export function buildSky(mix: SkyMix) {
  const mat = new T.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: mix.zenith },
      uHorizon: { value: mix.horizon },
      uFog: { value: mix.fog },
      uSun: { value: mix.sun },
      uCloud: { value: mix.cloud },
      uDir: { value: mix.dir },
      uCover: { value: 0.5 },
      uTime: clock.uTime,
      uNight: clock.uNight,
      uNoise: clock.uNoise,
    },
  })
  const mesh = new T.Mesh(new T.SphereGeometry(1, 14, 8), mat)
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  // After the scenery, so that hidden sky costs nothing.
  mesh.renderOrder = 9
  return {
    mesh,
    refresh() {
      mat.uniforms.uCover.value = mix.cover
    },
  }
}
