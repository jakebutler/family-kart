import * as T from 'three'

/** Something on a road that may stand on its head. Angles are those of a kart. */
export type Leaning = {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  roll: number
}

const from = new T.Vector3()
const turn = new T.Quaternion()
const level = new T.Quaternion()
const angles = new T.Euler()
const UP = new T.Vector3(0, 1, 0)
const v = new T.Vector3()
let on = false

/**
 * Effects are written as if every road were level. While `lean` is set, those
 * that are added near its pose turn with it: sparks fly off a ceiling, and a
 * shadow lies on a wall. Null is level again.
 */
export function lean(o: Leaning | null | undefined) {
  on = !!o
  if (!o) return
  from.set(o.x, o.y, o.z)
  turn.setFromEuler(angles.set(o.pitch, -o.yaw, o.roll, 'YXZ'))
  // A kart that points the same way on a level road stays as it is.
  turn.multiply(level.setFromAxisAngle(UP, o.yaw))
}

/** Is anything leaning now? */
export const leaning = () => on

/** Where a place near the pose goes. Reused: read it at once. */
export function leanPlace(x: number, y: number, z: number) {
  v.set(x, y, z)
  return on ? v.sub(from).applyQuaternion(turn).add(from) : v
}

/** The same for a direction or a speed. */
export function leanWay(x: number, y: number, z: number) {
  v.set(x, y, z)
  return on ? v.applyQuaternion(turn) : v
}

const NONE = new T.Quaternion()
/** What turns the axes of a level road into those of the pose. */
export const leanTurn = () => (on ? turn : NONE)

/** Turns `v` by the quaternion `q`. For shaders. */
export const LEAN = `
vec3 leant(vec4 q, vec3 v) {
  return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}`
