import { colors, names, symbols } from '../../packages/contracts'
import {
  HZ,
  LENGTH,
  active,
  ordered,
  pose,
  type Kart,
  type Race,
} from '../../packages/sim'
import { arenaOrder, ARENA, PADS, OBSTACLES } from '../../packages/sim/arena'
import { gpKart, gpProgress, gpSamples, gpSession, gpSpan } from './gp-host'
import './broadcast.css'

// Build the route once per race, including editor tracks. Rotate tall routes
// a quarter-turn so the map keeps a compact, consistent footprint on TV.
function circuitMap() {
  const path = Array.from({ length: 300 }, (_, i) => pose((i * LENGTH) / 300))
  const xs = path.map((p) => p.x),
    zs = path.map((p) => p.z)
  const minX = Math.min(...xs),
    minZ = Math.min(...zs)
  const w = Math.max(...xs) - minX,
    h = Math.max(...zs) - minZ
  const turn = h > w
  const scale = Math.min(140 / Math.max(w, h), 74 / Math.min(w, h))
  function point(p: ReturnType<typeof pose>) {
    const x = (p.x - minX - w / 2) * scale,
      y = (p.z - minZ - h / 2) * scale
    return { x: 90 + (turn ? -y : x), y: 56 + (turn ? x : y) }
  }
  const road =
    'M' +
    path
      .map((p) => {
        const { x, y } = point(p)
        return x.toFixed(1) + ',' + y.toFixed(1)
      })
      .join('L') +
    'Z'
  const finish = point(path[0])
  const rotation = (turn ? 90 : 0) + (path[0].yaw * 180) / Math.PI
  const svg = `
  <path d="${road}" fill="#12264b44" stroke="#101e3d" stroke-width="9" stroke-linejoin="round"/>
  <path d="${road}" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
  <g transform="translate(${finish.x} ${finish.y}) rotate(${rotation})">
    <path fill="#fff" stroke="#101e3d" d="M-8-4h16v8h-16z"/>
    <path fill="#101e3d" d="M-8-4h4v4h4v4h-4v-4h-4zM0-4h4v4h4v4h-4v-4H0z"/>
  </g>`
  return { svg, position: (k: Kart) => point(pose(k.s, k.x)) }
}

function gpMap(race: Race) {
  const samples = gpSamples()
  const path = samples.length
    ? samples.filter((_, i) => i % 2 === 0)
    : [{ x: 0, z: 0, yaw: 0 }]
  const xs = path.map((p) => p.x),
    zs = path.map((p) => p.z)
  const minX = Math.min(...xs),
    minZ = Math.min(...zs)
  const w = Math.max(...xs) - minX || 1,
    h = Math.max(...zs) - minZ || 1
  const turn = h > w
  const scale = Math.min(140 / Math.max(w, h), 74 / Math.min(w, h))
  function point(x0: number, z0: number) {
    const x = (x0 - minX - w / 2) * scale,
      y = (z0 - minZ - h / 2) * scale
    return { x: 90 + (turn ? -y : x), y: 56 + (turn ? x : y) }
  }
  const road =
    'M' +
    path
      .map((p) => {
        const { x, y } = point(p.x, p.z)
        return x.toFixed(1) + ',' + y.toFixed(1)
      })
      .join('L') +
    'Z'
  const finish = point(path[0].x, path[0].z)
  const svg = `
  <path d="${road}" fill="#12264b44" stroke="#101e3d" stroke-width="9" stroke-linejoin="round"/>
  <path d="${road}" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
  <g transform="translate(${finish.x} ${finish.y})">
    <path fill="#fff" stroke="#101e3d" d="M-8-4h16v8h-16z"/>
  </g>`
  return {
    svg,
    position: (k: Kart) => {
      const g = gpKart(race, k.seat)
      return point(g?.x ?? 0, g?.z ?? 0)
    },
  }
}

function arenaMap(arena: NonNullable<Race['arena']>) {
  const scale = Math.min(72 / ARENA.halfX, 48 / ARENA.halfZ)
  const svg = `
  <g transform="translate(90 56) scale(${scale})">
   <rect x="-${ARENA.halfX}" y="-${ARENA.halfZ}" width="${2 * ARENA.halfX}" height="${2 * ARENA.halfZ}" rx="${ARENA.corner}" fill="#081938e0" stroke="#d3f6ff" stroke-width="1.4"/>
   <path d="M0 -${ARENA.halfZ}V${ARENA.halfZ}" stroke="#8aceec66" stroke-dasharray="2 1.5"/>
   <circle r="6" fill="none" stroke="#8aceec66"/>
   ${OBSTACLES.map((o) => `<circle cx="${o.x}" cy="${o.z}" r="${o.r}" fill="#627aa9" stroke="#a1c7f9" stroke-width=".65"/>`).join('')}
   ${PADS.map((p) => `<path class="tv-pad" transform="translate(${p.x} ${p.z})" d="M0 -2.2L2.2 0 0 2.2 -2.2 0Z" fill="#ffe340" stroke="#fff9b9" stroke-width=".5"/>`).join('')}
  </g>`
  return {
    svg,
    position: (k: Kart) => {
      const driver = arena.drivers[k.seat]
      return { x: 90 + driver.x * scale, y: 56 + driver.z * scale }
    },
  }
}

function setup(race: Race, root: HTMLElement) {
  const map = race.arena
    ? arenaMap(race.arena)
    : race.gp || gpSession()
      ? gpMap(race)
      : circuitMap()
  root.classList.toggle('tv-arena', !!race.arena)
  root.classList.toggle('tv-cpus', !!race.cpu?.length)
  root.innerHTML = `
 <div class="tv-order">
  <div class="tv-header"><strong>LIVE</strong><span>${race.arena ? 'Balloons' : 'Standings'}</span></div>
  <div class="tv-list" style="height:${race.karts.length * 2.45}em">
  ${race.karts
    .map(
      (k) => `<div class="tv-driver" style="--racer:${colors[k.seat]}">
    <b></b><i>${symbols[k.seat]}</i><span></span>${race.cpu?.includes(k.seat) ? '<em>CPU</em>' : '<em hidden></em>'}
    <small>${race.arena ? '<i></i><i></i><i></i><span></span>' : ''}</small>
    <div><div></div></div>
   </div>`,
    )
    .join('')}
  </div>
 </div>
 <div class="tv-lower">
  <div class="tv-feed"><svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 2h12v12H1zM14 6l5-3v10l-5-3z" fill="currentColor"/></svg><span></span></div>
  <div class="tv-story"></div>
 </div>
 <svg class="tv-map" viewBox="0 0 180 112" aria-label="${race.arena ? 'Arena map' : 'Race map'}">
  ${map.svg}
  ${race.karts
    .map(
      (k) => `<g class="tv-dot">
    ${race.arena ? '<circle class="tv-shield" r="7.1" stroke="#7df5ff" stroke-width="1.4" fill="none"/><path d="M0 -10L-3.2 -5H3.2Z" fill="#fff" stroke="#101e3d" stroke-width=".7"/>' : ''}
    <circle r="5.2" fill="#fff" stroke="#101e3d" stroke-width="1.7"/><circle r="3.7" fill="${colors[k.seat]}"/>
  </g>`,
    )
    .join('')}
 </svg>`
  const rows = root.querySelectorAll<HTMLElement>('.tv-driver')
  const dots = root.querySelectorAll<SVGGElement>('.tv-dot')
  const bySeat = new Map(
    race.karts.map((k, i) => {
      const row = rows[i]
      row.querySelector('span')!.textContent = names[k.seat]
      return [
        k.seat,
        {
          row,
          dot: dots[i],
          rank: row.querySelector('b')!,
          result: row.querySelector('small span'),
          balloons: row.querySelectorAll('small i'),
          percent: row.querySelector('small')!,
          bar: row.querySelector<HTMLElement>(':scope > div > div')!,
        },
      ]
    }),
  )
  return {
    root,
    race,
    map,
    bySeat,
    pads: root.querySelectorAll('.tv-pad'),
    previous: new Map<number, number>(),
    update: '',
    updateTick: -Infinity,
    story: root.querySelector<HTMLElement>('.tv-story')!,
    caption: root.querySelector<HTMLElement>('.tv-feed span')!,
    tick: -Infinity,
    ranks: [] as number[],
    passTick: -Infinity,
    passSeat: -1,
    passRank: -1,
  }
}
type Overlay = ReturnType<typeof setup>
let tv: Overlay | undefined

function updateMap(panel: Overlay, drivers: Kart[]) {
  const arena = panel.race.arena
  if (arena) {
    panel.pads.forEach((pad, i) =>
      pad.classList.toggle('tv-empty', arena.pads[i] > 0),
    )
    drivers = drivers.filter((k) => {
      const dot = panel.bySeat.get(k.seat)!.dot
      dot.style.display = k.retired ? 'none' : ''
      dot.classList.toggle('tv-protected', arena.drivers[k.seat].shield > 0)
      return !k.retired
    })
  }
  const points = drivers.map(panel.map.position)
  // Spread clustered dots a few pixels at the grid and during close passes.
  for (let pass = 0; pass < 4; pass++)
    for (let i = 0; i < points.length; i++) {
      const a = points[i]
      for (let j = 0; j < i; j++) {
        const b = points[j],
          dx = a.x - b.x,
          dy = a.y - b.y
        const gap = Math.hypot(dx, dy)
        if (gap >= 11) continue
        const adjust = (11 - gap) / 2
        const x = gap ? (dx * adjust) / gap : 0,
          y = gap ? (dy * adjust) / gap : adjust
        a.x += x
        a.y += y
        b.x -= x
        b.y -= y
      }
    }
  drivers.forEach((k, i) => {
    const { x, y } = points[i]
    const rotation = arena
      ? ` rotate(${Math.round((arena.drivers[k.seat].yaw * 180) / Math.PI)})`
      : ''
    panel.bySeat
      .get(k.seat)!
      .dot.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)})` + rotation,
      )
  })
}

function headline(panel: Overlay, order: Kart[]) {
  const [first, second] = order
  const who = names[first.seat],
    tick = panel.race.tick
  if (first.finish !== null)
    return second?.finish === first.finish ? 'Photo finish!' : who + ' wins!'
  if (tick === 0) return 'On the grid'
  if (tick < 1.6 * HZ) return 'Off the line!'
  const span = panel.race.gp ? gpSpan(panel.race) : LENGTH
  if (span - first.s < 35)
    return who + ' · ' + Math.max(1, Math.ceil(span - first.s)) + ' m to go'
  if (!second || !active(second))
    return who + ' · ' + Math.floor(first.v * 2.237) + ' mph'
  const pass = order.findIndex(
    (k, i) => active(k) && panel.ranks.indexOf(k.seat) > i,
  )
  if (pass === 0 || (pass > 0 && tick - panel.passTick > HZ * 1.9)) {
    panel.passTick = tick
    panel.passSeat = order[pass].seat
    panel.passRank = pass
  }
  if (
    tick - panel.passTick < 1.9 * HZ &&
    order[panel.passRank]?.seat === panel.passSeat
  ) {
    return (
      names[panel.passSeat] +
      [' takes the lead!', ' moves to 2nd', ' moves to 3rd'][panel.passRank]
    )
  }
  const gap = Math.floor(first.s - second.s)
  return gap < 1 ? 'Neck and neck!' : who + ' leads by ' + gap + ' m'
}

function arenaHeadline(panel: Overlay, order: Kart[]) {
  const { tick, arena, done } = panel.race
  if (!arena) return ''
  if (done) {
    if (!arena.winners.length) return 'No winner'
    return arena.winners.length === 1
      ? names[arena.winners[0]] + ' wins!'
      : 'Draw!'
  }
  const alive = order.filter((k) => !k.retired)
  const changed = order.filter((k) => {
    const driver = arena.drivers[k.seat]
    const previous = panel.previous.get(k.seat)
    panel.previous.set(k.seat, driver.balloons)
    return (
      !driver.withdrawn && previous !== undefined && previous > driver.balloons
    )
  })
  if (changed.length) {
    const seat = changed[0].seat
    const lives = arena.drivers[seat].balloons
    panel.update =
      changed.length > 1
        ? 'Multiple balloons popped!'
        : names[seat] +
          (lives === 0
            ? ' is out!'
            : lives === 1
              ? ' has one balloon left!'
              : ' lost a balloon!')
    panel.updateTick = tick
  }
  if (tick - panel.updateTick < 2 * HZ) return panel.update
  if (tick < 2 * HZ) return 'Protect your balloons!'
  if (alive.length === 2) return 'Final two!'
  const leader = alive[0]
  if (
    alive.length > 1 &&
    arena.drivers[leader.seat].balloons > arena.drivers[alive[1].seat].balloons
  )
    return names[leader.seat] + ' leads!'
  return alive.length + ' drivers left'
}

function label(el: Element, value: string) {
  if (el.textContent !== value) el.textContent = value
}

export function broadcastHUD(race: Race, caption: string) {
  if (!race.karts.length) return
  const root = document.getElementById('broadcast')
  if (!root) return
  if (!tv || tv.race !== race || tv.root !== root || race.tick < tv.tick)
    tv = setup(race, root)
  const panel = tv
  label(panel.caption, caption)
  // Keep DOM work below 20 Hz. Camera movement stays at the render rate.
  if (race.tick - panel.tick < HZ / 20 && !race.done) return
  panel.tick = race.tick
  const arena = race.arena
  const order = arena ? arenaOrder(race) : ordered(race)
  label(
    panel.story,
    arena ? arenaHeadline(panel, order) : headline(panel, order),
  )
  order.forEach((k, i) => {
    const { row, rank, percent, bar, balloons, result } = panel.bySeat.get(
      k.seat,
    )!
    if (panel.ranks[i] !== k.seat) {
      row.style.transform = `translateY(${100 * i}%)`
    }
    if (arena) {
      const driver = arena.drivers[k.seat]
      const remaining = driver.balloons
      const place =
        order.findIndex((o) => arena.drivers[o.seat].balloons === remaining) + 1
      row.classList.toggle('tv-first', place === 1 && !k.retired)
      row.classList.toggle('tv-out', k.retired)
      label(rank, k.retired ? '–' : String(place))
      const status = driver.withdrawn ? 'LEFT' : k.retired ? 'OUT' : ''
      label(result!, status)
      percent.setAttribute('aria-label', status || remaining + ' balloons')
      balloons.forEach((balloon, n) =>
        balloon.classList.toggle('tv-lost', n >= remaining),
      )
      return
    }
    row.classList.toggle('tv-first', i === 0)
    label(rank, String(i + 1))
    const ratio = panel.race.gp
      ? gpProgress(panel.race, k.seat)
      : Math.max(0, Math.min(k.s / LENGTH, 1))
    label(
      percent,
      k.retired
        ? 'OUT'
        : k.finish !== null
          ? 'FIN'
          : Math.floor(100 * ratio) + '%',
    )
    bar.style.transform = 'scaleX(' + ratio.toFixed(3) + ')'
  })
  panel.ranks = order.map((k) => k.seat)
  updateMap(panel, race.karts)
}
