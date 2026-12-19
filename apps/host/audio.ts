import type { ArenaEffect } from '../../packages/sim/arena'
import { HZ, active, course, type Race } from '../../packages/sim'
import { CHARGE_READY, hazardFrame, isRally } from '../../packages/sim/skill'
import { cue, stopEffects, type Cue } from './effects'
import { stopMusic } from './music'

export { cue, type Cue } from './effects'
export { warmAudio } from './soundbank'

// Simulation events persist for visual effects and remote interpolation.
// Consume them once, even on a 120 Hz display or after a skipped frame.
function collisions(ctx: AudioContext, race: Race) {
  let lastId = -1,
    lastTick = -1
  // Bit mask of players ahead of each live bubble, local to the sound
  // engine. A bubble that just popped has already left the effects list.
  const ahead = new WeakMap<ArenaEffect, number>()
  const names = {
    shield: 'absorb',
    glance: 'deflect',
    wall: 'dissolve',
    clash: 'clash',
    scrape: 'scrape',
    bump: 'body',
  } as const
  return (first: boolean) => {
    if (race.arena) {
      // The host reports balloon loss directly, even on the final game
      // tick. Select the strongest other contact from simultaneous hits.
      let best: (typeof race.arena.contacts)[number] | undefined
      let score = 0
      const previous = lastId
      for (const hit of race.arena.contacts) {
        if (hit.id <= previous) continue
        lastId = Math.max(hit.id, lastId)
        if (first || hit.kind === 'pop' || race.tick - hit.tick > 12) continue
        const local =
          !race.cpu?.includes(hit.owner) ||
          (hit.target !== null && !race.cpu?.includes(hit.target))
        const weight =
          hit.kind === 'shield' || hit.kind === 'clash'
            ? 3
            : hit.kind === 'bump' || hit.kind === 'glance'
              ? 2
              : 1
        const priority = (local ? 4 : 0) + weight
        if (priority > score) {
          score = priority
          best = hit
        }
      }
      for (const bubble of race.arena.effects) {
        if (bubble.kind !== 'Bubble') continue
        let mask = 0
        const previousMask = ahead.get(bubble) ?? 0
        for (const k of race.karts) {
          if (
            k.seat === bubble.owner ||
            k.retired ||
            race.cpu?.includes(k.seat)
          )
            continue
          const d = race.arena.drivers[k.seat]
          const x = bubble.x - d.x,
            z = bubble.z - d.z
          const bit = 1 << k.seat
          if (x * Math.sin(bubble.yaw) - z * Math.cos(bubble.yaw) < 0) {
            mask |= bit
          } else if (
            !first &&
            !best &&
            previousMask & bit &&
            x * x + z * z < 12.25
          ) {
            // A near pass is directional in the listener's chase camera.
            const side = Math.sign(x * Math.cos(d.yaw) + z * Math.sin(d.yaw))
            cue(ctx, 'pass', k.seat, true, 1, side)
          }
        }
        ahead.set(bubble, mask)
      }
      if (best && best.kind !== 'pop') {
        const seat = best.target ?? best.owner
        const level =
          (score >= 4 ? 1 : 0.44) *
          (best.kind === 'bump' ? 0.79 : best.item === 'Ribbon' ? 0.86 : 1)
        cue(ctx, names[best.kind], seat, true, level)
      }
    } else {
      // Both karts carry the collision. Reproduce the strongest impulse
      // only once and bias it toward the affected player's half of the TV.
      let strength = 0,
        seat = -1,
        side = 0
      for (const k of race.karts) {
        const hit = k.bump
        if (!hit || first || hit.tick < lastTick || race.tick - hit.tick > 12)
          continue
        const weight = hit.force * (race.cpu?.includes(k.seat) ? 0.42 : 1)
        if (weight > strength) {
          strength = weight
          seat = k.seat
          side = hit.side
        }
      }
      if (strength >= 0.14) cue(ctx, 'body', seat, false, strength, side)
      lastTick = race.tick
    }
  }
}

function soundscape(ctx: AudioContext, race: Race) {
  const rally = !race.arena && isRally(course)
  const route = race.arena || race.gp ? null : course
  const jets =
    route &&
    (route.name === 'Jetstream Junction' ||
      route.landmarks.some((l) => l.name === 'Runway 25L'))
      ? ['Runway 25L', 'Terminal Loop'].map(
          (name, i) =>
            route.landmarks.find((l) => l.name === name)?.s ??
            route.length * (i ? 0.6 : 0.25),
        )
      : []
  const shuttles = race.hazards
    ? route?.hazards.filter((h) => h.kind === 'traffic')
    : []
  const spots: { s: number; name: Cue }[] = []
  for (const l of route?.landmarks ?? []) {
    if (l.name === 'Rail Crossing') spots.push({ s: l.s - 25, name: 'rail' })
    if (
      l.name === 'Falls Lookout' ||
      l.name === 'Timber Bridge' ||
      l.name === 'Beach Breeze'
    )
      spots.push({ s: l.s - 19, name: 'waterfall' })
  }
  const played = new Set<number>()
  let head = -Infinity
  const flags = new Uint8Array(4)
  let finish = false
  function update(first: boolean) {
    let next = -Infinity
    for (const k of race.karts) {
      if (k.retired || race.cpu?.includes(k.seat)) continue
      if (!race.arena && k.finish !== null && !finish) {
        if (!first) cue(ctx, 'finish', k.seat)
        finish = true
      }
      if (!active(k)) continue
      next = Math.max(next, k.s)
      const d = k.drift
      if (!d) continue
      const live =
        (d.charge >= CHARGE_READY ? 1 : 0) |
        (d.grip ? 2 : 0) |
        (d.slow ? 4 : 0) |
        (d.shield ? 8 : 0)
      const changed = live & ~flags[k.seat]
      if (!first && changed)
        cue(
          ctx,
          changed & 8
            ? 'bump'
            : changed & 2
              ? 'splash'
              : changed & 4
                ? 'gravel'
                : 'charge',
          k.seat,
        )
      flags[k.seat] = live
    }
    if (!Number.isFinite(next)) return
    if (!first)
      for (const spot of spots)
        if (head < spot.s && next >= spot.s) cue(ctx, spot.name)
    if (shuttles)
      for (const h of shuttles) {
        if (played.has(h.s) || next < h.s - 32 || next > h.s - 8) continue
        const approach = hazardFrame(h, race.tick)
        if (!approach.active && !approach.cue) continue
        cue(ctx, 'shuttle', h.offset < 0 ? 0 : 1)
        played.add(h.s)
      }
    // Match the flyover path in view/airport. Peak when the jet passes the
    // centreline. A stationary racer hears each flight just once.
    for (let i = 0; i < jets.length; i++) {
      const s = jets[i]
      if (played.has(s) || next < s - 96 || next > s + 23) continue
      const t = race.tick / HZ - s / 16.5 + 2.15
      const phase = (((t % 11) + 16.5) % 11) - 5.5
      if (phase >= -0.85 && phase <= -0.5) {
        cue(ctx, 'jet', i)
        played.add(s)
      }
    }
    head = next
  }
  return { update, rally }
}

// One voice for the whole field keeps the mix at the same level with one
// driver or four. All pitches and levels are generated locally.
function createEngine(ctx: AudioContext, race: Race) {
  const ambient = soundscape(ctx, race)
  const impacts = collisions(ctx, race)
  const bus = ctx.createGain()
  bus.gain.value = 0
  bus.connect(ctx.destination)

  function channel(source: AudioNode, level = 0) {
    const output = ctx.createGain()
    output.gain.value = level
    source.connect(output)
    output.connect(bus)
    return output.gain
  }

  // A soft exhaust pulse and a slightly detuned overtone. Higher harmonics
  // keep the motor audible on small TV speakers without boosting the bass.
  const motor = ctx.createOscillator()
  const harmonics = new Float32Array([
    0, 0.72, 0.31, 0.24, 0.09, 0.16, 0.04, 0.055, 0.02,
  ])
  motor.setPeriodicWave(
    ctx.createPeriodicWave(new Float32Array(harmonics.length), harmonics),
  )
  const motorLevel = channel(motor)
  const whine = ctx.createOscillator()
  whine.type = 'triangle'
  const whineLevel = channel(whine)

  // Feed a single, reproducible noise loop through two independent bands.
  const noise = ctx.createBufferSource()
  const buffer = ctx.createBuffer(
    1,
    Math.round(ctx.sampleRate * 1.63),
    ctx.sampleRate,
  )
  const data = buffer.getChannelData(0)
  let seed = 71
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed / 2147483648 - 1
  }
  noise.buffer = buffer
  noise.loop = true
  function band(q: number) {
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = q
    noise.connect(filter)
    return { frequency: filter.frequency, level: channel(filter) }
  }
  const air = band(0.63)
  const tires = band(2.4)
  const sources = [motor, whine, noise]
  for (const source of sources) source.start()
  bus.gain.setTargetAtTime(1, ctx.currentTime, 0.022)

  let lastTick = -Infinity
  const speeds = new Float32Array(4)
  function update() {
    // Schedule smooth envelopes at most 30 times per simulation second.
    const elapsed = (race.tick - lastTick) / HZ
    if (elapsed >= 0 && elapsed < 1 / 30) return
    const first = elapsed < 0 || elapsed > 0.25
    lastTick = race.tick
    ambient.update(first)
    impacts(first)
    let speed = 0,
      steer = 0,
      braking = 0,
      count = 0
    for (const k of race.karts) {
      if (!active(k)) continue
      if (!first) braking = Math.max(braking, (speeds[k.seat] - k.v) / elapsed)
      speeds[k.seat] = k.v
      speed += k.v
      steer += k.turn * k.turn
      count++
    }
    const pace = Math.max(
      0,
      Math.min(1, speed / ((race.gp ? 23.4 : 17) * count)),
    )
    const slip = Math.max(Math.min(1, braking / 25), steer / count)
    // Simulated upshifts break up a sustained motorway drone. Under load
    // the two overtones detune and the rolling texture opens on loose dirt.
    const pitch =
      52 +
      pace * 105 -
      (pace > 0.46 ? 14 : 0) -
      (pace > 0.79 ? 16 : 0) +
      2 * slip +
      1.2 * Math.sin(race.tick * 0.089)
    const now = ctx.currentTime
    function glide(param: AudioParam, value: number, time = 0.065) {
      if (first) param.setValueAtTime(value, now)
      else param.setTargetAtTime(value, now, time)
    }
    glide(motor.frequency, pitch)
    glide(whine.frequency, pitch * 2.018 + 0.8)
    glide(motorLevel, 0.012 + 0.016 * pace)
    glide(whineLevel, 0.005 * pace)
    glide(air.frequency, (ambient.rally ? 240 : 450) + pace * 710)
    glide(air.level, (ambient.rally ? 0.103 : 0.047) * pace * pace)
    glide(
      tires.frequency,
      (ambient.rally ? 530 : 1200) + pace * 780 + slip * 420,
    )
    glide(tires.level, (ambient.rally ? 0.053 : 0.038) * slip * pace, 0.042)
  }

  // The browser may suspend requestAnimationFrame before the next muted
  // frame is delivered. Disconnect synchronously and retire every source.
  function stop() {
    if (!engines.delete(ctx)) return
    bus.disconnect()
    for (const source of sources) source.stop()
    window.removeEventListener('blur', stop)
    document.removeEventListener('visibilitychange', visibility)
  }
  function visibility() {
    if (document.hidden) stop()
  }
  window.addEventListener('blur', stop)
  document.addEventListener('visibilitychange', visibility)
  return { update, stop, race }
}

const engines = new WeakMap<AudioContext, ReturnType<typeof createEngine>>()

export function engineSound(ctx: AudioContext, race: Race, enabled: boolean) {
  let engine = engines.get(ctx)
  if (
    !enabled ||
    race.done ||
    ctx.state !== 'running' ||
    document.hidden ||
    !race.karts.some(active)
  ) {
    engine?.stop()
    return
  }
  if (!engine || engine.race !== race) {
    engine?.stop()
    engine = createEngine(ctx, race)
    engines.set(ctx, engine)
  }
  engine.update()
}

export function silence(ctx: AudioContext) {
  engines.get(ctx)?.stop()
  stopEffects(ctx)
  stopMusic(ctx)
}
