import { rosemaryProject } from '../../packages/routes/rosemary'
import { francisco } from '../../packages/routes/francisco'
import { lindsay } from '../../packages/routes/lindsay'
import { segundo } from '../../packages/routes/segundo'
import { snoqualmie } from '../../packages/routes/snoqualmie'
import { longbeach } from '../../packages/routes/longbeach'
import type { Point } from '../../packages/routes'
function card(points: Point[], color: string) {
  const xs = points.map((p) => p.x),
    zs = points.map((p) => p.z)
  const left = Math.min(...xs),
    top = Math.min(...zs),
    w = Math.max(...xs) - left,
    h = Math.max(...zs) - top
  const rotate = h > w
  const scale = Math.min(79 / Math.max(w, h), 48 / Math.min(w, h))
  const xy = points.map((p) => {
    const x = p.x - left - w / 2,
      y = p.z - top - h / 2
    return [
      (50 + (rotate ? -y : x) * scale).toFixed(1),
      (32 + (rotate ? x : y) * scale).toFixed(1),
    ]
  })
  const d = 'M' + xy.map(([x, y]) => x + ' ' + y).join('L') + 'Z'
  return (
    '<svg class="loop" viewBox="0 0 100 64" aria-hidden="true" fill="none" stroke-linejoin="round"><path d="' +
    d +
    '" stroke="#071735" stroke-width="10"/><path d="' +
    d +
    '" stroke="' +
    color +
    '" stroke-width="5.2"/><circle cx="' +
    xy[0][0] +
    '" cy="' +
    xy[0][1] +
    '" fill="#fff" stroke="#102349" stroke-width="2.5" r="5.7"/></svg>'
  )
}
const stadium = Array.from({ length: 72 }, (_, i) => {
  const a = ((i - 18) * Math.PI) / 36
  return {
    x: Math.cos(a) * 25.46 + (i < 36 ? 40 : -40),
    z: Math.sin(a) * 25.46,
  }
})
stadium.unshift({ x: 0, z: -25.46 })
export const tracks: Record<string, string> = {
  segundo: card(segundo.vertices, '#75cfff'),
  snoqualmie: card(snoqualmie.vertices, '#c4fd54'),
  longbeach: card(longbeach.vertices, '#ff778c'),
  snow: card(stadium, '#79e4ff'),
  rosemary: card(rosemaryProject().vertices, '#3df5c5'),
  lindsay: card(lindsay.vertices, '#ffa531'),
  francisco: card(francisco.vertices, '#ff95c6'),
  falls: card(snoqualmie.vertices, '#7ad7ff'),
}
const mark = (d: string) =>
  '<svg viewBox="0 0 36 36" class="mark" aria-hidden="true" fill="currentColor">' +
  d +
  '</svg>'
export const marks: Record<string, string> = {
  solo: mark(
    '<circle cx="18" cy="11" r="7"/><path d="M6 32v-3q0-9 12-9t12 9v3Z"/>',
  ),
  trial: mark(
    '<path fill="none" stroke="currentColor" stroke-width="3.5" d="M14 4h8m-4 0v5m0 4v8h6M27 12l4-4"/><circle cx="18" cy="20" r="12" stroke="currentColor" stroke-width="3" fill="none"/>',
  ),
  race: mark(
    '<path d="M5 4h3v28H5zM8 5h8v6H8zM23 5h8v6h-8zM16 11h7v6h-7zM8 17h8v6H8zM23 17h8v6h-8z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M7 5h24v18H7z"/>',
  ),
  cup: mark(
    '<path d="M9 5h18v6q0 9-7 12v5h6v3H10v-3h6v-5q-7-2-7-12Z"/><path fill="none" stroke="currentColor" stroke-width="3" d="M10 9H4q0 11 10 11m12-11h6q0 11-10 11"/>',
  ),
  battle: mark(
    '<path d="M14 5q-3 3-3 8t3 8q-1 3-4 4C1 22 0 5 10 5h4m17 10q-1 8-6 11l2 3h-6l2-3q-1 0-3-2 8-2 8-11h3z"/><ellipse cx="20" cy="11" rx="7" ry="10"/><path d="m20 20 3 4h-6Zm-10 4 2 4H7Z"/>',
  ),
}
