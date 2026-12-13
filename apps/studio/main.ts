import './style.css'
import { rosemaryProject } from '../../packages/routes/rosemary'
import { francisco } from '../../packages/routes/francisco'
import { lindsay } from '../../packages/routes/lindsay'
import { segundo } from '../../packages/routes/segundo'
import { snoqualmie } from '../../packages/routes/snoqualmie'
import { longbeach } from '../../packages/routes/longbeach'
import { placeSearch } from './places'
import {
  at,
  buildRoute,
  distance,
  editRace,
  exportRace,
  emptyProject,
  HAZARDS,
  importLine,
  LANDMARKS,
  nearest,
  parseProject,
  parseRaceRoute,
  PROJECT_KEY,
  RACE_KEY,
  sampleProject,
  toLocation,
  type Project,
  type Point,
} from '../../packages/routes'

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T
const input = (id: string) => $<HTMLInputElement>(id)
const button = (id: string) => $<HTMLButtonElement>(id)
const canvas = document.getElementById('canvas') as unknown as SVGSVGElement
const icons: Record<string, string> = {
  park: 'M3 20H21M6 20V14M4 10H17V14H4ZM15 14V20M19 5V12M17 5Q19 1 21 5Q23 9 19 9Q15 9 17 5',
  tree: 'M12 2L5 11H8L3 17H10V22H14V17H21L16 11H19Z',
  sign: 'M12 3V21M4 5H17L21 9L17 13H4Z',
  school: 'M3 21H21M3 10H21L12 3ZM6 13V18M12 13V18M18 13V18',
  puddle: 'M12 2Q4 11 5 15Q6 21 12 21Q18 21 19 15Q20 11 12 2M9 15Q9 17 12 17',
  traffic:
    'M3 16V9L6 4H18L21 9V16H3ZM3 9H21M7 12H8M16 12H17M5 16V20H8V16M16 16V20H19V16',
  sprinkler:
    'M3 21H21M9 21V16H15V21M12 12V9M5 7Q8 4 10 8M19 7Q16 4 14 8M2 11V13M22 11V13',
  sand: 'M3 5H21M3 19H21M5 5L10 12L5 19M19 5L14 12L19 19',
  ball: 'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M12 7L7 11L9 16H15L17 11ZM12 7V3M7 11L3 10M9 16L7 19M15 16L17 19M17 11L21 10',
  barrier: 'M5 15V21M19 15V21M2 6H22V15H2ZM3 14L9 6M10 14L16 6M17 14L21 9',
  plus: 'M12 4V20M4 12H20',
  minus: 'M4 12H20',
  fit: 'M9 4H4V9M15 4H20V9M9 20H4V15M15 20H20V15',
  undo: 'M9 5 4 10 9 15M5 10H14Q20 10 20 16V19',
  redo: 'M15 5 20 10 15 15M19 10H10Q4 10 4 16V19',
  house: 'M2 11L12 3L22 11M5 9V21H10V14H14V21H19V9',
  hazard: 'M12 3 22 21H2Z M12 10V14M12 17V17.1',
  route: 'M4 18L9 6L15 18L20 6M2 18H6M18 6H22',
  move: 'M3 12H21M12 3V21M6 9L3 12L6 15M18 9L21 12L18 15M9 6L12 3L15 6M9 18L12 21L15 18',
  reverse: 'M3 8H21L16 3M21 16H3L8 21',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
  folder: 'M3 19V5H9L12 8H21V19ZM3 11H21',
  save: 'M3 3H17L21 7V21H3ZM7 3V9H16V3M7 21V14H17V21',
  download: 'M12 3V15M6 10L12 16L18 10M3 16V21H21V16',
  play: 'M7 4L20 12L7 20Z',
}
const icon = (key: string) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  icons[key] +
  '"/></svg>'
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]!,
  )
const round = (x: number) => Math.round(x * 10) / 10
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
document
  .querySelectorAll<HTMLElement>('[data-icon]')
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon!)))
type Layer = 'vertices' | 'landmarks' | 'hazards'
type Mode = 'pan' | 'draw' | 'landmarks' | 'hazards'
type Pick = { layer: Layer; index: number }
let mode: Mode = 'pan',
  pick: Pick | null = null,
  preview = false
let project = sampleProject()
let cleanDraft = JSON.stringify(project)
const circuits = $<HTMLSelectElement>('circuits')
const presets: Record<string, Project> = {
  rosemary: rosemaryProject(),
  francisco,
  lindsay,
  segundo,
  snoqualmie,
  longbeach,
}
for (const [key, preset] of Object.entries(presets))
  circuits.add(new Option(preset.name, key))
const gridOnly = () => project.center.lat === 0 && project.center.lon === 0
const clearSearch = placeSearch((center) => {
  input('lat').value = String(center.lat)
  input('lon').value = String(center.lon)
  button('move').focus()
})
let externalMaps = false
// The authenticated remote relay keeps a same-origin policy. All editor
// operations and private imports remain available without either map service.
function mapControls() {
  $('geocoder').hidden = !externalMaps
  $('mapLayer').hidden = $('mapPrivacy').hidden = !externalMaps || gridOnly()
  $('gridNote').textContent = !externalMaps
    ? 'Offline grid. Map coordinates stay on this device.'
    : gridOnly()
      ? 'Local grid. Set a map position to enable street tiles.'
      : ''
}
fetch('/config')
  .then((r) => r.json())
  .then((settings) => {
    externalMaps = settings.remote === false
    mapControls()
  })
  .catch(() => mapControls())
let statusTimer = 0
function notice(text: string) {
  clearTimeout(statusTimer)
  $('notice').textContent = text
  $('notice').hidden = false
  statusTimer = window.setTimeout(() => ($('notice').hidden = true), 4400)
}
try {
  const saved = localStorage.getItem(PROJECT_KEY)
  if (saved) project = parseProject(JSON.parse(saved))
} catch {
  notice('Local draft unavailable. Open a saved project to continue.')
}
let result = buildRoute(project)
let view: Point = { x: 0, z: 0 },
  zoom = 2,
  w = 0,
  h = 0
let undo: Project[] = [],
  redo: Project[] = []
let drag: null | {
  id: number
  from: Point
  baseline: Point
  prior: Project
  pan: boolean
  moved: boolean
} = null
const toScreen = (p: Point) => ({
  x: w / 2 + (p.x - view.x) * zoom,
  z: h / 2 + (p.z - view.z) * zoom,
})
const world = (p: Point) => ({
  x: view.x + (p.x - w / 2) / zoom,
  z: view.z + (p.z - h / 2) / zoom,
})
const cursor = (e: PointerEvent | WheelEvent) => {
  const r = canvas.getBoundingClientRect()
  return { x: e.clientX - r.left, z: e.clientY - r.top }
}
function fit() {
  const all = [...project.vertices, ...project.landmarks, ...project.hazards]
  if (!all.length) {
    view = { x: 0, z: 0 }
    zoom = 2
    draw()
    return
  }
  const left = Math.min(...all.map((p) => p.x)),
    right = Math.max(...all.map((p) => p.x))
  const top = Math.min(...all.map((p) => p.z)),
    bottom = Math.max(...all.map((p) => p.z))
  zoom = clamp(
    Math.min(
      (w - (w < 520 ? 60 : 130)) / (right - left + 35),
      (h - 170) / (bottom - top + 30),
    ),
    0.07,
    10,
  )
  view = { x: (left + right) / 2, z: (top + bottom) / 2 + 10 / zoom }
  draw()
}
function changeZoom(scale: number, p: Point = { x: w / 2, z: h / 2 }) {
  const prev = world(p)
  zoom = clamp(zoom * scale, 0.055, 12)
  const next = world(p)
  view = { x: view.x + prev.x - next.x, z: view.z + prev.z - next.z }
  draw()
}
function commit(before: Project) {
  undo.push(before)
  if (undo.length > 80) undo.shift()
  redo = []
  refresh()
}
function mutate(fn: () => void) {
  const before = structuredClone(project)
  fn()
  commit(before)
}
function refresh() {
  result = buildRoute(project)
  try {
    localStorage.setItem(PROJECT_KEY, JSON.stringify(project))
    $('autosave').textContent = 'Draft saved on this device'
  } catch {
    $('autosave').textContent = 'Browser storage unavailable · use Save'
  }
  button('undo').disabled = !undo.length
  button('redo').disabled = !redo.length
  button('reverse').disabled = project.vertices.length < 3
  input('name').value = project.name
  input('lat').value = gridOnly() ? '' : String(project.center.lat)
  input('lon').value = gridOnly() ? '' : String(project.center.lon)
  mapControls()
  input('smooth').value = String(Math.round(project.smooth * 100))
  $('smoothValue').textContent = input('smooth').value + '%'
  inspector()
  draw()
}
function unselect() {
  pick = null
  drag = null
  preview = false
}
function history(back: boolean) {
  const old = (back ? undo : redo).pop()
  if (!old) return
  if (
    old.center.lat !== project.center.lat ||
    old.center.lon !== project.center.lon
  )
    input('online').checked = false
  ;(back ? redo : undo).push(project)
  project = old
  unselect()
  refresh()
}
const marker = (k: Pick) => project[k.layer][k.index]
const selected = (l: Layer, i: number) => pick?.layer === l && pick.index === i
function remove() {
  if (!pick) return
  mutate(() => {
    project[pick!.layer].splice(pick!.index, 1)
    pick = null
  })
}
function inspector() {
  const box = $('inspector')
  const tip = $('tip')
  document
    .querySelectorAll<HTMLElement>('[data-mode]')
    .forEach((b) =>
      b.setAttribute(
        'aria-pressed',
        String(b.dataset.mode === mode && !preview),
      ),
    )
  button('preview').innerHTML =
    '<span data-icon>' +
    icon('eye') +
    '</span>' +
    (preview ? 'Edit road' : 'Preview')
  const tips: Record<Mode, string> = {
    pan: 'Drag to pan · Select a pin to edit · Scroll to zoom',
    draw: 'Tap to add a pin · Tap a road edge to insert · First pin is the start',
    landmarks: 'Tap beside the road to place a landmark',
    hazards: 'Tap the road to place a hazard in a lane',
  }
  tip.textContent = preview
    ? 'Race preview · Start at the flag, then pass gates 1, 2 and 3'
    : tips[mode]
  if (!pick) {
    const guidance: Record<Mode, string> = {
      pan: 'Drag a white pin to reshape the circuit. Select Road to draw. The checkered flag marks the start and finish.',
      draw: 'Use New for an empty grid. Select an existing pin to change the start. The last pin connects back to the first.',
      landmarks:
        'Add a park, house, school, tree or sign. Drop it at least 8 meters off the centerline.',
      hazards:
        'Drop a marker on a lane, then choose its effect and label. Keep the starting grid clear.',
    }
    box.innerHTML =
      '<h2>' +
      (preview
        ? 'Race preview'
        : mode === 'pan'
          ? 'Edit your circuit'
          : mode === 'draw'
            ? 'Draw the road'
            : mode === 'landmarks'
              ? 'Place landmarks'
              : 'Place hazards') +
      '</h2><p>' +
      (preview
        ? 'Follow the yellow arrows. Check the route and objects before exporting the race.'
        : guidance[mode]) +
      '</p>'
  } else {
    const item = marker(pick)
    const pin = pick.layer === 'vertices'
    box.innerHTML =
      '<h2>' +
      (pin
        ? pick.index === 0
          ? 'Start / Finish'
          : 'Road pin ' + (pick.index + 1)
        : pick.layer === 'landmarks'
          ? 'Landmark'
          : 'Hazard') +
      '</h2>'
    if ('kind' in item) {
      const types = pick.layer === 'landmarks' ? LANDMARKS : HAZARDS
      box.innerHTML +=
        '<label>Label<input id="caption" maxlength="48" value="' +
        esc(item.name) +
        '"></label><label>Type<select id="kind">' +
        types
          .map(
            (type) =>
              '<option ' +
              (type === item.kind ? 'selected ' : '') +
              'value="' +
              type +
              '">' +
              type[0].toUpperCase() +
              type.slice(1) +
              '</option>',
          )
          .join('') +
        '</select></label>'
    }
    box.innerHTML +=
      '<div class="pair"><label>East · m<input type="number" step=".1" id="east" value="' +
      round(item.x) +
      '"></label><label>South · m<input type="number" step=".1" id="south" value="' +
      round(item.z) +
      '"></label></div><div class="buttons">' +
      (pin && pick.index ? '<button id="start">Set start</button>' : '') +
      '<button id="remove">Delete</button></div>'
    if ('kind' in item) {
      input('caption').onchange = () => {
        const name = input('caption').value.trim()
        if (!name || /[<>\u0000-\u001f]/.test(name)) {
          input('caption').value = item.name
          notice('Choose a plain text label.')
          return
        }
        mutate(() => (item.name = name))
      }
      $('kind').onchange = () =>
        mutate(() => (item.kind = input('kind').value as typeof item.kind))
    }
    for (const [id, key] of [
      ['east', 'x'],
      ['south', 'z'],
    ] as const) {
      input(id).onchange = () => {
        const n = input(id).valueAsNumber
        if (Number.isFinite(n) && Math.abs(n) <= 20000)
          mutate(() => (item[key] = n))
        else input(id).value = String(round(item[key]))
      }
    }
    button('remove').onclick = remove
    if (pin && pick.index)
      button('start').onclick = () =>
        mutate(() => {
          project.vertices.push(...project.vertices.splice(0, pick!.index))
          pick!.index = 0
        })
  }
  const tray = $('objects')
  tray.replaceChildren()
  for (const layer of ['landmarks', 'hazards'] as const)
    project[layer].forEach((m, i) => {
      const el = document.createElement('button')
      el.classList.toggle('active', selected(layer, i))
      el.innerHTML =
        '<span data-icon>' +
        icon(m.kind) +
        '</span><span>' +
        esc(m.name) +
        '</span>'
      el.onclick = () => {
        preview = false
        pick = { layer, index: i }
        view = { x: m.x, z: m.z }
        inspector()
        draw()
        box.scrollIntoView({ block: 'nearest' })
      }
      tray.append(el)
    })
  $('objCount').textContent = String(tray.children.length)
  if (!tray.children.length)
    tray.innerHTML = '<p>Place landmarks or hazards on the map.</p>'
}
let lastTileKey = '',
  tilesTimer = 0
function tiles() {
  const enabled = externalMaps && !gridOnly() && input('online').checked
  $('credit').hidden = !enabled
  const holder = $('tiles')
  if (!enabled) {
    lastTileKey = ''
    holder.replaceChildren()
    clearTimeout(tilesTimer)
    return
  }
  const c = toLocation(project.center, view),
    lat = (clamp(c.lat, -85, 85) * Math.PI) / 180
  const level = clamp(
    Math.round(
      Math.log2(
        156543.033928 * Math.cos((project.center.lat * Math.PI) / 180) * zoom,
      ),
    ),
    0,
    19,
  )
  const count = 2 ** level
  const size =
    (256 *
      156543.033928 *
      Math.cos((project.center.lat * Math.PI) / 180) *
      zoom) /
    count
  const x = ((c.lon + 180) / 360) * count,
    y = ((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * count
  const sx = x - w / size / 2,
    sy = y - h / size / 2
  const x0 = Math.floor(sx),
    y0 = Math.floor(sy),
    xn = Math.ceil(sx + w / size),
    yn = Math.ceil(sy + h / size)
  const key = [level, x0, y0, xn, yn].join(':')
  if (key !== lastTileKey) {
    lastTileKey = key
    clearTimeout(tilesTimer)
    tilesTimer = window.setTimeout(() => {
      if (!input('online').checked) return
      const used = new Set<string>()
      for (let i = x0; i < xn; i++)
        for (let j = y0; j < yn; j++) {
          if (j < 0 || j >= count) continue
          const id = level + '-' + i + '-' + j
          used.add(id)
          if (holder.querySelector('[data-key="' + id + '"]')) continue
          const image = new Image()
          image.alt = ''
          image.dataset.key = id
          image.dataset.x = String(i)
          image.dataset.y = String(j)
          image.onerror = () => {
            if (!input('online').checked || !image.isConnected) return
            input('online').checked = false
            draw()
            notice('Map unavailable. The offline grid is still active.')
          }
          image.src =
            'https://tile.openstreetmap.org/' +
            level +
            '/' +
            ((i + count) % count) +
            '/' +
            j +
            '.png'
          holder.append(image)
        }
      holder.querySelectorAll('img').forEach((img) => {
        if (!used.has(img.dataset.key!)) img.remove()
      })
      tiles()
    }, 150)
  }
  holder.querySelectorAll('img').forEach((img) => {
    img.style.left = (Number(img.dataset.x) - sx) * size + 'px'
    img.style.top = (Number(img.dataset.y) - sy) * size + 'px'
    img.width = img.height = Math.ceil(size)
  })
}
function draw() {
  const { route, issue } = result
  tiles()
  const center = toLocation(project.center, view)
  $('location').textContent = gridOnly()
    ? 'Local grid'
    : center.lat.toFixed(5) + ', ' + center.lon.toFixed(5)
  const unit =
    [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(
      (n) => zoom * n > 46,
    ) ?? 5000
  $('scale').textContent = unit + ' m'
  $('scale').style.width = unit * zoom + 'px'
  $('length').textContent = route ? Math.round(route.length) + ' m' : '—'
  $('time').textContent = route ? Math.round(route.length / 16) + ' s' : '—'
  $('pins').textContent = String(project.vertices.length)
  $('issue').textContent = issue || 'Closed loop · 3 checkpoints'
  $('issue').classList.toggle('bad', !!issue)
  button('play').disabled =
    button('export').disabled =
    button('preview').disabled =
      !!issue
  const ox = project.vertices[0]?.x || 0,
    oz = project.vertices[0]?.z || 0
  function abs(p: Point) {
    return toScreen({ x: p.x + ox, z: p.z + oz })
  }
  const grid = unit * zoom,
    g = toScreen({ x: 0, z: 0 })
  let svg =
    '<defs><pattern id="grid" x="' +
    g.x +
    '" y="' +
    g.z +
    '" width="' +
    grid +
    '" height="' +
    grid +
    '" patternUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="#dfedf2"/><path d="M0 ' +
    grid +
    'V0H' +
    grid +
    '" stroke="#a3c3d5" stroke-width="1.5" fill="none"/><path d="M0 ' +
    grid / 2 +
    'H' +
    grid +
    'M' +
    grid / 2 +
    ' 0V' +
    grid +
    '" stroke="#cbdee6" fill="none"/><circle r="2" fill="#8fb8ce"/></pattern><pattern id="checks" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#fff"/><path d="M0 0H5V5H0ZM5 5H10V10H5Z" fill="#172444"/></pattern></defs>'
  if (!input('online').checked)
    svg += '<rect width="100%" height="100%" fill="url(#grid)"/>'
  if (!project.vertices.length)
    svg +=
      '<text x="50%" y="45%" text-anchor="middle" font-size="22" fill="#42607b">Place the starting pin</text>'
  const path = route ? route.path.map(abs) : project.vertices.map(toScreen)
  if (path.length > 1) {
    const d =
      path
        .map((p, i) => (i ? 'L' : 'M') + round(p.x) + ' ' + round(p.z))
        .join('') + (route ? 'Z' : '')
    const width = Math.max(8, zoom * 10)
    const paint = (color: string, stroke: number, extra = '') =>
      '<path d="' +
      d +
      '" fill="none" stroke="' +
      color +
      '" stroke-width="' +
      stroke +
      '" stroke-linejoin="round" stroke-linecap="round" ' +
      extra +
      '/>'
    svg +=
      paint('#4f74904a', width + 11, 'transform="translate(0,4)"') +
      paint('#172a46', width + 7) +
      paint('#fff', width + 4) +
      paint(
        issue ? '#e44550' : '#e44943',
        width + 4,
        'stroke-dasharray="1 0" style="stroke-linecap:butt;stroke-dasharray:12 12"',
      ) +
      paint(issue ? '#844b62' : '#33496c', width) +
      paint('#c9dbe9', 1.5, 'stroke-dasharray="5 9"')
  }
  if (route) {
    const count = Math.max(
      4,
      Math.min(36, Math.round((route.length * zoom) / 105)),
    )
    for (let i = 0; i < count; i++) {
      const p = at(route.path, ((i + 0.45) * route.length) / count),
        q = abs(p)
      svg +=
        '<path d="M-7 -6L1 0L-7 6H-1L7 0L-1 -6Z" transform="translate(' +
        q.x +
        ',' +
        q.z +
        ') rotate(' +
        (Math.atan2(p.dz, p.dx) * 180) / Math.PI +
        ')" fill="#ffdc34"/>'
    }
    route.gates.forEach((s, i) => {
      const p = at(route.path, s),
        q = abs(p),
        x = q.x - p.dz * 27,
        z = q.z + p.dx * 27
      svg +=
        '<path d="M' +
        (q.x + p.dz * 14) +
        ' ' +
        (q.z - p.dx * 14) +
        'L' +
        x +
        ' ' +
        z +
        '" stroke="#ffd337" stroke-width="4"/><circle cx="' +
        x +
        '" cy="' +
        z +
        '" r="13" fill="#ffda35" stroke="#0d213e" stroke-width="2.5"/><text x="' +
        x +
        '" y="' +
        (z + 5) +
        '" fill="#10213e" text-anchor="middle" font-size="15">' +
        (i + 1) +
        '</text>'
    })
  }
  if (!preview)
    project.vertices.forEach((pin, i) => {
      const pt = toScreen(pin),
        sel = selected('vertices', i)
      svg +=
        '<circle data-id="vertices:' +
        i +
        '" cx="' +
        pt.x +
        '" cy="' +
        pt.z +
        '" r="' +
        (sel ? 10 : 6) +
        '" stroke="#102342" stroke-width="3" fill="' +
        (sel ? '#ffda35' : '#fff') +
        '"/>'
    })
  if (project.vertices.length) {
    const pt = toScreen(project.vertices[0])
    svg +=
      '<g transform="translate(' +
      pt.x +
      ',' +
      pt.z +
      ')" data-id="vertices:0"><path d="M0 -1V-41" stroke="#102342" stroke-width="4"/><rect x="0" y="-42" width="30" height="20" rx="1" fill="url(#checks)" stroke="#102342" stroke-width="2"/></g>'
  }
  for (const layer of ['landmarks', 'hazards'] as const)
    project[layer].forEach((pin, i) => {
      const hazard = layer === 'hazards',
        sel = selected(layer, i)
      const m = hazard && route ? route.hazards[i] : null
      const pt = m && route ? abs(at(route.path, m.s, m.offset)) : toScreen(pin)
      const showLabel = sel || (zoom > 1.3 && w >= 520)
      const col = hazard
        ? '#cf383d'
        : pin.kind === 'park' || pin.kind === 'tree'
          ? '#057f74'
          : '#215acc'
      const size = sel ? 1.15 : zoom < 1.3 ? 0.72 : 1
      svg +=
        '<g transform="translate(' +
        pt.x +
        ',' +
        pt.z +
        ') scale(' +
        size +
        ')" data-id="' +
        layer +
        ':' +
        i +
        '"><title>' +
        esc(pin.name) +
        '</title><circle r="15" fill="' +
        col +
        '" stroke="' +
        (sel ? '#ffdc34' : '#fff') +
        '" stroke-width="3"/><path d="' +
        icons[pin.kind] +
        '" transform="translate(-9,-9) scale(.75)" stroke="#fff" stroke-width="2.4" fill="none" stroke-linejoin="round" stroke-linecap="round"/><text visibility="' +
        (showLabel ? 'visible' : 'hidden') +
        '" y="' +
        (hazard ? 33 : -22) +
        '" text-anchor="middle" font-size="14" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke" fill="#192d50">' +
        esc(pin.name) +
        '</text></g>'
    })
  canvas.innerHTML = svg
  canvas.style.cursor = preview ? 'grab' : mode === 'pan' ? 'grab' : 'crosshair'
}

function constrain(p: Point) {
  return { x: clamp(p.x, -20000, 20000), z: clamp(p.z, -20000, 20000) }
}
function relative(p: Point) {
  const base = project.vertices[0]
  return { x: p.x - base.x, z: p.z - base.z }
}
function hazardPosition(p: Point) {
  const route = result.route
  if (!route) return p
  const base = project.vertices[0]
  const near = nearest(route.path, relative(p))
  const snap = at(route.path, near.s, clamp(near.offset, -3.25, 3.25))
  return constrain({ x: base.x + snap.x, z: base.z + snap.z })
}
function place(p: Point) {
  if (mode === 'draw') {
    if (project.vertices.length >= 500)
      return notice('This circuit has reached 500 road pins.')
    const route = result.route
    let index = project.vertices.length
    if (route) {
      const near = nearest(route.path, relative(p))
      if (near.distance * zoom <= Math.max(8, 5 * zoom)) {
        const next = project.vertices.findIndex(
          (v, i) => i > 0 && nearest(route.path, relative(v)).s > near.s,
        )
        if (next !== -1) index = next
      }
    }
    mutate(() => {
      pick = { layer: 'vertices', index }
      project.vertices.splice(index, 0, p)
    })
  } else if (mode === 'landmarks') {
    const index = project.landmarks.length
    if (index >= 100) return notice('This circuit has reached 100 landmarks.')
    mutate(() => {
      pick = { layer: 'landmarks', index }
      project.landmarks.push({
        ...p,
        kind: 'house',
        name: 'House ' + (index + 1),
      })
    })
  } else if (mode === 'hazards') {
    const index = project.hazards.length
    if (index >= 50) return notice('This circuit has reached 50 hazards.')
    if (!result.route)
      return notice('Draw a closed road before placing a hazard.')
    mutate(() => {
      pick = { layer: 'hazards', index }
      project.hazards.push({
        ...hazardPosition(p),
        kind: 'puddle',
        name: 'Puddle ' + (index + 1),
      })
    })
  }
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0 || drag) return
  const from = cursor(e)
  const target = (e.target as Element)
    .closest('[data-id]')
    ?.getAttribute('data-id')
  if (target && !preview) {
    const [layer, index] = target.split(':')
    pick = { layer: layer as Layer, index: Number(index) }
  } else {
    pick = null
    if (!preview && mode !== 'pan') {
      place(constrain(world(from)))
      return
    }
  }
  canvas.setPointerCapture(e.pointerId)
  const baseline = pick ? { ...marker(pick) } : { ...view }
  drag = {
    id: e.pointerId,
    from,
    baseline,
    prior: structuredClone(project),
    pan: !pick,
    moved: false,
  }
  inspector()
  draw()
}
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const p = cursor(e),
    d = drag
  if (!d.moved && distance(p, d.from) < 3) return
  d.moved = true
  const dir = d.pan ? -1 : 1
  const pos = constrain({
    x: d.baseline.x + (dir * (p.x - d.from.x)) / zoom,
    z: d.baseline.z + (dir * (p.z - d.from.z)) / zoom,
  })
  if (d.pan) view = pos
  else if (pick) {
    Object.assign(
      marker(pick),
      pick.layer === 'hazards' ? hazardPosition(pos) : pos,
    )
    result = buildRoute(project)
  }
  draw()
}
canvas.onpointerup = (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const done = drag
  drag = null
  if (done.moved && !done.pan) commit(done.prior)
}
canvas.onlostpointercapture = (e) => {
  if (!drag || drag.id !== e.pointerId) return
  if (!drag.pan) project = drag.prior
  drag = null
  refresh()
}
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (!drag)
      changeZoom(
        Math.exp(clamp(-e.deltaY * (e.deltaMode ? 0.03 : 0.0016), -0.35, 0.35)),
        cursor(e),
      )
  },
  { passive: false },
)
for (const el of document.querySelectorAll<HTMLButtonElement>('[data-mode]'))
  el.onclick = () => {
    unselect()
    mode = el.dataset.mode as Mode
    inspector()
    draw()
  }
function openProject(next: Project) {
  if (
    JSON.stringify(project) !== cleanDraft &&
    !confirm(
      'Replace your draft of “' +
        project.name +
        '”? Choose Cancel, then Save to keep a private copy with your edits and map position.',
    )
  )
    return false
  clearSearch()
  cleanDraft = JSON.stringify(next)
  input('online').checked = false
  mutate(() => {
    project = next
    unselect()
    mode = next.vertices.length ? 'pan' : 'draw'
  })
  fit()
  return true
}
circuits.onchange = () => {
  const chosen = presets[circuits.value]
  circuits.value = ''
  if (!chosen) return
  const next = structuredClone(chosen)
  next.center = { lat: 0, lon: 0 }
  openProject(next)
}
button('new').onclick = () =>
  openProject({ ...emptyProject(), center: project.center })
button('sample').onclick = () => openProject(sampleProject())
button('fit').onclick = fit
button('in').onclick = () => changeZoom(1.4)
button('out').onclick = () => changeZoom(1 / 1.4)
button('undo').onclick = () => history(true)
button('redo').onclick = () => history(false)
button('reverse').onclick = () =>
  mutate(() => {
    unselect()
    project.vertices = [
      project.vertices[0],
      ...project.vertices.slice(1).reverse(),
    ]
  })
button('preview').onclick = () => {
  preview = !preview
  pick = null
  inspector()
  fit()
}
input('smooth').oninput = () => {
  $('smoothValue').textContent = input('smooth').value + '%'
  result = buildRoute({
    ...project,
    smooth: input('smooth').valueAsNumber / 100,
  })
  draw()
}
input('smooth').onchange = () =>
  mutate(() => {
    preview = false
    project.smooth = input('smooth').valueAsNumber / 100
  })
input('name').onchange = () => {
  const name = input('name').value.trim()
  if (!name || /[<>\u0000-\u001f]/.test(name)) {
    input('name').value = project.name
    return notice('Choose a plain text name.')
  }
  mutate(() => (project.name = name))
}
$('locate').onsubmit = (e) => {
  e.preventDefault()
  input('online').checked = false
  clearSearch()
  mutate(
    () =>
      (project.center = {
        lat: input('lat').valueAsNumber,
        lon: input('lon').valueAsNumber,
      }),
  )
  view = { x: 0, z: 0 }
  draw()
}
input('online').checked = false
input('online').onchange = draw
window.addEventListener('keydown', (e) => {
  if (
    drag ||
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLSelectElement
  )
    return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    history(!e.shiftKey)
  } else if (e.key === 'Escape') {
    unselect()
    mode = 'pan'
    inspector()
    draw()
  } else if (pick && (e.key === 'Delete' || e.key === 'Backspace')) {
    e.preventDefault()
    remove()
  }
})
function download(data: unknown, suffix: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: 'application/json' }),
  )
  link.download =
    (project.name.replace(/[^a-z0-9_-]+/gi, '-').toLowerCase() || 'circuit') +
    '.' +
    suffix +
    '.json'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
button('save').onclick = () => {
  download(parseProject(project), 'private')
  cleanDraft = JSON.stringify(project)
}
button('load').onclick = () => input('file').click()
input('file').onchange = async () => {
  const file = input('file').files?.[0]
  input('file').value = ''
  if (!file) return
  try {
    if (file.size > 2_000_000)
      throw Error('Choose a project or closed GeoJSON under 2 MB.')
    const raw: unknown = JSON.parse(await file.text())
    const next =
      raw && typeof raw === 'object' && 'path' in raw
        ? { ...editRace(raw), center: { lat: 0, lon: 0 } }
        : raw && typeof raw === 'object' && 'type' in raw
          ? importLine(raw)
          : parseProject(raw)
    if (openProject(next)) notice('Opened on the offline grid.')
  } catch (error) {
    notice(
      error instanceof SyntaxError
        ? 'Could not read this JSON file.'
        : error instanceof Error
          ? error.message
          : 'Unable to open file.',
    )
  }
}
button('export').onclick = () => {
  try {
    download(exportRace(project), 'race')
  } catch (error) {
    notice(
      error instanceof Error
        ? error.message
        : 'Check the route before exporting.',
    )
  }
}
button('play').onclick = () => {
  try {
    const route = parseRaceRoute(result.route)
    localStorage.setItem(RACE_KEY, JSON.stringify(route))
    location.href = '/host/?course=studio'
  } catch {
    notice(
      'Enable browser storage to send to game. Export the race file to keep a copy.',
    )
  }
}
new ResizeObserver(() => {
  const rect = canvas.getBoundingClientRect()
  w = rect.width
  h = rect.height
  fit()
}).observe($('map'))
refresh()
