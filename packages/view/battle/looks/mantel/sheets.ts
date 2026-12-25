import * as T from 'three'
import { groundAt } from '../../../../battle/space'
import { lit, LIT_PARS, litDefines } from '../../../gp/light'
import { clock } from '../../../gp/world'
import type { ArenaExtras, Site } from '../../site'
import { homeOf } from './globe'
import { mix, smooth, type V3 } from './kit'
import { bender, spotFor } from './rim'
import { islandLamp } from './sanfrancisco'
import { fallsAt, fallsSheet } from './snoqualmie'

/**
 * Everything that flows: the falls and the curtain of water below the ledge,
 * pools, the bay, belts, arrows, fog under the bridge and the beam of the
 * lighthouse. All of it is one mesh.
 */
const FLOW = {
  falls: 0,
  veil: 1,
  water: 2,
  belt: 3,
  fog: 4,
  beam: 5,
  pad: 6,
} as const

const VERTEX = `
attribute vec4 what;
attribute vec4 turn;
uniform float uTime;
varying vec3 vPlace;
varying vec2 vAt;
varying vec4 vWhat;
void main() {
  vec3 p = position;
  // The beam of a lighthouse goes round.
  if (what.x > 4.5 && what.x < 5.5) {
    float a = uTime * turn.w;
    p = vec3(p.x * cos(a) - p.z * sin(a), p.y, p.x * sin(a) + p.z * cos(a));
  }
  vPlace = (modelMatrix * vec4(p + turn.xyz, 1.0)).xyz;
  vAt = uv;
  vWhat = what;
  gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
}`

const FRAGMENT = `
uniform float uTime;
uniform vec3 uSky;
uniform sampler2D uNoise;
uniform vec4 uHole[4];
varying vec3 vPlace;
varying vec2 vAt;
varying vec4 vWhat;
#include <common>
${LIT_PARS}
vec3 shown(vec3 c) {
  c = max(c, 0.0);
  return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThan(c, vec3(0.0031308))));
}
float cloud(vec2 q) { return texture2D(uNoise, q).g; }
/** Strands that fall: x across in metres, y down in metres. */
float strands(vec2 q, float pace) {
  float sway = (cloud(vec2(q.x * 0.05, q.y * 0.035 - uTime * 0.09)) - 0.5) * 0.7;
  float a = cloud(vec2((q.x + sway) * 0.21, q.y * 0.034 - uTime * 0.17 * pace));
  float b = cloud(vec2((q.x - sway) * 0.55 + 0.4, q.y * 0.06 - uTime * 0.26 * pace));
  float c = cloud(vec2(q.x * 1.3 + 0.7, q.y * 0.11 - uTime * 0.37 * pace));
  return a * 0.5 + b * 0.35 + c * 0.25;
}
void main() {
  float kind = floor(vWhat.x + 0.5);
  vec3 c = vec3(0.0);
  float a = 0.0;
  vec3 ray = normalize(vPlace - cameraPosition);
  if (kind < 1.5) {
    // y runs down, z of what is how far it falls.
    float down = vAt.y * vWhat.z;
    float s = strands(vec2(vAt.x * vWhat.y, down), kind < 0.5 ? 1.0 : 0.75);
    float edge = smoothstep(0.0, 0.1, vAt.x) * smoothstep(1.0, 0.9, vAt.x);
    float white = smoothstep(0.42, 0.72, s);
    vec3 deep = mix(vec3(0.05, 0.26, 0.42), vec3(0.16, 0.5, 0.68), s);
    c = mix(deep, vec3(0.92, 0.98, 1.0), white);
    // Foam where it breaks and where it lands.
    float foam = smoothstep(1.4, 0.0, vWhat.z - down) + 0.6 * smoothstep(0.5, 0.0, down);
    c = mix(c, vec3(1.0), clamp(foam * (0.35 + s), 0.0, 1.0));
    c *= 0.5 + 0.35 * lampAt(vPlace, vec3(0.0, 0.3, 1.0));
    float glint = pow(cloud(vec2(vAt.x * vWhat.y * 1.7, down * 0.3 - uTime * 0.5)), 9.0) * 9.0;
    c += glint * vec3(0.8, 0.9, 1.0) * 0.5;
    a = clamp(0.5 + white * 0.45 + foam * 0.4, 0.0, 0.97) * mix(edge, 1.0, kind);
    if (kind > 0.5) {
      a = clamp(0.8 + white * 0.17 + foam * 0.2, 0.0, 0.97) * smoothstep(0.0, 0.012, vAt.x) * smoothstep(1.0, 0.988, vAt.x);
      // It parts round whoever drives through.
      for (int i = 0; i < 4; i++) {
        vec3 to = vPlace - uHole[i].xyz;
        float gap = length(to.xz) - 1.15 - 0.16 * s;
        float over = smoothstep(1.5, 2.3, to.y);
        a *= mix(1.0, max(over, smoothstep(0.0, 0.35, gap)), uHole[i].w);
        c += vec3(0.7) * uHole[i].w * (1.0 - over) * smoothstep(0.5, 0.0, abs(gap - 0.25));
      }
    }
  } else if (kind < 2.5) {
    // Water at rest. y of what: 1 at the shore and 0 out in the deep.
    float shore = vWhat.y;
    vec2 q = vPlace.xz;
    vec2 w = vec2(cloud(q * 0.05 + uTime * vec2(0.011, 0.007)), cloud(q * 0.05 + 0.37 - uTime * vec2(0.008, 0.012))) - 0.5;
    w += 0.5 * (vec2(cloud(q * 0.17 - uTime * vec2(0.03, 0.01)), cloud(q * 0.17 + 0.7 + uTime * vec2(0.01, 0.03))) - 0.5);
    float rings = 0.0;
    for (int i = 0; i < 4; i++) {
      // Rings run out from every kart that wades in it.
      float d = length(q - uHole[i].xz);
      rings += uHole[i].w * sin(d * 5.0 - uTime * 9.0) * exp(-d * 0.8);
    }
    vec3 n = normalize(vec3(w.x * 0.5 + rings * 0.12, 1.0, w.y * 0.5 + rings * 0.12));
    vec3 to = reflect(ray, n);
    to.y = abs(to.y);
#ifdef FINE
    vec3 back = min(envAt(to, 0.05), vec3(2.5));
#else
    vec3 back = skyAt(to);
#endif
    float f = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(-ray, n)), 5.0);
    vec3 deep = mix(vec3(0.07, 0.38, 0.5), vec3(0.02, 0.16, 0.34), smoothstep(0.9, 0.2, shore));
    deep = mix(deep, vec3(0.3, 0.62, 0.72), smoothstep(0.6, 1.0, shore) * 0.6);
    // Light that dances on the ground.
    float net = abs(cloud(q * 0.11 + uTime * 0.013) - cloud(q * 0.11 + 0.43 - uTime * 0.015));
    float dance = smoothstep(0.09, 0.0, net);
    c = deep * (0.55 + 0.5 * lampAt(vPlace, n)) + dance * vec3(0.16, 0.26, 0.28) * 0.8 + back * f;
    float gleam = pow(max(0.0, dot(to, uSunDir)), 260.0);
    c += uSunHue * gleam * 1.6;
    float foam = smoothstep(0.84 + 0.12 * cloud(q * 0.4 + uTime * 0.02), 1.0, shore + 0.06 * sin(uTime * 0.8 + q.x));
    foam = max(foam, clamp(rings * 0.6 - 0.12, 0.0, 0.5));
    c = mix(c, vec3(0.86, 0.94, 1.0) * 0.8, foam);
    a = mix(0.84, 0.95, f);
    a = max(a, foam) * smoothstep(1.0, 0.95, shore);
  } else if (kind < 3.5) {
    // Chevrons on a belt: x across from -1 to 1, y along in metres.
    float v = fract((vAt.y + abs(vAt.x) * 0.7 - uTime * vWhat.y) / 1.7);
    float on = smoothstep(0.0, 0.05, v) * smoothstep(0.42, 0.37, v) * smoothstep(0.74, 0.68, abs(vAt.x));
    float run = (vAt.y - uTime * vWhat.y) * 5.0;
    float rib = smoothstep(0.0, 0.14, abs(fract(run) - 0.5));
    vec3 light = 0.55 + 0.6 * lampAt(vPlace, vec3(0.0, 1.0, 0.0));
    c = mix(vec3(0.05, 0.045, 0.06), vec3(1.0, 0.42, 0.06), on) * mix(0.55, 1.0, rib) * light;
    // Steel on both sides, with a row of bolts.
    float rail = smoothstep(0.86, 0.87, abs(vAt.x));
    float bolt = smoothstep(0.05, 0.03, length(vec2((abs(vAt.x) - 0.935) * 1.6, (fract(vAt.y * 1.5) - 0.5) / 1.5)));
    c = mix(c, vec3(0.42, 0.45, 0.5) * light * (0.8 + 0.4 * bolt), rail);
    a = 1.0;
  } else if (kind < 4.5) {
    // Fog rolls in below the bridge.
    float roll = cloud(vec2(vAt.x * 0.018 - uTime * 0.006, vAt.y * 0.1 + uTime * 0.002));
    float curl = cloud(vec2(vAt.x * 0.05 - uTime * 0.013, vAt.y * 0.2 - uTime * 0.005));
    float top = vWhat.y * (0.45 + 0.9 * roll);
    float thick = smoothstep(top, top * 0.35, vAt.y) * smoothstep(0.3, 0.62, roll * 0.65 + curl * 0.5);
    float ends = smoothstep(0.0, 4.0, vAt.x) * smoothstep(0.0, 4.0, vWhat.z - vAt.x);
    a = thick * ends * 0.72;
    c = mix(vec3(0.55, 0.6, 0.78), vec3(0.95, 0.88, 0.86), curl) * 0.62;
  } else if (kind < 5.5) {
    // A beam of light: x across, y how far out.
    float soft = pow(max(0.0, 1.0 - abs(vAt.x)), 1.6) * pow(1.0 - vAt.y, 1.5);
    c = vec3(1.0, 0.9, 0.62) * soft * 0.42;
    gl_FragColor = vec4(shown(gloomy(c, vPlace)), 0.0);
    return;
  } else {
    // Arrows of a boost pad, red and gold like a ribbon.
    float v = fract((vAt.y + abs(vAt.x) * 0.55) * 1.35 - uTime * 1.9);
    float arrow = step(0.42, v) * step(abs(vAt.x), 0.8);
    float rim = max(step(0.86, abs(vAt.x)), step(0.92, abs(vAt.y)));
    c = mix(vec3(0.72, 0.03, 0.03), vec3(1.0, 0.7, 0.1), arrow);
    c = mix(c, vec3(1.0, 0.95, 0.75), rim);
    a = 1.0;
  }
  gl_FragColor = vec4(shown(gloomy(c, vPlace)) * a, a);
}`

/** Collects sheets of points into one mesh. */
class Sheets {
  private pos: number[] = []
  private uv: number[] = []
  private what: number[] = []
  private turn: number[] = []
  private idx: number[] = []

  /** `at` gives a place, across and along, and what its kind needs to know. */
  add(
    kind: number,
    nu: number,
    nv: number,
    at: (
      u: number,
      v: number,
    ) => [at: V3, uv: [number, number], y: number, z: number],
    turn: [number, number, number, number] = [0, 0, 0, 0],
  ) {
    const from = this.pos.length / 3
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const [p, uv, y, z] = at(i / nu, j / nv)
        this.pos.push(...p)
        this.uv.push(...uv)
        this.what.push(kind, y, z, 0)
        this.turn.push(...turn)
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = from + j * (nu + 1) + i
        this.idx.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1)
      }
  }

  geometry() {
    const g = new T.BufferGeometry()
    const set = (name: string, list: number[], n: number) =>
      g.setAttribute(name, new T.Float32BufferAttribute(list, n))
    set('position', this.pos, 3)
    set('uv', this.uv, 2)
    set('what', this.what, 4)
    set('turn', this.turn, 4)
    g.setIndex(this.idx)
    return g
  }
}

/** The level of water that stands in a dip, or just over flat ground. */
const levelAt = (ground: number) =>
  ground < -0.4 ? ground * 0.34 : ground + 0.07

export function buildSheets(site: Site): ArenaExtras {
  const { def } = site
  const s = new Sheets()
  for (const [i, room] of def.rooms.entries()) {
    const mine = (o: { x: number; z: number }) =>
      Math.hypot(o.x - room.x, o.z - room.z) < room.r + 1
    if (i === homeOf(site, 'snoqualmie')) {
      const at = fallsSheet(site, i, fallsAt(site, i))
      s.add(FLOW.falls, 12, 16, (u, v) => [at(u, v), [u, v], 6.4, 9.6])
      // Over the terrace it runs, thin enough to drive through, and down again.
      for (const q of def.blocks.filter(mine)) {
        if (q.look !== 'ledge') continue
        const [x0, x1] = [room.x - room.r - 0.4, q.x + q.hx + 0.16]
        s.add(FLOW.water, 30, 9, (u, v) => {
          const x = mix(x0, x1, u)
          // Its banks wind a little, but meet the edge that it falls over.
          const bank = 0.9 * Math.sin(u * 7 + (v > 0.5 ? 2 : 0)) * (1 - u ** 4)
          const z = (v - 0.5) * 2 * (4 + bank)
          const side = 1 - Math.abs(v - 0.5) * 2
          return [[x, q.y1 + 0.05, q.z + z], [x, z], 1 - side * 0.9, 0]
        })
        s.add(FLOW.falls, 14, 8, (u, v) => [
          [
            x1 + 0.34 * smooth(0, 0.12, v) + 0.4 * v * v,
            q.y1 * (1 - v) + 0.06,
            q.z - (u - 0.5) * 8,
          ],
          [u, v],
          8,
          q.y1,
        ])
      }
    }
    for (const f of def.flaps.filter(mine)) {
      if (f.look !== 'veil') continue
      const [c, n] = [Math.cos(f.yaw), Math.sin(f.yaw)]
      s.add(FLOW.veil, 24, 6, (u, v) => {
        const x = (u - 0.5) * f.w
        // It bows a little, as a curtain does.
        const out = 0.12 * Math.sin(u * 9) + 0.2 * Math.sqrt(v)
        return [
          [
            f.x + x * c - out * n,
            f.y + f.h * (1 - v) + 0.02,
            f.z + x * n + out * c,
          ],
          [u, v],
          f.w,
          f.h,
        ]
      })
    }
    for (const p of def.patches.filter(mine)) {
      if (p.flow) {
        const speed = Math.hypot(...p.flow)
        const [dx, dz] = [p.flow[0] / speed, p.flow[1] / speed]
        const [c, n] = [Math.cos(p.yaw), Math.sin(p.yaw)]
        // How far it reaches along the flow, and across.
        const reach = (x: number, z: number) =>
          Math.abs(x * c + z * n) * p.hx + Math.abs(-x * n + z * c) * p.hz
        const [long, wide] = [reach(dx, dz), reach(-dz, dx)]
        s.add(FLOW.belt, 2, 24, (u, v) => {
          const [x, y] = [u * 2 - 1, (v - 0.5) * 2 * long]
          return [
            [
              p.x + dx * y - dz * x * wide,
              p.y + 0.06,
              p.z + dz * y + dx * x * wide,
            ],
            [x, v * 2 * long],
            speed,
            2 * long,
          ]
        })
        continue
      }
      // Water: as wide as the dip that it stands in, or as its patch.
      const dip = room.mounds.find(
        (m) => m.h < 0 && Math.hypot(m.x - p.x, m.z - p.z) < 3,
      )
      const [x0, z0] = dip ? [dip.x, dip.z] : [p.x, p.z]
      const [rx, rz] = dip ? [dip.rx, dip.rz] : [p.r || p.hx, p.r || p.hz]
      const bed = groundAt(room, x0, z0)
      const y = levelAt(bed)
      s.add(FLOW.water, 48, 9, (u, v) => {
        const a = u * Math.PI * 2
        const wave = dip ? v : v * (1 - 0.05 * Math.sin(a * 5 + i))
        const x = x0 + Math.cos(a) * rx * wave
        const z = z0 + Math.sin(a) * rz * wave
        const shore = dip
          ? Math.min(1.2, 1 - (y - groundAt(room, x, z)) / (y - bed))
          : v
        return [[x, y, z], [x, z], shore, 0]
      })
    }
    for (const p of def.pads.filter(mine)) {
      const [c, n] = [Math.cos(p.yaw), Math.sin(p.yaw)]
      const y = p.y > 0.5 ? p.y : groundAt(room, p.x, p.z)
      s.add(FLOW.pad, 1, 1, (u, v) => {
        const [x, z] = [(u * 2 - 1) * p.hw, (v * 2 - 1) * p.hl]
        return [
          [p.x + x * c + z * n, y + 0.05, p.z + x * n - z * c],
          [u * 2 - 1, v * 2 - 1],
          0,
          0,
        ]
      })
    }
    if (i !== homeOf(site, 'sanfrancisco')) continue
    // Fog lies along the glass by the bridge, in two layers.
    const at = bender(site, i, spotFor(site, i, 2.36, 10))
    const long = 42
    for (const [k, deep] of [0.7, 1.5].entries())
      s.add(FLOW.fog, 40, 5, (u, v) => [
        at((u - 0.5) * long, v * 6, -deep),
        [u * long, v * 6 + k * 0.4],
        4.2 - k,
        long,
      ])
    const [lx, ly, lz] = islandLamp(site, i)
    for (const side of [0, Math.PI])
      for (const up of [0, 1])
        s.add(
          FLOW.beam,
          2,
          6,
          (u, v) => {
            const [w, far] = [(u - 0.5) * (0.3 + v * 3.4), v * 20]
            const [x, y] = up ? [0, w] : [w, 0]
            const [c, n] = [Math.cos(side), Math.sin(side)]
            return [
              [c * x + n * far, y - v * 1.2, c * far - n * x],
              [u * 2 - 1, v],
              0,
              0,
            ]
          },
          [lx, ly, lz, 0.55],
        )
  }
  const holes = Array.from({ length: 4 }, () => new T.Vector4(0, -99, 0, 0))
  const g = s.geometry()
  const m = new T.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...clock, ...lit, uHole: { value: holes } },
    defines: litDefines(),
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    // Already multiplied, and what alpha says of the picture stays as it is.
    blending: T.CustomBlending,
    blendEquation: T.AddEquation,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  })
  const root = new T.Mesh(g, m)
  root.frustumCulled = false
  root.matrixAutoUpdate = false
  root.renderOrder = 1
  return {
    root,
    update({ race }) {
      race.gp?.karts
        .slice(0, 4)
        .forEach((k, i) => holes[i].set(k.x, k.y, k.z, 1))
    },
    dispose() {
      g.dispose()
      m.dispose()
    },
  }
}
