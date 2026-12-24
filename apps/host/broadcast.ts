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
import {
  arenaOf,
  battleOrder,
  battlePlace,
  START_BALLOONS,
} from '../../packages/battle'
import { balloonColors, balloonRow } from './battle-hud'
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

/** A whole arena from above. The globes of one stand side by side. */
function arenaMap(race: Race) {
  const def = arenaOf(race.battle!.arena)
  const left = Math.min(...def.rooms.map((m) => m.x - m.hx))
  const right = Math.max(...def.rooms.map((m) => m.x + m.hx))
  const deep = Math.max(...def.rooms.map((m) => m.hz))
  // Four in a row would be tiny, so they stand two by two.
  const many = def.rooms.length > 2
  const { hx } = def.rooms[0]
  const shift = (i: number) =>
    many
      ? {
          x: (i % 2 ? 1.06 : -1.06) * hx - def.rooms[i].x,
          z: (i > 1 ? 1.06 : -1.06) * hx,
        }
      : { x: -(left + right) / 2, z: 0 }
  const scale = many
    ? 52 / (2.1 * hx)
    : Math.min(84 / ((right - left) / 2), 52 / deep)
  const rooms = def.rooms
    .map((m, i) => {
      const at = shift(i)
      const rim = m.r
        ? `<circle cx="${m.x}" cy="${m.z}" r="${m.r}"/>`
        : `<rect x="${m.x - m.hx}" y="${m.z - m.hz}" width="${2 * m.hx}" height="${2 * m.hz}" rx="${m.corner}"/>`
      const walls = def.blocks
        .filter(
          (b) =>
            b.y0 < 1.5 &&
            b.y1 > 0.6 &&
            b.y2 === undefined &&
            !b.slide &&
            Math.abs(b.x - m.x) < m.hx,
        )
        .map((b) =>
          b.r
            ? `<circle cx="${b.x.toFixed(1)}" cy="${b.z.toFixed(1)}" r="${b.r}"/>`
            : `<rect x="${-b.hx}" y="${-b.hz}" width="${2 * b.hx}" height="${2 * b.hz}" transform="translate(${b.x.toFixed(1)} ${b.z.toFixed(1)}) rotate(${((b.yaw * 180) / Math.PI).toFixed(0)})"/>`,
        )
        .join('')
      return `<g transform="translate(${at.x} ${at.z})"><g fill="#081938e0" stroke="#d3f6ff" stroke-width="1.2">${rim}</g><g fill="#627aa9">${walls}</g></g>`
    })
    .join('')
  return {
    svg: `<g transform="translate(90 56) scale(${scale.toFixed(3)})">${rooms}</g>`,
    position: (k: Kart) => {
      const g = gpKart(race, k.seat)
      const at = shift(race.battle!.drivers[k.seat].room)
      return {
        x: 90 + ((g?.x ?? 0) + at.x) * scale,
        y: 56 + ((g?.z ?? 0) + at.z) * scale,
      }
    },
  }
}

function setup(race: Race, root: HTMLElement) {
  const map = race.battle
    ? arenaMap(race)
    : race.gp || gpSession()
      ? gpMap(race)
      : circuitMap()
  root.classList.toggle('tv-arena', !!race.battle)
  root.classList.toggle('tv-cpus', !!race.cpu?.length)
  root.innerHTML = `
 <div class="tv-order">
  <div class="tv-header"><strong>LIVE</strong><span>${race.battle ? 'Balloons' : 'Standings'}</span></div>
  <div class="tv-list" style="height:${race.karts.length * 2.45}em">
  ${race.karts
    .map(
      (k) => `<div class="tv-driver" style="--racer:${colors[k.seat]}">
    <b></b><i>${symbols[k.seat]}</i><span></span>${race.cpu?.includes(k.seat) ? '<em>CPU</em>' : '<em hidden></em>'}
    <small>${race.battle ? '<b class="tv-balloons"></b><span></span>' : ''}</small>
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
 <svg class="tv-map" viewBox="0 0 180 112" aria-label="${race.battle ? 'Arena map' : 'Race map'}">
  ${map.svg}
  ${race.karts
    .map(
      (k) => `<g class="tv-dot">
    ${race.battle ? '<path d="M0 -10L-3.2 -5H3.2Z" fill="#fff" stroke="#101e3d" stroke-width=".7"/>' : ''}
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
          balloons: row.querySelector<HTMLElement>('.tv-balloons'),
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
  const { battle } = panel.race
  if (battle)
    drivers = drivers.filter((k) => {
      const dot = panel.bySeat.get(k.seat)!.dot
      dot.style.display = k.retired ? 'none' : ''
      return !k.retired
    })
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
    const rotation = battle
      ? ` rotate(${Math.round(((gpKart(panel.race, k.seat)?.yaw ?? 0) * 180) / Math.PI)})`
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

function battleHeadline(panel: Overlay, order: Kart[]) {
  const { tick, battle } = panel.race
  if (!battle) return ''
  const { winners, drivers, sudden } = battle
  if (winners.length)
    return winners.length === 1 ? names[winners[0]] + ' wins!' : 'Draw!'
  const alive = order.filter((k) => !k.retired)
  const hit = battle.hits.at(-1)
  if (hit && tick - hit.tick < 2 * HZ) {
    const left = drivers[hit.seat].balloons
    const who = names[hit.seat]
    if (!left) return who + ' is out!'
    if (hit.by >= 0 && hit.by !== hit.seat)
      return names[hit.by] + ' popped ' + who + '!'
    return who + (left === 1 ? ' has one balloon left!' : ' lost a balloon!')
  }
  if (sudden >= 0) return 'Sudden death!'
  if (battle.clock < 2 * HZ) return 'Protect your balloons!'
  if (alive.length === 2) return 'Final two!'
  const [first, second] = alive.map((k) => drivers[k.seat])
  if (second && first.balloons > second.balloons)
    return names[first.seat] + ' leads!'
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
  const { battle } = race
  const order = battle ? battleOrder(race) : ordered(race)
  label(
    panel.story,
    battle ? battleHeadline(panel, order) : headline(panel, order),
  )
  order.forEach((k, i) => {
    const { row, rank, percent, bar, balloons, result } = panel.bySeat.get(
      k.seat,
    )!
    if (panel.ranks[i] !== k.seat) {
      row.style.transform = `translateY(${100 * i}%)`
    }
    if (battle) {
      const driver = battle.drivers[k.seat]
      const place = battlePlace(race, k.seat)
      row.classList.toggle('tv-first', place === 1 && !k.retired)
      row.classList.toggle('tv-out', k.retired)
      label(rank, k.retired ? '–' : String(place))
      const status = driver.gone ? 'LEFT' : k.retired ? 'OUT' : ''
      label(result!, status)
      const n = race.gp!.flow === 'countdown' ? START_BALLOONS : driver.balloons
      percent.setAttribute('aria-label', status || n + ' balloons')
      if (balloons && balloons.dataset.n !== String(n)) {
        balloons.dataset.n = String(n)
        balloons.innerHTML = balloonRow(n, balloonColors(race)[k.seat])
      }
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
