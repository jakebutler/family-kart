import type { GpItemId } from '../gp/types'

export const GP_ITEM_NAME: Record<string, string> = {
  acorn: 'Acorn',
  peel: 'Peel',
  bouncer: 'Shell',
  seeker: 'Seeker',
  mushroom: 'Mushroom',
  star: 'Star',
  bolt: 'Bolt',
  jay: 'Jay',
  salmon: 'Salmon',
  pie: 'Pie',
  triplePeel: 'Triple Peels',
  tripleBouncer: 'Triple Shells',
  tripleSeeker: 'Triple Seekers',
  tripleMushroom: 'Triple Mushrooms',
  bubble: 'Bubble',
  horn: 'Horn',
  bill: 'Bill',
  fake: 'Fake Box',
}

export const GP_ROULETTE: readonly GpItemId[] = [
  'acorn',
  'peel',
  'bouncer',
  'seeker',
  'mushroom',
  'tripleMushroom',
  'bubble',
  'horn',
  'star',
  'bolt',
  'jay',
  'salmon',
  'pie',
]

const TRAIL = new Set([
  'peel',
  'bouncer',
  'seeker',
  'triplePeel',
  'tripleBouncer',
  'tripleSeeker',
])

const BACK = new Set([
  'bouncer',
  'seeker',
  'pie',
  'tripleBouncer',
  'tripleSeeker',
])

export function gpItemName(id: string | null | undefined) {
  if (!id) return ''
  return GP_ITEM_NAME[id] ?? id
}

export function gpItemTrail(id: string | null | undefined) {
  return !!id && TRAIL.has(id)
}

export function gpItemBack(id: string | null | undefined) {
  return !!id && BACK.has(id)
}

export function gpItemPips(id: string | null | undefined, count: number) {
  if (count > 1) return count
  if (id && id.startsWith('triple')) return 3
  return 0
}

export function gpItemHint(
  id: string | null | undefined,
  pad = false,
  rolling = false,
) {
  if (rolling) return pad ? 'Tap ITEM to stop' : 'X to stop'
  if (!id) return ''
  if (gpItemTrail(id))
    return pad ? 'Tap ITEM\nhold to drag' : 'X to use\nhold X to drag behind'
  if (gpItemBack(id))
    return pad ? 'Tap ITEM\nBRAKE + ITEM back' : 'X to use\nhold ↓ + X back'
  return pad ? 'Tap ITEM to use' : 'X to use'
}

export function gpItemTeach(id: string | null | undefined, pad = false) {
  const name = gpItemName(id)
  if (!id || !name) return ''
  if (gpItemTrail(id))
    return pad
      ? 'Got a ' + name + '! Tap ITEM to use it — hold ITEM to drag it behind'
      : 'Got a ' +
          name +
          '! Press X to use it — hold X to drag it behind' +
          (gpItemBack(id) ? ', or hold ↓ + X to throw backwards' : '')
  if (gpItemBack(id))
    return pad
      ? 'Got a ' +
          name +
          '! Tap ITEM to throw it — hold BRAKE + ITEM to throw backwards'
      : 'Got a ' +
          name +
          '! Press X to throw it — hold ↓ + X to throw backwards'
  if (id === 'acorn')
    return pad
      ? 'Got an Acorn! Tap ITEM for +2 coins'
      : 'Got an Acorn! Press X for +2 coins'
  if (id === 'bubble')
    return pad
      ? 'Got a Bubble! Tap ITEM — it blocks the next hit'
      : 'Got a Bubble! Press X — it blocks the next hit'
  if (id === 'horn')
    return pad
      ? 'Got a Horn! Tap ITEM to blast shells and karts away'
      : 'Got a Horn! Press X to blast shells and karts away'
  if (id === 'tripleMushroom')
    return pad
      ? 'Got 3 Mushrooms! Tap ITEM for each boost'
      : 'Got 3 Mushrooms! Press X for each boost'
  if (id === 'mushroom')
    return pad
      ? 'Got a Mushroom! Tap ITEM to boost'
      : 'Got a Mushroom! Press X to boost'
  if (id === 'star')
    return pad
      ? 'Got a Star! Tap ITEM to become invincible'
      : 'Got a Star! Press X to become invincible'
  if (id === 'bolt')
    return pad
      ? 'Got a Bolt! Tap ITEM to shrink the others'
      : 'Got a Bolt! Press X to shrink the others'
  if (id === 'jay')
    return pad
      ? 'Got a Jay! Tap ITEM to send it after 1st place'
      : 'Got a Jay! Press X to send it after 1st place'
  if (id === 'salmon')
    return pad
      ? 'Got a Salmon! Tap ITEM to leap ahead'
      : 'Got a Salmon! Press X to leap ahead'
  return pad
    ? 'Got a ' + name + '! Tap ITEM to use it'
    : 'Got a ' + name + '! Press X to use it'
}

function svg(body: string) {
  return (
    '<svg class="gp-ico" viewBox="0 0 32 32" aria-hidden="true">' +
    body +
    '</svg>'
  )
}

const ICON: Record<string, string> = {
  acorn: svg(
    '<ellipse cx="16" cy="20" rx="8" ry="9" fill="#c9842a"/><path fill="#8a4b12" d="M8 14c2-6 14-6 16 0-3 2-13 2-16 0z"/><rect x="14.5" y="5" width="3" height="6" rx="1.2" fill="#6a3a10"/>',
  ),
  peel: svg(
    '<path fill="#ffe14a" d="M7 20c1-9 8-15 18-16-2 4-2 8 1 12 2 3 1 8-3 10-6 3-14 1-16-6z"/><path fill="#f0c020" d="M10 21c3 3 9 4 13 1"/><path fill="#6a8a18" d="M24 5c1 1 2 3 1 4-2-1-3-2-1-4z"/>',
  ),
  bouncer: svg(
    '<ellipse cx="16" cy="17" rx="12" ry="10" fill="#2fbf4a" stroke="#146b28" stroke-width="1.4"/><ellipse cx="16" cy="18" rx="7.2" ry="5.6" fill="#187a32"/><circle cx="12.2" cy="16.2" r="1.8" fill="#f4fff4"/><circle cx="19.8" cy="16.2" r="1.8" fill="#f4fff4"/><path fill="#24963c" d="M7 12c2.4-5.4 15.6-5.4 18 0-4.2-2.2-13.8-2.2-18 0z"/>',
  ),
  seeker: svg(
    '<ellipse cx="16" cy="17" rx="12" ry="10" fill="#ef3b3b" stroke="#8e1414" stroke-width="1.4"/><ellipse cx="16" cy="18" rx="7.2" ry="5.6" fill="#a11818"/><circle cx="12.2" cy="16.2" r="1.8" fill="#fff4f4"/><circle cx="19.8" cy="16.2" r="1.8" fill="#fff4f4"/><path fill="#d42828" d="M7 12c2.4-5.4 15.6-5.4 18 0-4.2-2.2-13.8-2.2-18 0z"/>',
  ),
  mushroom: svg(
    '<path fill="#f4f0e4" d="M12 18h8v8h-8z"/><ellipse cx="16" cy="15" rx="11" ry="8" fill="#ef3b3b"/><circle cx="11" cy="14" r="2.2" fill="#fff"/><circle cx="18" cy="12" r="2.6" fill="#fff"/><circle cx="21" cy="16" r="1.8" fill="#fff"/>',
  ),
  star: svg(
    '<path fill="#ffdc35" stroke="#c49210" stroke-width="1.2" d="M16 3.5 19.2 12l9 .4-7 5.6 2.4 8.6L16 21.8 8.4 26.6 10.8 18 3.8 12.4l9-.4z"/>',
  ),
  bolt: svg(
    '<path fill="#ffe14a" stroke="#c49210" stroke-width="1" d="M18 2 8 18h7l-2 12 12-18h-7z"/>',
  ),
  jay: svg(
    '<ellipse cx="16" cy="18" rx="10" ry="8" fill="#2f6dff"/><path fill="#1a3fad" d="M8 16c2-8 14-8 16 0-3 2-13 2-16 0z"/><circle cx="20" cy="16" r="1.7" fill="#fff"/><path fill="#ffcf33" d="M25 17h5l-5 2z"/><path fill="#1a3fad" d="M7 20c-3 1-4 4-2 5 2-3 3-4 5-4z"/>',
  ),
  salmon: svg(
    '<path fill="#ff8a4a" d="M4 16c4-7 14-9 22-5 2 1 3 3 3 5s-1 4-3 5c-8 4-18 2-22-5z"/><path fill="#ffd0b0" d="M8 16c3-3 8-4 13-2"/><circle cx="23" cy="15" r="1.3" fill="#1a2030"/><path fill="#e86a30" d="M4 16 1 12v8z"/>',
  ),
  pie: svg(
    '<path fill="#f0c27a" d="M5 22 16 6l11 16z"/><path fill="#c43b6e" d="M8 20h16l-2 4H10z"/><circle cx="16" cy="16" r="1.5" fill="#fff3c4"/><circle cx="13" cy="18" r="1.2" fill="#fff3c4"/><circle cx="19" cy="18" r="1.2" fill="#fff3c4"/>',
  ),
  bubble: svg(
    '<circle cx="16" cy="16" r="11" fill="#7ad7ff" opacity=".85"/><circle cx="12" cy="12" r="3" fill="#fff" opacity=".7"/>',
  ),
  horn: svg(
    '<path fill="#ffcf33" d="M6 13h8l10-6v18L14 19H6z"/><rect x="4" y="13" width="4" height="6" rx="1" fill="#c49210"/>',
  ),
  bill: svg(
    '<ellipse cx="16" cy="16" rx="12" ry="7" fill="#f4f0e4"/><circle cx="22" cy="15" r="1.5" fill="#1a2030"/><path fill="#ef3b3b" d="M4 16h6"/>',
  ),
  fake: svg(
    '<rect x="6" y="6" width="20" height="20" rx="3" fill="#6a4a22"/><text x="16" y="21" text-anchor="middle" font-size="14" fill="#ffdc35">?</text>',
  ),
}

ICON.triplePeel = ICON.peel
ICON.tripleBouncer = ICON.bouncer
ICON.tripleSeeker = ICON.seeker
ICON.tripleMushroom = ICON.mushroom

export function gpItemSvg(id: string | null | undefined) {
  if (!id) return ''
  return ICON[id] ?? ICON.fake
}

export function gpCoinSvg() {
  return svg(
    '<circle cx="16" cy="16" r="12" fill="#f0b429" stroke="#c48410" stroke-width="2"/><circle cx="16" cy="16" r="8" fill="#ffdc35"/><path fill="#c48410" d="M16 9.5 17.6 14h4.6l-3.7 2.8 1.4 4.5L16 18.6l-3.9 2.7 1.4-4.5L9.8 14h4.6z"/>',
  )
}

export function gpEmptyItemSvg() {
  return svg(
    '<rect x="5" y="5" width="22" height="22" rx="4" fill="none" stroke="#ffffff66" stroke-width="2"/><text x="16" y="22" text-anchor="middle" font-size="14" fill="#ffffff88">?</text>',
  )
}
