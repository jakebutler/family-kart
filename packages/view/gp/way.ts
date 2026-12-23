import * as T from 'three'
import type { GpSample, GpTrack } from '../../gp/types'
import { clamp, ink, KIND } from './mesh'
import type { Look } from './theme'

/**
 * What the surface of the road needs to know about the road: where its edges
 * are, where karts drive and brake, and what lies beside it. The shader reads
 * it by station from one small texture.
 */

/** Added to the station of a vertex. Zero means that it is no road at all. */
const PAVED = 8
/** Added on top for what lies on the road: decks, stripes and arrows. */
const LAID = 1600

export const laneCode = (s: number, laid: boolean) =>
  s + PAVED + (laid ? LAID : 0)

const ROWS = 5

/** How far karts keep from the edge. */
const KEEP = 1.7

/** Metres to the right of the middle where a good driver goes, by sample. */
export function racingLine({ samples, blocks }: GpTrack) {
  const n = samples.length
  const lat = new Float32Array(n)
  const low = new Float32Array(n)
  const high = new Float32Array(n)
  samples.forEach((p, i) => {
    low[i] = -Math.max(0, p.leftW - KEEP)
    high[i] = Math.max(0, p.rightW - KEEP)
  })
  for (const b of blocks) {
    const right = Math.max(...samples.map((p) => (near(p, b) ? p.rightW : 0)))
    const left = Math.max(...samples.map((p) => (near(p, b) ? p.leftW : 0)))
    // Past the wider side of anything solid.
    const over = right - b.lat1 > left + b.lat0
    samples.forEach((p, i) => {
      if (!near(p, b)) return
      if (over) low[i] = Math.min(high[i], Math.max(low[i], b.lat1 + KEEP))
      else high[i] = Math.max(low[i], Math.min(high[i], b.lat0 - KEEP))
    })
  }
  const rx = new Float64Array(n)
  const rz = new Float64Array(n)
  const x = new Float64Array(n)
  const z = new Float64Array(n)
  const move = (i: number, to: number) => {
    lat[i] = clamp(to, low[i], high[i])
    x[i] = samples[i].x + rx[i] * lat[i]
    z[i] = samples[i].z + rz[i] * lat[i]
  }
  samples.forEach((p, i) => {
    const flat = Math.hypot(p.tx, p.tz) || 1
    rx[i] = -p.tz / flat
    rz[i] = p.tx / flat
    move(i, 0)
  })
  // Long bends first, then the small ones, each as gently as it can be.
  for (const h of [16, 8, 4, 2, 1]) {
    for (let turn = 0; turn < 40; turn++)
      for (let i = 0; i < n; i += h) {
        const a = (i - 2 * h + n) % n
        const b = (i - h + n) % n
        const c = (i + h) % n
        const d = (i + 2 * h) % n
        const gx = (4 * (x[b] + x[c]) - x[a] - x[d]) / 6 - x[i]
        const gz = (4 * (z[b] + z[c]) - z[a] - z[d]) / 6 - z[i]
        move(i, lat[i] + gx * rx[i] + gz * rz[i])
      }
    if (h > 1)
      for (let i = 0; i < n; i++) {
        const u = (i % h) / h
        if (u)
          move(i, lat[i - (i % h)] * (1 - u) + lat[(i - (i % h) + h) % n] * u)
      }
  }
  return lat
}

const near = (p: GpSample, b: { s0: number; s1: number }) =>
  p.s > b.s0 - 14 && p.s < b.s1 + 14

/** 0..1: how hard karts brake or slide at each sample. */
export function braking({ samples }: GpTrack, line: Float32Array) {
  const n = samples.length
  const at = (i: number) => {
    const p = samples[((i % n) + n) % n]
    const flat = Math.hypot(p.tx, p.tz) || 1
    const lat = line[p.i]
    return [p.x - (p.tz / flat) * lat, p.z + (p.tx / flat) * lat]
  }
  const speed = new Float32Array(n)
  const bend = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const [ax, az] = at(i - 4)
    const [bx, bz] = at(i)
    const [cx, cz] = at(i + 4)
    const cross = (bx - ax) * (cz - bz) - (bz - az) * (cx - bx)
    const size =
      Math.hypot(bx - ax, bz - az) *
      Math.hypot(cx - bx, cz - bz) *
      Math.hypot(cx - ax, cz - az)
    bend[i] = Math.abs((2 * cross) / (size || 1))
    speed[i] = Math.min(27, Math.sqrt(10 / Math.max(bend[i], 1e-4)))
  }
  const slow = Float32Array.from(speed)
  for (let k = 2 * n; k >= 0; k--) {
    const i = k % n
    slow[i] = Math.min(slow[i], Math.sqrt(slow[(i + 1) % n] ** 2 + 2 * 8 * 2))
  }
  const raw = slow.map((v, i) => {
    const drop = v - slow[(i + 3) % n]
    return clamp(drop * 0.6 + bend[i] * 9, 0, 1)
  })
  return raw.map((_, i) => {
    let sum = 0
    for (let k = -4; k <= 4; k++) sum += raw[(i + k + n) % n]
    return sum / 9
  })
}

const LOOSE: readonly number[] = [KIND.rock, KIND.sand]

/** One column for each sample, and five rows. See `WAY_PARS`. */
export function wayMap(track: GpTrack, looks: readonly Look[]) {
  const { samples } = track
  const n = samples.length
  const line = racingLine(track)
  const skid = braking(track, line)
  const wet = samples.map((p) =>
    track.water.some((w) => p.s >= w.s0 - 2 && p.s < w.s1),
  )
  const px = new Uint16Array(n * ROWS * 4)
  const put = (i: number, row: number, v: readonly number[]) => {
    for (let c = 0; c < 4; c++)
      px[(row * n + i) * 4 + c] = T.DataUtils.toHalfFloat(v[c])
  }
  // Wheels carry dirt on to the clean road after it, and a little before it.
  const dust = samples.map((p, i) => {
    const kind = looks[i].kind
    if (LOOSE.includes(kind)) return null
    for (let k = 1; k <= 14; k++)
      for (const j of k < 4 ? [i - k, i + k] : [i - k]) {
        const at = (j + n) % n
        if (!LOOSE.includes(looks[at].kind) || wet[at]) continue
        return { c: ink(looks[at].paint(samples[at], 0.1, 2)), k: 1 - k / 15 }
      }
    return null
  })
  samples.forEach((p, i) => {
    const flat = Math.hypot(p.tx, p.tz) || 1
    const l = looks[i]
    put(i, 0, [p.leftW, p.rightW, line[i], skid[i]])
    put(i, 1, [p.tx / flat, p.tz / flat, l.worn ?? 1, 0])
    for (const [row, side] of [
      [2, -1],
      [3, 1],
    ] as const) {
      const c = ink(l.shoulder(p, side))
      const green = (l.shoulderKind ?? KIND.leaf) === KIND.leaf
      const grows = green && l.kind !== KIND.wood && !wet[i]
      put(i, row, [c.r, c.g, c.b, grows ? (l.kerb(p, side) ? 0.2 : 1) : 0])
    }
    const d = dust[i]
    put(i, 4, d ? [d.c.r, d.c.g, d.c.b, d.k] : [0, 0, 0, 0])
  })
  const tex = new T.DataTexture(px, n, ROWS, T.RGBAFormat, T.HalfFloatType)
  tex.wrapS = T.RepeatWrapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

/** Needs `uNoise`. `vLane` is metres right of the middle, then the station. */
export const WAY_PARS = `
varying vec2 vLane;
uniform sampler2D uWay;
vec4 wayAt(float s, float row) {
  return texture2D(uWay, vec2((s * 0.5 + 0.5) / float(textureSize(uWay, 0).x), (row + 0.5) / ${ROWS}.0));
}
float square(float v) { return v * v; }
float hash11(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
/** A line of this half width at every so many metres, at rest from afar. */
float seam(float v, float every, float thin, float wide) {
  float d = abs(fract(v / every + 0.5) - 0.5) * every;
  return clamp((thin - d) / wide + 0.5, 0.0, 1.0) * min(1.0, 2.0 * thin / wide);
}
/**
 * Cracks in asphalt that somebody filled with tar: some run across, and one
 * follows the seam between two lanes. x is tar, y an open crack.
 */
vec2 tarOn(float s, float lat, vec4 way, vec2 wide, float old) {
  float row = s / 12.0;
  float id = floor(row);
  float a = hash11(id * 3.1 + 5.0);
  float b = hash11(id * 7.7 + 2.0);
  float bend = (texture2D(uNoise, vec2(lat * 0.02 + a, b)).g - 0.5) * 2.4
    + (texture2D(uNoise, vec2(lat * 0.11 + b, a)).g - 0.5) * 0.24;
  float d = abs((row - id - 0.5) * 12.0 - (a - 0.5) * 5.0 - bend);
  // It starts at one edge and stops somewhere.
  float from = (way.x + way.y) * (0.25 + 0.7 * b);
  float reach = a > 0.5 ? lat + way.x : way.y - lat;
  float on = step(a * 0.7 + b * 0.3, 0.62) * (1.0 - smoothstep(from - 1.5, from, reach));
  float thick = 0.03 + 0.03 * texture2D(uNoise, vec2(lat * 0.4, b)).g;
  float across = on * clamp((thick - d) / (wide.y + 0.015) + 0.5, 0.0, 1.0) * min(1.0, 2.0 * thick / wide.y);
  float lane = (way.y - way.x) * 0.5 + (way.x + way.y) * 0.26;
  float e = abs(lat - lane - (texture2D(uNoise, vec2(s * 0.013, 0.7)).g - 0.5) * 0.5
    - (texture2D(uNoise, vec2(s * 0.11, 0.2)).g - 0.5) * 0.12);
  float along = smoothstep(0.42, 0.5, texture2D(uNoise, vec2(s * 0.0031, 0.9)).g)
    * clamp((0.045 - e) / (wide.x + 0.015) + 0.5, 0.0, 1.0) * min(1.0, 0.09 / wide.x);
  bool filled = b > 0.4;
  return vec2(max(filled ? across : 0.0, along), filled ? 0.0 : across * 0.7);
}
/** One pair of tyre marks in every len metres, more of them where karts brake. */
float skidOn(float s, float x, vec4 way, vec2 wide, float len, float seed) {
  float row = s / len + seed;
  float id = floor(row);
  float t = row - id;
  float a = hash11(id + seed * 57.0);
  float b = hash11(id * 1.7 + seed * 91.0);
  float some = smoothstep(0.0, 0.1, 0.06 + 0.9 * way.w - a);
  if (some <= 0.0) return 0.0;
  float d = abs(abs(x - (b - 0.5) * 3.4 - (t - 0.5) * (a * 5.0 - 1.4)) - 0.52);
  float ends = smoothstep(0.02, 0.3, t) * (1.0 - smoothstep(0.5 + 0.3 * b, 0.96, t));
  return some * ends * clamp((0.085 - d) / (wide.x + 0.05) + 0.5, 0.0, 1.0) * min(1.0, 0.17 / wide.x) * (0.55 + 0.45 * b);
}
/** Rubber on a hard road, 0 to 1: the line that all karts take, then marks. */
float rubberOn(float s, float lat, vec4 way, vec2 wide) {
  float x = lat - way.z;
  float streak = texture2D(uNoise, vec2(s * 0.0043, lat * 0.19)).g;
  float line = exp(-x * x * 0.13) * (0.2 + 0.55 * streak);
  line += exp(-square((abs(x) - 0.62) * 2.4)) * 0.16;
  line *= 0.75 + 0.45 * way.w;
  float marks = max(skidOn(s, x, way, wide, 13.0, 0.0), skidOn(s, x, way, wide, 21.0, 0.37));
  return clamp(line + marks * 0.55, 0.0, 1.0);
}
`
