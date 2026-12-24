import { crew, driverOf } from './crew'
import { drivers } from './drivers'

/** Photos of the real models, by look, once somebody has taken them. */
const photos = new Map<number, string>()

const INK = '#102040'
const pair = (s: string) =>
  s + '<g transform="translate(100 0) scale(-1 1)">' + s + '</g>'

type Sketch = {
  fur: string
  muzzle: string
  wide: number
  ears: string
  /** Drawn over the fur, under the eyes. */
  marks?: string
  nose?: 'beak' | 'holes'
}
const beak = (c: string, long: number) =>
  `<path d="M34 66Q50 54 66 66L50 ${70 + long}Z" fill="${c}"/><path d="M38 68H62" stroke-width="2.6"/>`

/** A simple drawing of each driver, for a browser that cannot show 3D. */
const SKETCHES: Record<string, Sketch> = {
  blaze: {
    fur: '#ff8738',
    muzzle: '#fff4d9',
    wide: 24,
    ears: '<path d="M14 51 9 9Q8 1 17 7L42 28" fill="#ff8743"/><path d="m18 36-3-22 16 16" fill="#ffe0ad" stroke-width="0"/>',
    marks: '<path d="M28 64 9 51 14 64 6 64Q23 84 48 88" fill="#ffcc80"/>',
  },
  skye: {
    fur: '#eff9ff',
    muzzle: '#fff4d9',
    wide: 20,
    ears: '<path d="M28 42Q0 5 20 3Q30 1 40 35" fill="#fcfbff"/><path d="M30 32Q16 13 21 9Q25 6 35 33" fill="#ff91b0" stroke="none"/>',
  },
  bruno: {
    fur: '#b96934',
    muzzle: '#fff4d9',
    wide: 22,
    ears: '<circle cx="21" cy="27" r="16" fill="#b85d31"/><circle cx="21" cy="27" r="9" fill="#6e3633" stroke="none"/>',
  },
  moss: {
    fur: '#58e89e',
    muzzle: '#bbff9e',
    wide: 30,
    ears: '<path d="m28 44-24-13 10 29L2 61l24 9" fill="#70f7bf"/><path d="M24 36Q10 24 18 5Q24 17 42 21" fill="#ffd251"/>',
    nose: 'holes',
  },
  otto: {
    fur: '#d29a55',
    muzzle: '#4a3a34',
    wide: 20,
    ears: '<path d="M14 48 10 8Q12 0 22 7L42 28" fill="#4a3a34"/><path d="m19 34-2-18 14 14" fill="#e9b98a" stroke-width="0"/>',
    marks: '<path d="M22 40Q32 34 42 42L38 52Q26 52 22 40" fill="#4a3a34"/>',
  },
  clementine: {
    fur: '#fffaf2',
    muzzle: '#ffb9b0',
    wide: 27,
    ears: '<path d="M22 44Q-2 38 4 30Q16 26 32 36" fill="#4a3a3a"/><path d="M28 26Q14 20 22 6Q28 16 38 20" fill="#f3e3bd"/>',
    marks:
      '<path d="M16 50Q18 34 40 36Q46 54 30 64Q18 62 16 50" fill="#4a3a3a"/>',
    nose: 'holes',
  },
  mochi: {
    fur: '#fffaf2',
    muzzle: '#ffffff',
    wide: 20,
    ears: '<path d="M12 48 14 12Q18 6 24 12L44 28" fill="#fffaf2"/><path d="m18 32 1-14 12 12" fill="#ff8f9c" stroke-width="0"/>',
    marks: '<circle cx="24" cy="68" r="5" fill="#ff9db0" stroke="none"/>',
  },
  jojo: {
    fur: '#7a4e2e',
    muzzle: '#fffaf2',
    wide: 25,
    ears: '<path d="M12 48 14 12Q18 6 24 12L44 28" fill="#7a4e2e"/><path d="m18 32 1-14 12 12" fill="#ff9aa6" stroke-width="0"/>',
    marks:
      '<path d="M50 49 44 40M37 39l2 6M17 66l9-2M18 74l8-4" stroke="#2b1a12" fill="none"/><path d="M35 64Q18 52 24 45Q30 40 35 47Q40 40 46 45Q52 52 35 64" fill="#ff5a8e"/>',
  },
  gil: {
    fur: '#ffffff',
    muzzle: '#ffffff',
    wide: 1,
    ears: '<path d="M12 44Q14 8 50 8L50 40" fill="#2c4a86"/>',
    nose: 'beak',
  },
  sage: {
    fur: '#6f7fb8',
    muzzle: '#fff4d9',
    wide: 1,
    ears: '<path d="M46 26Q30 14 24 0Q42 2 50 16" fill="#3c4a8a"/>',
    nose: 'beak',
  },
}

/** What a sketch holds inside its drawing. */
function sketch(driver: number) {
  const { key, color } = drivers[driver]
  const s = SKETCHES[key]
  const eyes = pair(
    `<ellipse cx="35" cy="54" rx="5" ry="7" fill="${INK}"/><circle cx="36" cy="51" r="1.9" fill="white"/>`,
  )
  const nose =
    s.nose === 'beak'
      ? beak(key === 'gil' ? '#ffb52e' : '#ffcf5a', key === 'gil' ? 10 : 18)
      : s.nose === 'holes'
        ? pair(`<ellipse cx="42" cy="68" rx="3" ry="4" fill="${INK}"/>`) +
          `<path d="M34 78Q50 86 66 78" fill="none" stroke-width="3"/>`
        : `<path d="M43 66Q43 62 50 62Q57 62 57 66Q51 77 43 66" fill="${INK}"/><path d="M50 69v4q-6 7-12 0m12 0q6 7 12 0" stroke-width="3" fill="none"/>`
  return `<g stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${pair(s.ears)}<path d="M12 61C10 37 24 22 50 22S90 38 88 61Q89 91 50 94Q11 91 12 61Z" fill="${color}"/><path d="M16 57Q14 36 50 37Q86 36 84 57L80 74Q76 87 50 88Q24 87 20 74Z" fill="${s.fur}"/>${key === 'clementine' ? s.marks : pair(s.marks ?? '')}</g>${eyes}<ellipse cx="50" cy="73" rx="${s.wide}" ry="13" fill="${s.muzzle}"/><g stroke="${INK}" stroke-width="4" stroke-linejoin="round">${nose}</g>`
}

/**
 * The picture of a driver, as HTML. It shows the sketch until there is a photo,
 * then changes by itself.
 */
export function face(look: number) {
  const url = photos.get(look)
  return `<svg class="portrait" data-look="${look}" viewBox="0 0 100 100" aria-hidden="true">${
    url ? photo(url) : sketch(driverOf(look))
  }</svg>`
}
const photo = (url: string) =>
  `<image href="${url}" x="-6" y="-6" width="112" height="112"/>`

/** The picture of whoever drives in this seat. */
export const portrait = (seat: number) => face(crew[seat] ?? 0)

/** Photos on their way, by look. The drawing stays until one is here. */
const coming = new Map<number, string>()

export const hasPhoto = (look: number) => photos.has(look) || coming.has(look)

/** Hangs the photo at `url` as soon as it has come. The last one asked wins. */
export function awaitPhoto(look: number, url: string) {
  coming.set(look, url)
  const image = new Image()
  const done = (here: boolean) => {
    if (coming.get(look) !== url) return
    coming.delete(look)
    if (here) hangPhoto(look, url)
  }
  image.onload = () => done(true)
  image.onerror = () => done(false)
  image.src = url
}

/** Puts a new photo in every picture of this look, now and from here on. */
export function hangPhoto(look: number, url: string) {
  photos.set(look, url)
  if (typeof document === 'undefined') return
  for (const el of document.querySelectorAll(
    `svg.portrait[data-look="${look}"]`,
  ))
    el.innerHTML = photo(url)
}
