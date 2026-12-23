import { colors, el, symbols, type Status } from '../../packages/contracts'
import { drivers, portrait } from '../../packages/contracts/drivers'
import { HZ, rank, type Race } from '../../packages/sim'
import { CHARGE_FULL, CHARGE_MAX, CHARGE_READY } from '../../packages/sim/skill'

const portraitSlot = el('portrait')
const balloonSlot = el('balloons')
const standing = el('standing')
const progress = el('progress')
const place = el('position')
const remaining = el('remaining')
const drift = el('drift')
const signal = el('signal')
const bar = el('distanceBar')
const balloons = Array.from(balloonSlot.children)
const places = ['1st', '2nd', '3rd', '4th']
let lastSeat = -1
let lastEpoch = -1
let lastPhase: Status['phase'] | undefined

function lives(n: number) {
  if (balloonSlot.dataset.count === String(n)) return
  balloonSlot.dataset.count = String(n)
  balloonSlot.setAttribute(
    'aria-label',
    n + ' balloon' + (n === 1 ? '' : 's') + ' left',
  )
  balloons.forEach((icon, i) => icon.classList.toggle('gone', i >= n))
}

export function raceHud(state: Status, race: Race, length: number) {
  if (state.phase !== 'countdown' && state.phase !== 'race') return
  const arena = race.arena
  if (state.mode === 'battle') {
    const own = arena?.drivers[state.seat]
    if (!own) return
    lives(own.balloons)
    // Only the host picks a Bubble target. The screen offers timing help,
    // never an independent guess about who can be hit.
    const aim = own.aim === null ? null : drivers[own.aim]
    const shield = Math.max(own.shield, own.protection)
    const cue =
      state.finished || state.phase !== 'race'
        ? ''
        : own.held === 'Bubble' && aim
          ? 'Aim · ' + aim.name
          : shield > 0
            ? (own.shield ? 'Shield ' : 'Safe ') + Math.ceil(shield / HZ) + 's'
            : ''
    if (signal.textContent !== cue) {
      signal.textContent = cue
      signal.hidden = !cue
      signal.dataset.kind = aim ? 'aim' : 'shield'
    }
    const seconds = Math.max(
      0,
      Math.ceil(race.deadline / 1000 - race.tick / HZ),
    )
    const time =
      Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
    if (remaining.textContent !== time) remaining.textContent = time
    return
  }
  const driver = race.karts.find((k) => k.seat === state.seat)
  if (!driver || state.finished) return
  racingStatus(state, {
    charge: driver.drift?.charge ?? 0,
    burst: driver.drift?.burst ?? 0,
    position: rank(race, driver),
    percent: Math.max(0, Math.min(100, Math.floor((100 * driver.s) / length))),
    ms: Math.floor((race.tick * 1000) / HZ),
  })
}

export function racingStatus(
  state: Status,
  data: NonNullable<Status['driving']>,
) {
  const { charge, burst } = data
  drift.hidden = !(charge || burst)
  el('controller').classList.toggle('charging', !drift.hidden)
  if (!drift.hidden) {
    drift.dataset.armed = String(charge >= CHARGE_READY || !!burst)
    drift.style.setProperty(
      '--charge',
      (burst ? 100 : (charge * 100) / CHARGE_MAX) + '%',
    )
    el('driftLabel').textContent = burst
      ? 'Boost!'
      : charge >= CHARGE_FULL
        ? 'Max boost · Release'
        : charge >= CHARGE_READY
          ? 'Release for boost'
          : 'Keep turning'
  }
  const seconds = Math.floor(data.ms / 1000)
  const position =
    state.mode === 'trial'
      ? Math.floor(seconds / 60) +
        ':' +
        String(seconds % 60).padStart(2, '0') +
        '.' +
        Math.floor((data.ms % 1000) / 100)
      : places[data.position - 1]
  // Laps say more than a percentage when there are laps to count.
  const label = state.gp
    ? 'LAP ' + state.gp.lap + '/' + state.gp.laps
    : (state.mode === 'cup' ? 'R' + (state.heat || 1) + ' · ' : '') +
      data.percent +
      '%'
  if (place.textContent !== position) place.textContent = position
  if (progress.textContent !== label) {
    progress.textContent = label
  }
  bar.style.setProperty('--distance', data.percent + '%')
  bar.hidden = false
  el('identity').classList.add('with-standing')
  standing.hidden = false
}
const points = (n: number) => n + (n === 1 ? ' point' : ' points')
export function resetHud() {
  el('identity').classList.remove('with-standing')
  standing.hidden = true
  drift.hidden = true
  el('controller').classList.remove('charging')
  remaining.textContent = ''
  signal.textContent = ''
  signal.hidden = bar.hidden = true
}
export function statusHud(state: Status, connected: boolean) {
  const { phase, seat, finished } = state
  const battle = state.mode === 'battle'
  const cup = state.mode === 'cup'
  const grand = state.cup
  const heat =
    'Race ' + (grand?.race ?? (state.heat || 1)) + ' of ' + (grand?.races ?? 3)
  const controller = el('controller')
  const name = state.driver || drivers[seat].name
  const result = connected && (finished || phase === 'results')
  const spectating = battle && finished && phase === 'race'
  if (lastSeat !== seat) {
    portraitSlot.innerHTML = portrait(seat)
    lastSeat = seat
  }
  const leavingGrid = lastPhase === 'countdown' && state.phase === 'race'
  if ((!leavingGrid && lastEpoch !== state.epoch) || result || !connected) {
    resetHud()
  }
  if (connected && !result && phase === 'race' && state.driving)
    racingStatus(state, state.driving)
  if (state.engine === 'gp' && state.gp && connected && !result) {
    const label = 'LAP ' + state.gp.lap + '/' + state.gp.laps
    if (progress.textContent !== label) progress.textContent = label
    standing.hidden = false
    el('identity').classList.add('with-standing')
  }
  // Between the races of a cup the driver sees where they stand.
  if (connected && !result && phase === 'lobby' && grand?.place) {
    place.textContent = places[grand.place - 1]
    progress.textContent = points(grand.points)
    standing.hidden = false
    el('identity').classList.add('with-standing')
  }
  lastEpoch = state.epoch
  lastPhase = phase
  el('seat').textContent = 'Player ' + (seat + 1)
  el('shape').textContent = symbols[seat]
  el('driverName').textContent = name
  const id = el('identity')
  id.setAttribute(
    'aria-label',
    name + ', Player ' + (seat + 1) + ', ' + drivers[seat].kart,
  )
  controller.style.setProperty('--color', colors[seat])
  controller.dataset.mode = state.mode || 'race'
  controller.classList.toggle('spectating', spectating)
  const event = el('event')
  const title =
    state.mode === 'solo'
      ? 'Single player'
      : state.mode === 'trial'
        ? 'Time trial'
        : battle
          ? 'Balloon battle'
          : cup
            ? (grand?.name ?? 'Cup') + ' · ' + heat
            : ''
  event.textContent = title
  event.hidden = !title
  const course = battle ? '' : state.course || ''
  el('trackName').textContent = course
  el('trackName').hidden = !course
  el('venue').hidden = !(title || course)
  el('brand').hidden = !el('venue').hidden
  el('battle').hidden = !battle || phase === 'results'
  if (battle) lives(state.balloons ?? 3)
  el('outcome').hidden = !result
  el('controls').hidden = result
  const table = result && phase === 'results' && grand?.place ? grand : null
  el('cupCard').hidden = !table
  if (table) {
    el('cupPlace').textContent = places[table.place! - 1]
    el('cupPoints').textContent = points(table.points)
    const move = el('cupMove')
    move.dataset.move = table.moved > 0 ? 'up' : table.moved < 0 ? 'down' : ''
    move.textContent = table.done
      ? table.place === 1
        ? 'Champion!'
        : 'Final place'
      : table.moved > 0
        ? 'Up ' + table.moved
        : table.moved < 0
          ? 'Down ' + -table.moved
          : 'In the cup'
  }
  if (result) {
    el('resultTitle').textContent = spectating
      ? 'Spectator'
      : battle
        ? 'Battle results'
        : cup
          ? heat
          : phase === 'results'
            ? 'Race results'
            : 'Finish'
    el('result').textContent = state.result || state.text
    el('resultHint').textContent =
      phase === 'results'
        ? grand
          ? grand.done
            ? 'Look at the TV!'
            : 'The next race is coming up on the TV'
          : cup && (state.heat || 1) < 3
            ? 'Next race starts with the host'
            : 'Waiting for the host'
        : battle
          ? 'Battle in progress'
          : 'Waiting for other drivers'
  }
}
