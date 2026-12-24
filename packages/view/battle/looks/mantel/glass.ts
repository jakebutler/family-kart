import * as T from 'three'
import { DARK_WARN, FLOATS, RATTLE } from '../../../../battle'
import { hash } from '../../../gp/mesh'
import { lit, LIT_PARS, litDefines } from '../../../gp/light'
import { clock } from '../../../gp/world'
import type { ArenaExtras, Site } from '../../site'
import { standOf } from './globe'
import { domeOf, hearthOf, shelfOf } from './shelf'

/** Glass, snow in the air and the light of the fire. */

const PLACE = `
varying vec3 vPlace;
varying vec3 vFrom;
void main() {
  vPlace = (modelMatrix * vec4(position, 1.0)).xyz;
  vFrom = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
}`

const HEAD = `
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
varying vec3 vPlace;
varying vec3 vFrom;
#include <common>
${LIT_PARS}
vec3 shown(vec3 c) {
  c = max(c, 0.0);
  return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThan(c, vec3(0.0031308))));
}`

/**
 * The dome. `uGlobe` is its middle and radius, `uFoot` the height of the
 * collar. Colours are laid over what is behind: c + (1 - a) * behind.
 */
const GLASS = `
${HEAD}
uniform vec4 uGlobe;
uniform float uFoot, uDark, uStir, uSpin;
uniform vec3 uTint;
float die(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
/**
 * Flowers of ice: every one has six feathers, and grows until it meets the
 * next; grain is how much of it one pixel covers.
 */
float bloom(vec2 q, float grain) {
  vec2 cell = floor(q);
  float best = 9.0;
  vec2 to = vec2(0.0);
  float own = 0.0;
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      vec2 c = cell + vec2(i, j);
      float k = die(c);
      vec2 p = q - c - 0.15 - 0.7 * vec2(k, die(c + 7.3));
      float d = dot(p, p);
      if (d < best) { best = d; to = p; own = k; }
    }
  float r = sqrt(best);
  float a = mod(atan(to.y, to.x) + own * 6.28, 1.0472) - 0.5236;
  vec2 f = r * vec2(cos(a), abs(sin(a)));
  float soft = grain * 1.5;
  float spine = smoothstep(0.035 + soft, 0.0, f.y);
  float barb = abs(fract((f.x - f.y * 1.5) * 9.0 + own * 5.0) - 0.5) * 2.0;
  float fine = smoothstep(0.35, 0.08, grain * 9.0);
  float feather = mix(0.3, smoothstep(0.62, 1.0, barb), fine) * smoothstep(0.6, 0.35, f.y / max(f.x, 0.001));
  return max(spine, feather * 0.75) * smoothstep(0.95, 0.2, r) + 0.12;
}
/** Large flowers, and small ones between them. */
float fern(vec2 q, float grain) {
  return min(1.0, bloom(q * 0.27, grain * 0.27) + 0.55 * bloom(q * 0.83 + 3.1, grain * 0.83));
}
void main() {
  vec3 n = normalize(vPlace - uGlobe.xyz);
  vec3 ray = vPlace - cameraPosition;
  float far = length(ray);
  ray /= far;
  bool within = dot(ray, n) > 0.0;
  vec3 up = within ? -n : n;
  float nv = clamp(dot(-ray, up), 0.0, 1.0);
  float f = 0.035 + 0.965 * pow(1.0 - nv, 5.0);
  vec3 to = reflect(ray, up);
  // The mirrored ray runs to the other side of the dome. Seen from outside,
  // the room is so large that its direction will do.
  vec3 hit = to;
  if (within) {
    float b = dot(to, vPlace - uGlobe.xyz);
    hit = vPlace + to * max(0.0, -2.0 * b) - vec3(uGlobe.x, uFoot + 5.0, uGlobe.z);
  }
#ifdef FINE
  vec3 back = envAt(normalize(hit), 0.0);
#else
  vec3 back = skyAt(normalize(hit));
#endif
  back = min(back, vec3(1.5));
  // Two curved panes of window light that lie on every glass ball, and a
  // softer one of the fire, where the eye expects them.
  vec3 eyeward = normalize(cameraPosition - uGlobe.xyz);
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), eyeward));
  float shine = 0.0;
  if (!within) {
    vec2 q = vec2(dot(n, side), n.y);
    vec2 w = (q - vec2(-0.46, 0.5)) * mat2(0.9, -0.42, 0.42, 0.9);
    float edge = 0.02;
    vec2 a = smoothstep(vec2(0.0), vec2(edge), vec2(0.13, 0.17) - abs(w));
    vec2 bar = smoothstep(vec2(0.006), vec2(0.014), abs(w));
    shine = a.x * a.y * bar.x * bar.y * 0.62;
    float arc = length(q);
    shine += smoothstep(0.86, 0.95, arc) * smoothstep(1.0, 0.95, arc) * (0.32 + 0.3 * q.y);
  } else {
    // From inside: tall soft streaks that slide as one drives.
    float round = atan(n.x, n.z);
    float streak = pow(max(0.0, sin(round * 3.0 + dot(eyeward.xz, vec2(1.6, -1.1)))), 26.0);
    shine = streak * smoothstep(0.02, 0.3, n.y) * smoothstep(0.92, 0.5, n.y) * 0.08;
  }
  vec3 c = back * f + vec3(1.0, 0.93, 0.82) * shine;
  float a = f * 0.85 + shine * 0.7;
  // Thick glass at the collar gathers all the light that there is.
  float rise = vPlace.y - uFoot;
  float lens = exp(-max(rise, 0.0) * 1.5);
  c += mix(uTint, vec3(1.0, 0.86, 0.6), 0.4) * lens * 0.3;
  a += lens * 0.35;
  // A breath of colour, more of it where one looks along the glass.
  float veil = 0.02 + 0.1 * pow(1.0 - nv, 2.0);
  c += uTint * veil * 0.35;
  a += veil * 0.4;
  // Frost: ferns that climb from the collar, all over once it is dark.
  float turn = atan(n.x, n.z) * uGlobe.w;
  float patchy = texture2D(uNoise, vec2(turn * 0.021, rise * 0.03)).g;
  float line = mix(0.35 + 1.9 * patchy, uGlobe.w * 2.2, uDark * uDark * (0.4 + 0.6 * patchy));
  float cover = 1.0 - smoothstep(line * 0.35, line, rise);
  if (cover > 0.0) {
    float ice = fern(vec2(turn, rise), length(fwidth(vPlace)));
    float grown = clamp(ice * (0.35 + cover) + cover * 0.6 - 0.34, 0.0, 1.0) * smoothstep(0.0, 0.25, cover);
    float glitter = step(0.985, die(floor(vec2(turn, rise) * 13.0))) * (0.5 + 0.5 * sin(uTime * 3.0 + turn * 9.0));
    vec3 white = mix(vec3(0.62, 0.76, 1.0), vec3(0.9, 0.96, 1.0), ice) * mix(0.75, 0.32, uDark);
    white += glitter * 0.8;
    float thick = grown * mix(0.5, 0.8, uDark);
    c = mix(c, white, thick);
    a = mix(a, 1.0, thick);
  }
  // Shaken: powder flies round inside in long veils.
  if (uStir > 0.01) {
    float round = atan(n.x, n.z) * 0.32 + uSpin * 0.16;
    float powder = texture2D(uNoise, vec2(round, rise * 0.017 - round * 0.6)).g * 0.65
      + texture2D(uNoise, vec2(round * 2.7, rise * 0.05 + uTime * 0.05)).g * 0.35;
    float veils = uStir * smoothstep(0.42, 0.85, powder) * 0.5 * smoothstep(0.0, 2.0, rise);
    c = mix(c, vec3(0.86, 0.91, 1.0), veils);
    a = mix(a, 1.0, veils);
  }
  c *= mix(1.0, 0.75, uDark);
  a = clamp(a, 0.0, 1.0);
  // A lens that has backed out through the glass still follows somebody
  // inside: no reflection may lie over them.
  if (!within) {
    float off = length(cameraPosition - uGlobe.xyz) / uGlobe.w;
    float clear = mix(0.2, 1.0, smoothstep(1.05, 1.5, off));
    c *= clear;
    a *= clear;
  }
  // Over what is behind it, already multiplied.
  gl_FragColor = vec4(shown(c), a);
}`

/** Flakes: `seed` is a place in the ball and a number of its own. */
const FLAKE_VERTEX = `
attribute vec4 seed;
uniform vec4 uGlobe;
uniform float uFoot, uTime, uFall, uSpin, uStir, uHigh, uDark;
varying float vA;
varying float vKind;
varying float vTurn;
void main() {
  float speed = 0.55 + 0.9 * fract(seed.w * 7.31);
  float tall = uGlobe.y + uGlobe.w - uFoot;
  float y = fract(seed.y - uFall * speed / tall) * tall;
  float rise = uFoot + y - uGlobe.y;
  float wide = sqrt(max(0.0, uGlobe.w * uGlobe.w - rise * rise)) * 0.97;
  float d = sqrt(seed.x) * wide;
  float a = seed.z * 6.28318 + uSpin * (0.5 + 1.1 * (1.0 - seed.x)) + 0.3 * sin(uTime * 0.23 + seed.w * 40.0);
  vec3 p = vec3(uGlobe.x + sin(a) * d, uFoot + y, uGlobe.z + cos(a) * d);
  float wave = seed.w * 91.0;
  p += (0.25 + uStir * 0.8) * vec3(sin(uTime * 0.9 + wave), 0.4 * sin(uTime * 1.3 + wave * 2.0), cos(uTime * 0.77 + wave * 1.7));
  vec4 v = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  float gold = step(0.9, fract(seed.w * 13.7));
  vKind = gold;
  vTurn = uTime * (1.0 + 3.0 * fract(seed.w * 3.3)) + wave;
  // In still air only some of them fly.
  float on = smoothstep(0.0, 0.12, 0.15 + uStir * 1.05 - fract(seed.w * 23.0));
  float size = (0.05 + 0.07 * fract(seed.w * 5.1)) * (1.0 + uStir * 0.8);
  float px = uHigh * size / max(0.1, -v.z);
  vA = on * smoothstep(0.35, 1.6, -v.z) * min(1.0, px / 1.4) * (1.0 - smoothstep(0.93, 1.0, y / tall)) * mix(1.0, 0.45, uDark);
  gl_PointSize = clamp(px, 1.4, 46.0);
  if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`
const FLAKE = `
varying float vA;
varying float vKind;
varying float vTurn;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = length(p);
  float a = (1.0 - smoothstep(0.3, 1.0, d)) * vA;
  vec3 c = vec3(0.95, 0.975, 1.0);
  if (vKind > 0.5) {
    // Glitter: flat bits that flash when they turn.
    float flash = pow(0.5 + 0.5 * sin(vTurn * 2.0), 6.0);
    c = mix(vec3(1.0, 0.78, 0.36), vec3(1.0, 0.97, 0.85), flash) * (0.7 + 1.6 * flash);
    a *= 0.35 + 0.65 * flash;
  }
  gl_FragColor = vec4(c * a, a * 0.92);
}`

/** A curtain of warm air over the edge of the shelf, and light overhead. */
const FIRE = `
${HEAD}
uniform float uKind;
uniform vec3 uBox;
void main() {
  vec2 q = vFrom.xy / uBox.xy + 0.5;
  float ends = smoothstep(0.0, 0.16, q.x) * smoothstep(1.0, 0.84, q.x);
  float slow = texture2D(uNoise, vec2(uTime * 0.13, 0.31)).g * 0.6 + texture2D(uNoise, vec2(uTime * 0.47, 0.77)).g * 0.4;
  vec3 c;
  if (uKind < 0.5) {
    float x = vFrom.x * 0.011;
    float warp = texture2D(uNoise, vec2(x * 0.7, q.y * 0.22 - uTime * 0.05)).g - 0.5;
    float lick = texture2D(uNoise, vec2(x + warp * 0.2, q.y * 0.32 - uTime * 0.11)).g;
    float high = pow(1.0 - q.y, 2.4) * smoothstep(0.0, 0.16, q.y);
    c = mix(vec3(1.0, 0.26, 0.04), vec3(1.0, 0.62, 0.2), high * lick * 1.6)
      * high * (0.25 + 1.1 * smoothstep(0.25, 0.8, lick)) * (0.55 + 0.7 * slow) * 0.2;
  } else if (uKind > 1.5) {
    // Flames on the logs: tongues that rise, tear off and go out.
    vec2 p = vec2((q.x - 0.5) * 3.0, q.y);
    float sway = (texture2D(uNoise, vec2(p.x * 0.3, p.y * 0.4 - uTime * 0.23)).g - 0.5) * p.y;
    float tongue = texture2D(uNoise, vec2((p.x + sway) * 0.42, p.y * 0.2 - uTime * 0.31)).g;
    float fine = texture2D(uNoise, vec2((p.x + sway) * 1.1, p.y * 0.5 - uTime * 0.62)).g;
    float body = tongue * 0.75 + fine * 0.35 - p.y * 0.72 - 0.16 * p.x * p.x;
    float fire = smoothstep(0.06, 0.34, body);
    float core = smoothstep(0.28, 0.6, body);
    c = mix(vec3(1.0, 0.2, 0.02), vec3(1.0, 0.66, 0.2), fire) * fire * 1.2 + vec3(1.0, 0.9, 0.6) * core * 0.8;
    c *= smoothstep(1.0, 0.7, q.y) * smoothstep(0.0, 0.04, q.y) * (0.75 + 0.35 * slow);
  } else {
    float d = length((q - vec2(0.5, 0.0)) * vec2(1.0, 0.8));
    float wave = texture2D(uNoise, q * vec2(1.7, 0.8) + vec2(uTime * 0.02, -uTime * 0.05)).g;
    c = vec3(1.0, 0.5, 0.18) * smoothstep(0.9, 0.0, d) * (0.4 + 0.9 * wave) * (0.4 + 0.9 * slow) * 0.3;
  }
  gl_FragColor = vec4(shown(c * ends), 0.0);
}`

/** Sparks that rise from the fire. */
const EMBER_VERTEX = `
attribute vec4 seed;
uniform vec3 uBox;
uniform vec3 uAt;
uniform float uTime, uHigh;
varying float vA;
void main() {
  float u = fract(seed.y + uTime * (0.03 + 0.05 * seed.w));
  float x = (seed.x - 0.5) * uBox.x + sin(uTime * 0.6 + seed.w * 60.0) * 5.0 * u;
  vec3 p = uAt + vec3(x, u * uBox.y, (seed.z - 0.5) * uBox.z + cos(uTime * 0.43 + seed.w * 80.0) * 4.0 * u);
  vec4 v = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * v;
  float blink = 0.6 + 0.4 * sin(uTime * 9.0 * seed.w + seed.x * 90.0);
  vA = (1.0 - u) * smoothstep(0.0, 0.08, u) * blink;
  gl_PointSize = clamp(uHigh * (0.3 + 0.3 * seed.w) / max(0.1, -v.z), 1.5, 24.0);
}`
const EMBER = `
varying float vA;
void main() {
  float d = length(gl_PointCoord * 2.0 - 1.0);
  float a = (1.0 - smoothstep(0.15, 1.0, d)) * vA;
  gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.1), vec3(1.0, 0.85, 0.5), 1.0 - d) * a * 1.5, 0.0);
}`

/** Laid over the picture as light, without touching what alpha says of it. */
const overlay = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendEquation: T.AddEquation,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
  blendSrcAlpha: T.ZeroFactor,
  blendDstAlpha: T.OneFactor,
} as const

function dots(n: number, seed: number) {
  const g = new T.BufferGeometry()
  const s = new Float32Array(n * 4)
  for (let i = 0; i < s.length; i++) s[i] = hash(i * 1.37 + seed * 91.7)
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
  g.setAttribute('seed', new T.BufferAttribute(s, 4))
  return g
}

export function buildGlass(site: Site): ArenaExtras {
  const { def, caps } = site
  const root = new T.Group()
  const phone = !caps.film
  const shelf = shelfOf(def)
  const trash: { dispose(): void }[] = []
  const high = { value: 900 }
  const add = (
    g: T.BufferGeometry,
    vertexShader: string,
    fragmentShader: string,
    uniforms: Record<string, T.IUniform>,
    order: number,
    points = false,
  ) => {
    const m = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...clock, ...lit, ...uniforms },
      defines: litDefines(),
      side: T.DoubleSide,
      ...overlay,
    })
    const o = points ? new T.Points(g, m) : new T.Mesh(g, m)
    o.frustumCulled = false
    o.matrixAutoUpdate = false
    o.renderOrder = order
    root.add(o)
    trash.push(g, m)
    return o
  }
  const globes = def.rooms.map((room, i) => {
    const d = domeOf(room)
    const cos = (room.y - d.y) / d.r
    const bowl = (n: number) =>
      new T.SphereGeometry(
        d.r,
        n * 2,
        n,
        0,
        Math.PI * 2,
        0,
        Math.acos(cos),
      ).translate(d.x, d.y, d.z)
    const geo = bowl(phone ? 20 : 44)
    const plain = bowl(20)
    trash.push(plain)
    const shared = {
      uGlobe: { value: new T.Vector4(d.x, d.y, d.z, d.r) },
      uFoot: { value: room.y },
      uDark: { value: 0 },
      uFall: { value: hash(i) * 40 },
      uSpin: { value: 0 },
      uStir: { value: 0 },
      uHigh: high,
      uTint: { value: new T.Color(standOf(room, i).glass) },
    }
    const dome = add(geo, PLACE, GLASS, shared, 4)
    const flakes = add(
      dots(phone ? 800 : 3600, i + 1),
      FLAKE_VERTEX,
      FLAKE,
      shared,
      5,
      true,
    )
    return {
      room,
      shared,
      dome,
      bowls: [geo, plain],
      flakes,
      dark: 0,
      fall: 0.55,
      spin: 0.02,
    }
  })

  // The fire below: its light in the air, on the ceiling, and its sparks.
  const wide = shelf.x1 - shelf.x0
  const middle = (shelf.x0 + shelf.x1) / 2
  const curtain = new T.PlaneGeometry(wide, 40)
  const air = add(
    curtain,
    PLACE,
    FIRE,
    { uKind: { value: 0 }, uBox: { value: new T.Vector3(wide, 40, 0) } },
    2,
  )
  air.position.set(middle, shelf.top + 6, shelf.front - 5)
  air.updateMatrix()
  const hearth = hearthOf(shelf)
  for (const [k, back] of [12, 22].entries()) {
    const size = new T.Vector3(hearth.wide * 0.62, hearth.high * 0.95, 0)
    const flames = add(
      new T.PlaneGeometry(size.x, size.y),
      PLACE,
      FIRE,
      { uKind: { value: 2 }, uBox: { value: size } },
      2,
    )
    flames.position.set(
      hearth.mid + k * 6,
      shelf.floor + 4 + size.y / 2,
      hearth.z + back,
    )
    flames.updateMatrix()
  }
  const over = new T.PlaneGeometry(wide * 1.3, shelf.back - shelf.far)
  const ceiling = add(
    over,
    PLACE,
    FIRE,
    {
      uKind: { value: 1 },
      uBox: {
        value: new T.Vector3(wide * 1.3, shelf.back - shelf.far, 0),
      },
    },
    1,
  )
  ceiling.rotation.x = Math.PI / 2
  ceiling.position.set(middle, shelf.ceil - 11, (shelf.back + shelf.far) / 2)
  ceiling.updateMatrix()
  add(
    dots(phone ? 60 : 220, 9),
    EMBER_VERTEX,
    EMBER,
    {
      uBox: { value: new T.Vector3(wide * 0.9, 74, 16) },
      uAt: { value: new T.Vector3(middle, shelf.top - 6, shelf.front - 12) },
      uHigh: high,
    },
    3,
    true,
  )

  const size = new T.Vector2()
  for (const o of root.children)
    o.onBeforeRender = (gl, _s, cam) => {
      const to = gl.getRenderTarget()
      const h = to ? to.viewport.w : gl.getDrawingBufferSize(size).y
      high.value = (h || 900) * 0.5 * cam.projectionMatrix.elements[5] * 2
    }

  return {
    root,
    update({ battle, dt }) {
      const { shake } = battle
      globes.forEach((g, i) => {
        const u = g.shared
        const since = battle.dark[i]
        const s = since / DARK_WARN
        // Lamps flicker and fade while the globe gives its warning.
        const waver =
          since && s < 1
            ? 0.22 *
              Math.max(0, Math.sin(since * 0.31) * Math.sin(since * 0.083))
            : 0
        const goal = since ? Math.min(1, 0.12 + 0.88 * s * s + waver) : 0
        g.dark += (goal - g.dark) * Math.min(1, dt * 9)
        u.uDark.value = g.dark
        lit.uGloom.value[i]?.set(g.room.x, g.room.z, domeOf(g.room).r, g.dark)
        // Shaken: everything flies up and round, then it settles for long.
        const on = shake.room === i
        const t = on ? shake.t : 0
        const rattle = on && t < RATTLE ? t / RATTLE : 0
        const floats = on && t >= RATTLE && t < RATTLE + FLOATS ? 1 : 0
        const stir = Math.max(rattle * 0.8, floats)
        u.uStir.value +=
          (stir - u.uStir.value) * Math.min(1, dt * (stir ? 2.6 : 0.28))
        const wish = rattle ? -5 : floats ? -1.4 : 0.55 + 1.7 * u.uStir.value
        g.fall += (wish - g.fall) * Math.min(1, dt * 2.2)
        u.uFall.value = (u.uFall.value + g.fall * dt) % 4000
        const whirl = rattle ? Math.sin(t * 0.32) * 3 : floats ? 1.1 : 0.03
        g.spin += (whirl - g.spin) * Math.min(1, dt * (rattle ? 6 : 0.6))
        u.uSpin.value += g.spin * dt
      })
    },
    view(_cam, room) {
      // From inside one globe the flakes of the others are too small to see.
      globes.forEach((g, i) => {
        g.flakes.visible = room < 0 || room === i || g.shared.uStir.value > 0.2
        g.dome.geometry = g.bowls[+(room >= 0 && room !== i)]
      })
    },
    dispose() {
      for (const t of trash) t.dispose()
    },
  }
}
