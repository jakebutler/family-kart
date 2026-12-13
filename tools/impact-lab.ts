// A deterministic replay desk for the shipping collision solver.
import { Track } from '../packages/view'
import { createRace, HZ, type Race } from '../packages/sim'
import { initArena, stepArena } from '../packages/sim/arena'
import { cue, engineSound, silence, warmAudio } from '../apps/host/audio'

const scenarios = [
  [
    'pop',
    'Clean hit',
    'A bubble travels straight after release. Watch the aim marker give way to a burst on the first exposed kart.',
  ],
  [
    'shield',
    'Shield',
    'Same line, same speed. A shield absorbs the hit and saves the balloon.',
  ],
  [
    'clash',
    'Crossfire',
    'Two bubbles in flight meet between the drivers. Both burst before either can reach a kart.',
  ],
  [
    'wall',
    'Cover',
    'The striped bumper blocks the line of sight. The bubble bursts on its near face.',
  ],
  [
    'glance',
    'Grace period',
    'The second driver has just lost a balloon. The brief recovery window prevents another loss.',
  ],
  [
    'ribbon',
    'Ribbon',
    'A trap drops behind the leading kart. The ring fills as it arms, then catches the following driver.',
  ],
  [
    'bump',
    'Side contact',
    'The karts arrive nose to nose at an angle and slide apart. Contact alone costs no balloons.',
  ],
  [
    'scrape',
    'Scrape',
    'A kart clips the edge of the bumper. Watch it slide along the curve.',
  ],
] as const
const $ = (id: string) => document.getElementById(id)!
const scrub = $('scrub') as HTMLInputElement
const camera = $('camera') as HTMLSelectElement
const speed = $('speed') as HTMLSelectElement
let raf = 0,
  playing = false,
  position = 0,
  previous = 0,
  frame = 0,
  contact = 0
let audio: AudioContext | undefined, track: Track
let frames: Race[] = []
const total = 76
function prepare(index: number) {
  const [kind, label, explanation] = scenarios[index]
  const r = createRace([0, 1, 2, 3])
  initArena(r)
  const a = r.arena!,
    d = a.drivers
  Object.assign(d[0], { x: -1, z: 6, yaw: 0.07, held: 'Bubble' })
  Object.assign(d[1], { x: 1.5, z: -3, yaw: Math.PI })
  Object.assign(d[2], { x: -5, z: -5, yaw: 1.58 })
  Object.assign(d[3], { x: 12, z: -8, yaw: 1.58 })
  if (kind === 'shield') d[1].shield = 120
  if (kind === 'glance') {
    d[1].protection = 120
    d[2].x = -18
    d[0].yaw = Math.atan2(2.5, 9)
  }
  if (kind === 'clash') {
    d[1].held = 'Bubble'
    d[1].yaw = Math.PI + 0.1
  }
  if (kind === 'wall' || kind === 'scrape') {
    Object.assign(d[0], { x: 3.3, z: 0.7, yaw: Math.PI * 0.47 })
    Object.assign(d[1], { x: 21, z: -5, yaw: Math.PI })
    if (kind === 'scrape') {
      d[0].held = null
      r.karts[0].v = 10
    }
  }
  if (kind === 'bump') {
    Object.assign(d[0], { x: 0, z: 3, yaw: 0, held: null })
    Object.assign(d[1], { x: 1, z: -1, yaw: Math.PI })
    r.karts[0].v = r.karts[1].v = 9
  }
  if (kind === 'ribbon') {
    Object.assign(d[0], { x: 0.2, z: 2, yaw: 0.1, held: 'Ribbon' })
    Object.assign(d[1], { x: -0.3, z: 5, yaw: 0 })
  }
  frames = [structuredClone(r)]
  contact = 0
  for (let tick = 0; tick < total; tick++) {
    stepArena(
      r,
      new Map(
        r.karts.map((k) => [
          k.seat,
          {
            steer: 0,
            brake:
              (k.seat > 1 || r.tick > 0) &&
              kind !== 'bump' &&
              kind !== 'scrape',
            use: r.tick === 0 && (k.seat === 0 || kind === 'clash'),
          },
        ]),
      ),
    )
    frames.push(structuredClone(r))
    if (!contact && a.contacts.length) contact = r.tick
  }
  if (
    !contact ||
    frames[contact].arena!.contacts[0].kind !==
      (kind === 'ribbon' ? 'pop' : kind)
  )
    throw Error('No contact in ' + label)
  camera.value = kind === 'ribbon' || kind === 'glance' ? '1' : '0'
  $('title').textContent = label
  $('info').textContent = explanation
  $('event').textContent = 'Impact · ' + contact
  $('marker').style.left = (100 * contact) / total + '%'
  Array.from($('clips').children).forEach((b, i) =>
    b.setAttribute('aria-pressed', String(i === index)),
  )
}
function render(t: number) {
  frame = t
  scrub.value = String(frame)
  $('readout').textContent =
    'Tick ' +
    String(frame).padStart(2, '0') +
    ' / ' +
    total +
    '   ·   ' +
    Math.round((1000 * frame) / HZ) +
    ' ms'
  const r = frames[t]
  const lost =
    12 - Object.values(r.arena!.drivers).reduce((n, d) => n + d.balloons, 0)
  $('status').textContent =
    frame < contact ? 'Approach' : lost ? '−1 balloon' : 'No loss'
  track.draw(r, Number(camera.value))
}
function pause() {
  cancelAnimationFrame(raf)
  playing = false
  $('play').textContent = 'Play'
  live = undefined
  if (audio) engineSound(audio, frames[frame], false)
}
function seek(t: number) {
  pause()
  position = Math.min(total, Math.max(0, t))
  render(position)
}
function play(restart = false) {
  if (playing && !restart) {
    pause()
    return
  }
  if (!audio && window.AudioContext) {
    audio = new AudioContext()
    warmAudio(audio)
  }
  if (audio) {
    void audio.resume()
    silence(audio)
  }
  if (restart || frame === total || position === 0) seek(0)
  if (audio && frame === 0) {
    const item = frames[0].arena!.drivers[0].held
    if (item) cue(audio, item, 0, true)
  }
  previous = performance.now()
  if (!playing) raf = requestAnimationFrame(loop)
  playing = true
  $('play').textContent = 'Pause'
}
let live: Race | undefined
function loop(now: number) {
  if (!playing) return
  position = Math.min(
    total,
    position +
      ((Math.max(0, Math.min(120, now - previous)) * HZ) / 1000) *
        Number(speed.value),
  )
  previous = now
  if (audio) {
    // Keep the race object stable for the audio engine and visit every
    // intermediate tick so slow displays cannot skip a transient impact.
    if (!live) live = structuredClone(frames[frame])
    engineSound(audio, live, true)
    for (let i = frame + 1; i <= position; i++) {
      Object.assign(live, frames[i])
      engineSound(audio, live, true)
      if (i === contact && live.arena!.contacts[0]?.kind === 'pop')
        cue(audio, 'pop', 1, true)
    }
  }
  if (Math.floor(position) !== frame) render(Math.floor(position))
  if (frame === total) pause()
  else raf = requestAnimationFrame(loop)
}
try {
  track = new Track($('screen') as HTMLCanvasElement)
  scenarios.forEach(([, label], i) => {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = () => {
      pause()
      prepare(i)
      seek(0)
      play(true)
    }
    $('clips').append(b)
  })
  scrub.max = String(total)
  scrub.oninput = () => seek(Number(scrub.value))
  camera.onchange = () => render(frame)
  $('play').onclick = () => play()
  $('again').onclick = () => play(true)
  $('back').onclick = () => seek(frame - 1)
  $('forward').onclick = () => seek(frame + 1)
  $('event').onclick = () => seek(contact)
  window.addEventListener('resize', () => render(frame))
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  prepare(0)
  render(contact + 7)
  position = 0
  $('play').textContent = 'Play'
} catch (e) {
  $('title').textContent = '3D preview unavailable'
  $('info').textContent =
    'Open this file in a modern browser with WebGL 2 and hardware acceleration enabled.'
  console.error(e)
}
