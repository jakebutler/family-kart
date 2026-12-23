// Opens courses one after another as the TV does. `gp-leak.mjs` runs it.
import { COURSES } from '../packages/gp/courses'
import { setGpTrack } from '../packages/gp/session'
import { compileTrack } from '../packages/gp/track'
import { Track } from '../packages/view'
import { gridOf } from '../packages/view/gp'

const canvas = document.getElementById('screen') as HTMLCanvasElement
let track: Track | undefined

async function open(key: string, handset: boolean) {
  track?.dispose()
  track = undefined
  const road = compileTrack(COURSES[key])
  setGpTrack(road)
  track = await Track.open(canvas, handset)
  const race = gridOf(road)
  for (let i = 0; i < 3; i++) {
    track.draw(race, handset ? 0 : undefined)
    await new Promise((done) => setTimeout(done, 30))
  }
}
function close() {
  track?.dispose()
  track = undefined
  setGpTrack(null)
}
Object.assign(window, { leak: { open, close } })
