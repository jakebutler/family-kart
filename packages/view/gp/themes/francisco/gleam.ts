import * as T from 'three'
import { CABLES, franciscoCourse } from '../../../../gp/courses/francisco'
import type { GpRail } from '../../../../gp/rides/types'
import type { GpTrack } from '../../../../gp/types'
import { onLine } from '../../cables'
import { lit, litDefines, LIT_PARS } from '../../light'
import { glowing } from '../../particles'
import { clock } from '../../world'

/** Light without a lamp: what runs along the golden cable, and a beam in haze. */

/** The cable of gold, which only the last lap has. */
export const goldLine = () => {
  const ride = franciscoCourse.rides!.find(
    (r) => r.kind === 'rail' && r.look === 'bridge',
  ) as GpRail
  return ride.lines[CABLES.length]
}
/** Its middle hangs this much below the wheels. */
export const HANG = -0.16
/** Strands that it is laid of, how far they stand out, and turns a metre. */
export const LAY = { strands: 6, out: 0.17, thick: 0.115, turns: 0.3 }

const COMMON = {
  ...glowing(),
  depthTest: true,
}
const shared = () => ({
  ...lit,
  uTime: clock.uTime,
  uSky: clock.uSky,
  uNoise: clock.uNoise,
})

/**
 * A sleeve of light round the golden cable. Pulses run along it, brightest on
 * the crests of the strands, and single points of it glint.
 */
export function gleam(track: GpTrack) {
  const line = goldLine()
  const from = line.at[0][0]
  const long = line.at[line.at.length - 1][0] - from
  const rows = Math.round(long / 2)
  const sides = 10
  const pos: number[] = []
  const nor: number[] = []
  const at: number[] = []
  const idx: number[] = []
  const r = LAY.out + LAY.thick + 0.035
  for (let j = 0; j <= rows; j++) {
    const s = from + (long * j) / rows
    const o = onLine(track, line, s, 0, HANG)
    const p = track.samples[Math.round(s / 2) % track.samples.length]
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * Math.PI * 2
      const [c, d] = [Math.cos(a), Math.sin(a)]
      pos.push(o.x - p.nx * c * r, o.y + d * r, o.z - p.nz * c * r)
      nor.push(-p.nx * c, d, -p.nz * c)
      at.push(s - from, a)
      if (j < rows && i < sides) {
        const k = j * (sides + 1) + i
        idx.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  geo.setAttribute('at', new T.Float32BufferAttribute(at, 2))
  geo.setIndex(idx)
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      ...COMMON,
      side: T.DoubleSide,
      defines: litDefines(),
      uniforms: shared(),
      vertexShader: `
attribute vec2 at;
uniform vec3 uSky;
uniform float uTime;
uniform sampler2D uNoise;
varying vec2 vAt;
varying vec3 vRay, vN;
varying vec3 vClear;
#include <common>
${LIT_PARS}
void main() {
  vAt = at;
  vN = normal;
  vRay = position - cameraPosition;
  vClear = airOver(vec3(1.0), position) - airOver(vec3(0.0), position);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`,
      fragmentShader: `
uniform float uTime;
varying vec2 vAt;
varying vec3 vRay, vN;
varying vec3 vClear;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
void main() {
  float d = length(vRay);
  float face = abs(dot(vN, vRay / d));
  // Which strand this is on, and how near to its crest.
  float lay = ${LAY.strands.toFixed(1)} * (vAt.y / 6.2831853 - vAt.x * ${LAY.turns});
  float crest = 0.5 + 0.5 * cos(6.2831853 * lay);
  crest *= crest;
  // Pulses run ahead of the karts, each with a long tail.
  float run = fract(vAt.x / 58.0 - uTime * 0.62);
  float pulse = pow(run, 14.0) + 0.35 * pow(fract(run + 0.5), 26.0);
  float a = pulse * (0.12 + 0.88 * crest) * 0.9;
  // Glints: one point in many flashes for a moment.
  vec2 cell = vec2(floor(vAt.x * 4.0), floor(lay + 0.5));
  float die = hash(cell);
  float wink = pow(max(0.0, sin(uTime * (2.0 + 3.0 * die) + die * 60.0)), 24.0);
  vec2 in_ = vec2(fract(vAt.x * 4.0) - 0.5, fract(lay + 0.5) - 0.5);
  a += wink * step(0.72, die) * exp(-dot(in_, in_) * 16.0);
  a *= face * smoothstep(1.2, 4.0, d) * (1.0 - smoothstep(120.0, 220.0, d));
  if (a < 0.01) discard;
  vec3 col = mix(vec3(1.0, 0.62, 0.16), vec3(1.0, 0.96, 0.8), min(1.0, a)) * (1.0 + 1.4 * a) * vClear;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * min(1.0, a), 0.0);
}`,
    }),
  )
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  mesh.renderOrder = 2
  mesh.name = 'gleam'
  return mesh
}

/** How far the beam of the lighthouse carries. */
const CARRY = 210

/**
 * One arm of a lighthouse. It has no skin: every pixel asks how near its ray
 * passes to the axis, so the beam is bright within, thins out to nothing at
 * its sides and with every metre, and flares when it sweeps over the lens.
 */
export function beacon() {
  const geo = new T.CylinderGeometry(1, 0.12, 1, 14, 1, false)
  // Along +z, from 0 to 1.
  geo.translate(0, 0.5, 0)
  geo.rotateX(Math.PI / 2)
  const wide = CARRY * 0.14
  geo.scale(wide, wide, CARRY)
  geo.translate(0, 0, -3)
  const lamp = { value: new T.Vector3() }
  const way = { value: new T.Vector3(0, 0, 1) }
  const power = { value: 0 }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      ...COMMON,
      // Only its far side, so that it is there from inside as well.
      side: T.BackSide,
      defines: litDefines(),
      uniforms: { ...shared(), uLamp: lamp, uWay: way, uPower: power },
      vertexShader: `
varying vec3 vRay;
void main() {
  vec4 p = modelMatrix * vec4(position, 1.0);
  vRay = p.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * p;
}`,
      fragmentShader: `
uniform vec3 uLamp, uWay;
uniform float uPower, uTime;
uniform sampler2D uNoise;
varying vec3 vRay;
void main() {
  vec3 ray = normalize(vRay);
  vec3 off = cameraPosition - uLamp;
  float b = dot(ray, uWay);
  float side = max(0.0004, 1.0 - b * b);
  float along = clamp((dot(uWay, off) - b * dot(ray, off)) / side, 0.0, ${CARRY.toFixed(1)});
  vec3 on = uLamp + uWay * along;
  float t = max(0.0, dot(on - cameraPosition, ray));
  float miss = length(cameraPosition + ray * t - on);
  float r = 0.9 + 0.052 * along;
  float u = along / ${CARRY.toFixed(1)};
  float body = exp(-2.6 * miss * miss / (r * r));
  // The same light spreads over more and more air.
  float thin = pow(1.0 - u, 1.6) / (1.0 + along * 0.014);
  float deep = min(2.6, 1.0 / sqrt(side));
  float dust = 0.72 + 0.56 * texture2D(uNoise, vec2(along * 0.011 - uTime * 0.02, miss / r * 0.12 + uTime * 0.007)).g;
  float a = uPower * body * thin * deep * dust;
  if (a < 0.004) discard;
  gl_FragColor = vec4(vec3(1.0, 0.93, 0.74), 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, 0.0);
}`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  mesh.name = 'beacon'
  return {
    mesh,
    /** Points it `yaw` radians round, as strong as `force`. */
    turn(x: number, y: number, z: number, yaw: number, force: number) {
      lamp.value.set(x, y, z)
      way.value.set(Math.sin(yaw), 0.015, Math.cos(yaw)).normalize()
      power.value = force
      mesh.position.set(x, y, z)
      mesh.rotation.y = yaw
      mesh.visible = force > 0.01
    },
  }
}
