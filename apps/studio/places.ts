import { z } from 'zod'
import type { Location } from '../../packages/routes'

// Only accept point results in the US. No third-party result text is HTML.
const place = z.object({
  geometry: z.object({
    type: z.literal('Point'),
    coordinates: z.tuple([
      z.number().min(-180).max(180),
      z.number().min(-84).max(84),
    ]),
  }),
  properties: z.object({
    countrycode: z.literal('US'),
    name: z.string().optional(),
    housenumber: z.string().optional(),
    street: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postcode: z.string().optional(),
  }),
})
export function placeSearch(select: (p: Location) => void) {
  const query = document.getElementById('query') as HTMLInputElement
  const button = document.getElementById('search') as HTMLButtonElement
  const form = document.getElementById('findPlace') as HTMLFormElement
  const note = document.getElementById('searchNote')!
  const options = document.getElementById('places')!
  let active: AbortController | undefined
  function reset() {
    active?.abort()
    active = undefined
    button.disabled = false
    options.replaceChildren()
    note.textContent = ''
  }
  query.oninput = reset
  form.onsubmit = async (e) => {
    e.preventDefault()
    reset()
    const text = query.value.trim()
    if (text.length < 3) {
      note.textContent = 'Enter at least three characters.'
      return
    }
    const endpoint = new URL('https://photon.komoot.io/api/')
    endpoint.search = new URLSearchParams({
      q: text,
      lang: 'en',
      limit: '8',
    }).toString()
    const request = new AbortController()
    active = request
    const timeout = window.setTimeout(() => request.abort(), 10000)
    button.disabled = true
    note.textContent = 'Searching…'
    try {
      const response = await fetch(endpoint, {
        signal: request.signal,
        referrerPolicy: 'no-referrer',
        credentials: 'omit',
        cache: 'no-store',
      })
      if (!response.ok) throw Error()
      const { features } = await response.json()
      if (active !== request) return
      const names = new Set<string>()
      for (const candidate of features) {
        const hit = place.safeParse(candidate)
        if (!hit.success) continue
        const {
          properties: p,
          geometry: {
            coordinates: [lon, lat],
          },
        } = hit.data
        const street = [p.housenumber, p.street].filter(Boolean).join(' ')
        const title = [
          ...new Set(
            [p.name, street, p.city, p.state, p.postcode].filter(Boolean),
          ),
        ].join(', ')
        if (!title || names.has(title) || names.size >= 4) continue
        names.add(title)
        const pick = document.createElement('button')
        pick.type = 'button'
        pick.textContent = title
        pick.onclick = () => {
          select({ lat, lon })
          options.replaceChildren()
          note.textContent =
            'Check these coordinates, then choose Move circuit here.'
        }
        options.append(pick)
      }
      note.textContent = names.size
        ? 'Choose an approximate map center.'
        : 'No US results. Include a city and state or enter coordinates.'
    } catch {
      if (active === request)
        note.textContent =
          'Search unavailable. Enter coordinates below or use the local grid.'
    } finally {
      window.clearTimeout(timeout)
      if (active === request) {
        button.disabled = false
        active = undefined
      }
    }
  }
  return () => {
    reset()
    query.value = ''
  }
}
