/** Where the lab's camera stands. */
export type View = {
  /** Metres behind the station, right of the centreline and above the road. */
  back: number
  side: number
  up: number
  /** Where to look: metres ahead, right and above the road there. */
  ahead?: number
  lat?: number
  look?: number
}
export type Shot = { id: string; label: string; s: number; view?: View }

/** A fixed camera: metres behind, right and above; then where it looks. */
export const from = (
  id: string,
  label: string,
  s: number,
  view: [back: number, side: number, up: number],
  aim: [ahead: number, lat: number, look: number] = [10, 0, 1.4],
): Shot => ({
  id,
  label,
  s,
  view: {
    back: view[0],
    side: view[1],
    up: view[2],
    ahead: aim[0],
    lat: aim[1],
    look: aim[2],
  },
})

/** The race camera of a driver who is passing station `s`. */
export const ride = (id: string, label: string, s = 0): Shot => ({
  id,
  label,
  s,
})

/** The same for every course. */
export const USUAL: Shot[] = [
  ride('chase', 'Chase seat 0'),
  ride('split', '4-way split'),
  ride('orbit', 'Orbit overview'),
  ride('map', 'Map from above'),
  ride('grid0', 'Grid countdown seat 0'),
  ride('grid1', 'Grid countdown seat 1'),
  ride('grid2', 'Grid countdown seat 2'),
  ride('grid3', 'Grid countdown seat 3'),
  ride('pass', 'Close pass'),
]

/** Waits until a hazard of this kind or look is out near a station. */
export type Staged = Record<string, [look: string, s: number]>
export type ShotList = { shots: Shot[]; staged?: Staged }
