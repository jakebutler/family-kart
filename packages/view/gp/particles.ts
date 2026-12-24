import * as T from 'three'
import { leanPlace, leanWay } from './lean'
import { lit, litDefines, LIT_PARS, look } from './light'
import { clock } from './world'

export const MOTE = {
  /** Smoke, dust and steam: soft, and lit by the sun. */
  puff: 0,
  /** A streak along its path that glows. */
  spark: 1,
  bubble: 2,
  /** A scrap of paper that tumbles, glints and comes to rest on the ground. */
  chip: 3,
  star: 4,
  /** Fire: white hot at first, then its own colour, then soot. */
  flame: 5,
  /** A soft ball of light. */
  glow: 6,
  /** Water in the air. */
  drop: 7,
  /** A flake that sails down. */
  flake: 8,
  /** A speck that glows, flickers and wanders. */
  ember: 9,
  /** A heap of cloud to fly through. */
  cloud: 10,
  /** These tumble as paper does: a leaf, a petal and a crumb of earth. */
  leaf: 11,
  petal: 12,
  clod: 13,
} as const

const VERTEX = `
attribute vec4 from;
attribute vec4 way;
attribute vec4 body;
attribute vec4 hue;
attribute vec2 mark;
uniform float uNow, uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec2 vAt;
varying vec4 vTone;
varying vec4 vLook;
varying vec3 vLit;
varying vec3 vDim;
varying vec4 vSun;
varying vec3 vHaze;
varying vec4 vClear;
#include <common>
${LIT_PARS}
const vec4 AWAY = vec4(2.0, 2.0, 2.0, 1.0);
void main() {
  // from: place and birth. way: speed and span. body: size, growth, fall, drag.
  // hue: colour and strength. mark: kind and a die.
  float age = uNow - from.w;
  float u = age / max(way.w, 0.001);
  float kind = mark.x, die = mark.y;
  if (age < 0.0 || u >= 1.0) { gl_Position = AWAY; return; }
  // Where drag and weight have taken it by now, with no need of the past.
  float slow = max(body.w, 0.001);
  float gone = exp(-slow * age);
  float run = (1.0 - gone) / slow;
  vec3 at = from.xyz + way.xyz * run;
  at.y -= body.z / slow * (age - run);
  vec3 v = way.xyz * gone;
  v.y -= body.z / slow * (1.0 - gone);
  float size = max(0.0, body.x + body.y * age);
  bool puff = kind < 0.5 || kind > 9.5 && kind < 10.5;
  bool paper = kind > 2.5 && kind < 3.5;
  bool chip = paper || kind > 10.5;
  if (chip || kind > 7.5 && kind < 9.5) {
    // Air carries light things from side to side.
    float w = age * (chip ? 3.1 : 1.7) + die * 40.0;
    at += vec3(sin(w), 0.3 * sin(w * 1.7), cos(w * 0.83)) * (chip ? 0.16 : 0.22) * min(age, 1.0);
  }
  float rest = 0.0, rise = 9.0;
#ifdef FINE
  if (uOpenOn > 0.5) {
    // The floor, as seen from above. Under a roof nobody knows it.
    float floor_ = texture2D(uOpen, (at.xz - uOpenBox.xy) * uOpenBox.zw).r;
    if (floor_ < from.y + 0.7) {
      rise = at.y - floor_;
      float lie = chip ? 0.03 : size * 0.3;
      if (!puff && kind != 5.0 && kind != 6.0 && rise < lie) {
        float deep = lie - rise;
        // Sparks and drops hop. Paper stays where it falls.
        at.y = floor_ + lie + (chip ? 0.0 : 0.3 * min(deep, 1.0) * max(0.0, 1.0 - deep * 0.6));
        rest = smoothstep(0.0, 0.12, deep);
        v.y = abs(v.y) * 0.3;
      }
    }
  }
#endif
  float alpha = hue.a * min(1.0, min((1.0 - u) * (chip ? 6.0 : 2.2), u * 12.0 + 0.25));
  vec3 eye = (viewMatrix * vec4(at, 1.0)).xyz;
  float d = length(eye);
  vec2 q = position.xy;
  vec3 up = vec3(0.0, 1.0, 0.0);
  float shine = 0.0;
  if (kind > 0.5 && kind < 1.5 || kind > 6.5 && kind < 7.5) {
    // A streak lies along its path on the screen.
    vec3 go = (viewMatrix * vec4(v, 0.0)).xyz;
    vec2 to = go.xy + vec2(0.0001, 0.0);
    float len = length(to);
    to /= len;
    float drop = kind > 2.0 ? 0.3 : 1.0;
    eye.xy += to * q.y * size * (1.0 + min(5.0, len * 0.34) * drop)
      + vec2(-to.y, to.x) * q.x * size * mix(0.5, 0.8, 1.0 - drop);
  } else if (chip) {
    float a = age * (5.0 + die * 7.0) + die * 60.0;
    vec3 axis = normalize(vec3(sin(die * 91.0), 0.4 + die, cos(die * 57.0)));
    vec3 x = vec3(1.0, 0.0, 0.0), z = vec3(0.0, 0.0, 1.0);
    float c = cos(a), s = sin(a);
    x = mix(x * c + cross(axis, x) * s + axis * dot(axis, x) * (1.0 - c), vec3(cos(die * 6.3), 0.0, sin(die * 6.3)), rest);
    z = mix(z * c + cross(axis, z) * s + axis * dot(axis, z) * (1.0 - c), vec3(-sin(die * 6.3), 0.0, cos(die * 6.3)), rest);
    up = normalize(cross(z, x) + vec3(0.0, 0.001, 0.0));
    vec3 to = normalize(cameraPosition - at);
    if (dot(up, to) < 0.0) up = -up;
    shine = pow(max(0.0, dot(up, normalize(to + uSunDir))), 24.0);
    // Slim, and never large before the lens.
    size = min(size, 0.018 * d);
    shine *= paper ? 1.0 : 0.2;
    float slim = paper ? 0.4 + 0.35 * die : kind < 11.5 ? 0.66 : 0.88;
    eye = (viewMatrix * vec4(at + (x * q.x * slim + z * q.y) * size, 1.0)).xyz;
  } else {
    // Clouds turn a little, each its own way.
    float a = die * 6.283 + (die - 0.5) * age * 1.4;
    q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
    eye.xy += q * size;
  }
  // Never let a cloud lie on the lens like a veil: it is gone at three metres,
  // and a wide one sooner. Small bits may come nearer.
  bool big = puff || kind > 4.5 && kind < 6.5;
  alpha *= big ? smoothstep(max(1.8, size * 1.1), max(4.2, size * 2.6), d) : smoothstep(0.6, 1.8, d);
  // The way to the sun on the screen, to shade round things.
  vSun = vec4((viewMatrix * vec4(uSunDir, 0.0)).xyz, rise / max(size, 0.05) + 0.25);
  if (rise > 8.9) vSun.w = 9.0;
  // How high each point is over the floor: a cloud thins out toward it, or the
  // ground would cut it off in a straight line.
  float high = rise > 8.9 ? 9.0 : (rise + dot(viewMatrix[1].xy, q * size)) / max(size, 0.05);
  vAt = position.xy;
  vLook = vec4(kind, die, u, shine);
  vec3 lamp = lampAt(at, up);
#ifdef FINE
  float sun = sunAt(at, up) * cloudAt(at.xz);
  vLit = uSunHue * sun * (chip ? abs(dot(up, uSunDir)) : 1.0);
  vDim = ambientAt(up) + lamp;
#else
  vLit = vec3(0.3) * (1.0 - 0.6 * uNight);
  vDim = vec3(0.68) * (1.0 - 0.6 * uNight) + lamp * 0.5;
#endif
  vHaze = airOver(vec3(0.0), at);
  vClear = vec4(airOver(vec3(1.0), at) - vHaze, big ? high : 9.0);
  vTone = vec4(hue.rgb, alpha);
  gl_Position = alpha < 0.008 ? AWAY : projectionMatrix * vec4(eye, 1.0);
  if (big && alpha > 0.008) {
    // It is round, not a card: what stands within it does not cut it either.
    vec4 fore = projectionMatrix * vec4(eye * (1.0 - min(0.5, size * (rise > 8.9 ? 0.7 : 0.25) / max(d, 0.1))), 1.0);
    gl_Position.z = fore.z / fore.w * gl_Position.w;
  }
}`

const FRAGMENT = `
uniform float uTime, uNight;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec2 vAt;
varying vec4 vTone;
varying vec4 vLook;
varying vec3 vLit;
varying vec3 vDim;
varying vec4 vSun;
varying vec3 vHaze;
varying vec4 vClear;
#include <common>
float heap(vec2 p) {
  vec2 q = p * 0.1 + vLook.y * vec2(7.1, 3.7);
  float big = texture2D(uNoise, q + vLook.z * 0.05).g;
  float small = texture2D(uNoise, p * 0.31 + vLook.y * vec2(1.3, 9.1) - vLook.z * 0.09).g;
  return 0.86 - dot(p, p) + (big - 0.5) * 1.5 + (small - 0.5) * 0.7;
}
void main() {
  float kind = vLook.x, u = vLook.z;
  float d = length(vAt);
  vec3 col = vTone.rgb;
  float a = vTone.a;
  // 1 adds light. 0 covers what is behind it.
  float glow = 0.0;
  if (kind < 0.5 || kind > 9.5 && kind < 10.5) {
    float body = heap(vAt) - u * 0.25;
    float thick = smoothstep(0.0, 0.85, body) * (1.0 - smoothstep(0.8, 1.0, d));
    // Light gets through as much as there is less smoke on the way to the sun.
    float over = max(0.0, heap(vAt + vSun.xy * 0.42));
    float through = exp(-over * 1.7);
    float ahead = pow(max(0.0, -vSun.z), 3.0);
    col *= vDim * (0.8 + 0.3 * vAt.y) + vLit * (0.25 + 0.85 * through) + vLit * ahead * (1.0 - thick) * 1.2;
    a *= kind > 9.5 ? min(1.0, thick * 1.6) : thick * 1.25;
    a = min(a, 1.0) * smoothstep(0.0, 0.7, vSun.w + 0.4 * body);
  } else if (kind < 1.5) {
    float across = 1.0 - abs(vAt.x), along = 1.0 - smoothstep(0.2, 1.0, abs(vAt.y));
    a *= across * across * along;
    col = mix(col, vec3(1.0), smoothstep(0.55, 1.0, across)) * (1.6 + 1.6 * across);
    glow = 0.9;
  } else if (kind < 2.5) {
    float ring = smoothstep(0.55, 0.85, d) * (1.0 - smoothstep(0.9, 1.0, d));
    float glint = 1.0 - smoothstep(0.1, 0.24, length(vAt - vec2(-0.35, 0.4)));
    float low = (1.0 - smoothstep(0.1, 0.4, length((vAt - vec2(0.3, -0.45)) * vec2(1.0, 1.6)))) * 0.5;
    a *= max(max(ring * 0.9, max(glint, low)), (1.0 - step(1.0, d)) * 0.13);
    col *= (vDim * 1.3 + vLit * 0.6) * (1.0 + glint * 2.0);
  } else if (kind < 3.5 || kind > 10.5) {
    if (kind < 3.5) a *= step(max(abs(vAt.x), abs(vAt.y)), 0.95);
    else if (kind < 11.5) {
      // A leaf with a stalk and ribs.
      float h = vAt.y * 0.5 + 0.5;
      float wide = 0.95 * sqrt(max(0.0, sin(3.1416 * min(1.0, h * 1.12 - 0.12)))) * (1.0 - 0.45 * h);
      float side = abs(vAt.x) - wide * (0.92 + 0.08 * sin(vAt.y * 26.0));
      a *= max(1.0 - smoothstep(-0.05, 0.03, side), step(abs(vAt.x), 0.05));
      col *= 1.0 - 0.28 * (1.0 - smoothstep(0.02, 0.09, abs(vAt.x)))
        - 0.16 * smoothstep(0.6, 1.0, abs(sin((vAt.y - abs(vAt.x)) * 13.0)));
    } else if (kind < 12.5) {
      // A petal, deeper in colour where it grew.
      float wide = 0.9 * sqrt(max(0.0, 1.0 - vAt.y * vAt.y)) * (0.72 + 0.28 * vAt.y);
      float notch = 0.16 * (1.0 - smoothstep(0.0, 0.3, abs(vAt.x)));
      a *= (1.0 - smoothstep(-0.05, 0.03, abs(vAt.x) - wide)) * step(vAt.y, 0.98 - notch);
      col *= mix(vec3(1.0), vec3(0.94, 0.7, 0.76), 1.0 - smoothstep(-0.9, 0.2, vAt.y));
    } else {
      float w = atan(vAt.y, vAt.x);
      float edge = d - 0.14 * sin(w * 3.0 + vLook.y * 40.0) - 0.08 * sin(w * 7.0 + vLook.y * 90.0);
      a *= 1.0 - smoothstep(0.62, 0.7, edge);
      col *= 0.8 + 0.3 * vAt.y;
    }
    col = col * (vDim + vLit * 0.9) + (vLit * 2.4 + vDim * 0.3) * vLook.w;
  } else if (kind < 4.5) {
    float s = max(0.0, 1.0 - abs(vAt.x) * 5.0 - abs(vAt.y)) + max(0.0, 1.0 - abs(vAt.y) * 5.0 - abs(vAt.x));
    a *= min(1.0, s * 2.0 + 0.25 * max(0.0, 1.0 - d) * max(0.0, 1.0 - d));
    col = mix(col, vec3(1.0), min(1.0, s)) * (1.3 + s);
    glow = 0.75;
  } else if (kind < 5.5) {
    float body = heap(vAt) - u * 0.7;
    float heat = clamp(body * (1.35 - u), 0.0, 1.2);
    a *= smoothstep(0.02, 0.5, body) * (1.0 - smoothstep(0.8, 1.0, d));
    vec3 fire = mix(col * vec3(0.9, 0.35, 0.2), col * 1.6, smoothstep(0.1, 0.55, heat));
    fire = mix(fire, mix(col, vec3(1.0, 0.82, 0.4), 0.6) * 2.2, smoothstep(0.5, 1.1, heat));
    float soot = smoothstep(0.45, 0.9, u) * (1.0 - smoothstep(0.2, 0.6, heat));
    col = mix(fire * 1.3, vec3(0.09) * (vDim + vLit), soot);
    glow = 0.8 * (1.0 - soot);
    a *= smoothstep(0.0, 0.6, vSun.w);
  } else if (kind < 6.5) {
    float s = max(0.0, 1.0 - d);
    a *= s * s;
    glow = 1.0;
  } else if (kind < 7.5) {
    float e = length(vAt * vec2(1.0, 1.0));
    a *= 1.0 - smoothstep(0.6, 1.0, e);
    // A drop shows the sky upside down, with the sun as a dot.
    float rim = smoothstep(0.35, 0.95, e);
    col *= vDim * mix(0.7, 1.7, rim) + vLit * (0.35 + 0.6 * rim);
    col += vLit * 2.6 * (1.0 - smoothstep(0.1, 0.32, length(vAt - vec2(0.2, 0.35))));
  } else if (kind < 8.5) {
    a *= 1.0 - smoothstep(0.35, 1.0, d);
    col *= vDim + vLit;
  } else {
    float s = max(0.0, 1.0 - d);
    a *= s * (0.55 + 0.45 * sin(uTime * 23.0 + vLook.y * 90.0));
    col = mix(col, vec3(1.0, 0.95, 0.85), s * s) * 2.6;
    glow = 0.95;
  }
  a *= smoothstep(0.0, 0.55, vClear.w);
  if (a < 0.006) discard;
  col = col * vClear.rgb + vHaze * (1.0 - glow);
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - glow));
}`

export type MoteSpec = {
  kind: number
  color: string
  size: number
  life: number
  grow?: number
  /** Downward acceleration. Negative floats up. */
  fall?: number
  drag?: number
  alpha?: number
}

const COLORS = new Map<string, T.Color>()
const colorOf = (name: string) => {
  let c = COLORS.get(name)
  if (!c) COLORS.set(name, (c = new T.Color(name)))
  return c
}

/** Blends so that colours may add light, cover, or do a bit of both. */
export const glowing = (): Partial<T.ShaderMaterial> => ({
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  // The film keeps the share of ambient light in its alpha.
  blendSrcAlpha: look.fine ? T.ZeroFactor : T.OneFactor,
  blendDstAlpha: T.OneMinusSrcAlphaFactor,
})

/** Kinds of which many small ones look better than a few large ones. */
const FINE = new Set<number>([MOTE.spark, MOTE.bubble, MOTE.chip, MOTE.drop])

/**
 * All loose bits in the air or the water, in one draw call. A bit is written
 * once, when it starts, and the graphics chip works out where it is from then
 * on, so ten thousand cost no more than ten.
 */
export class Particles {
  readonly mesh: T.Mesh
  private geo = new T.InstancedBufferGeometry()
  private lists: T.InstancedBufferAttribute[] = []
  private now = { value: 0 }
  /** Next place to write, and the first that the chip does not know yet. */
  private head = 0
  private sent = 0
  /** Highest place in use, and when the last bit will be gone. */
  private top = 0
  private until = 0

  /** `more` is how many small bits to throw where one was asked for. */
  constructor(
    readonly max: number,
    readonly more = 1,
  ) {
    this.geo.setAttribute(
      'position',
      new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
    )
    this.geo.setIndex([0, 1, 2, 0, 2, 3])
    for (const [name, size] of [
      ['from', 4],
      ['way', 4],
      ['body', 4],
      ['hue', 4],
      ['mark', 2],
    ] as const) {
      const a = new T.InstancedBufferAttribute(
        new Float32Array(max * size),
        size,
      )
      a.setUsage(T.DynamicDrawUsage)
      this.lists.push(a)
      this.geo.setAttribute(name, a)
    }
    this.geo.instanceCount = 0
    const mat = new T.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      ...glowing(),
      defines: litDefines(),
      uniforms: {
        ...lit,
        uNow: this.now,
        uTime: clock.uTime,
        uSky: clock.uSky,
        uNoise: clock.uNoise,
      },
    })
    this.mesh = new T.Mesh(this.geo, mat)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.renderOrder = 3
  }

  add(
    q: MoteSpec,
    x: number,
    y: number,
    z: number,
    vx = 0,
    vy = 0,
    vz = 0,
    scale = 1,
  ) {
    if (this.more < 2 || !FINE.has(q.kind))
      return this.put(q, x, y, z, vx, vy, vz, scale)
    this.put(q, x, y, z, vx, vy, vz, scale * 0.85)
    const wild = 0.18 * Math.hypot(vx, vy, vz) + 0.3
    for (let i = 1; i < this.more; i++) {
      const r = () => Math.random() - 0.5
      const away = q.size * scale * 3
      this.put(
        q,
        x + r() * away,
        y + r() * away,
        z + r() * away,
        vx + r() * wild,
        vy + r() * wild,
        vz + r() * wild,
        scale * (0.4 + Math.random() * 0.45),
      )
    }
  }

  private put(
    q: MoteSpec,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale: number,
  ) {
    const i = this.head
    this.head = (i + 1) % this.max
    if (this.top <= i) this.top = i + 1
    const life = q.life * (0.75 + Math.random() * 0.5)
    const now = this.now.value
    this.until = Math.max(this.until, now + life)
    const c = colorOf(q.color)
    const [from, way, body, hue, mark] = this.lists
    const at = leanPlace(x, y, z)
    from.setXYZW(i, at.x, at.y, at.z, now)
    const v = leanWay(vx, vy, vz)
    way.setXYZW(i, v.x, v.y, v.z, life)
    // Drops are small, however much water there is.
    const size = q.kind === MOTE.drop ? Math.min(0.14, q.size) : q.size
    body.setXYZW(i, size * scale, q.grow ?? 0, q.fall ?? 0, q.drag ?? 1.5)
    hue.setXYZW(i, c.r, c.g, c.b, q.alpha ?? 1)
    mark.setXY(i, q.kind, Math.random())
  }

  /** A burst of `n` in every direction. */
  burst(
    q: MoteSpec,
    n: number,
    x: number,
    y: number,
    z: number,
    speed: number,
    up: number,
    vx = 0,
    vz = 0,
  ) {
    // Smoke may overlap a little more. Small bits multiply in `add`.
    if (!FINE.has(q.kind)) n = Math.round(n * (1 + (this.more - 1) * 0.35))
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const r = speed * (0.45 + Math.random() * 0.7)
      this.add(
        q,
        x + Math.cos(a) * 0.3,
        y,
        z + Math.sin(a) * 0.3,
        vx + Math.cos(a) * r,
        up * (0.4 + Math.random() * 0.9),
        vz + Math.sin(a) * r,
      )
    }
  }

  clear() {
    this.head = this.sent = this.top = 0
    this.until = 0
    this.geo.instanceCount = 0
    this.mesh.visible = false
  }

  update(dt: number) {
    const { head, sent, top, max } = this
    if (head !== sent)
      for (const a of this.lists) {
        const k = a.itemSize
        a.clearUpdateRanges()
        if (head > sent) a.addUpdateRange(sent * k, (head - sent) * k)
        else {
          a.addUpdateRange(sent * k, (max - sent) * k)
          a.addUpdateRange(0, head * k)
        }
        a.needsUpdate = true
      }
    this.sent = head
    const alive = this.now.value < this.until
    this.geo.instanceCount = alive ? top : 0
    this.mesh.visible = alive
    this.now.value += dt
    // With nothing in the air, begin again at the front of the list.
    if (!alive && head > max / 2) this.clear()
  }
}

/** Heaps of cloud that hang in the air for good, to fly through. */
export function buildBank(
  heaps: readonly { x: number; y: number; z: number; size: number }[],
  color = '#ffffff',
  alpha = 0.9,
) {
  const bank = new Particles(heaps.length)
  const q = { kind: MOTE.cloud, color, life: 1e7, drag: 0, alpha }
  for (const h of heaps) bank.add({ ...q, size: h.size }, h.x, h.y, h.z)
  // Past the time in which a new one fades in.
  bank.update(1e6)
  bank.update(0)
  return bank.mesh
}
