import type * as T from 'three'
import type { Clay } from '../clay'
import type { Move } from '../figure'

/** A kart's bodywork and wheels. Its nose points to -z. */
export type Ride = {
  wheels: { x: number; front: number; rear: number; width: number }
  /** One wheel about its hub. The outside of it is at +x. */
  tire: (c: Clay, r: number, width: number, rear: boolean) => void
  body: (c: Clay) => void
  /** What moves by itself: propellers, bells and flags. */
  parts?: (tub: T.Object3D, moves: Move[]) => void
  /** The engine, or whatever shakes in its place. */
  motor?: { at: [x: number, y: number, z: number]; draw: (c: Clay) => void }
  /** The colour of the springs, and where they reach the body. */
  springs?: { tone: string; top: number; in?: number }
  /** Where flames come out in a boost, and their colour. */
  jets: [x: number, y: number, z: number, hue: string]
  /** How far the driver sits to the side, and how far that tips the kart. */
  sag?: [aside: number, tip: number]
  /** Where a string of lights runs: its height, half width, front and back. */
  rail: [y: number, w: number, front: number, back: number]
  /** Where a wreath hangs, and its size. */
  wreath: [x: number, y: number, z: number, r: number]
  wheel?: string
}
