import { parseRaceRoute, type RaceRoute } from '../routes'

// Keep every wire message well below Joinstick's 8 KiB frame limit, including
// escaped Unicode. A new connection always starts a fresh transfer at index 0.
export function coursePackets(route: RaceRoute | null) {
  const text = JSON.stringify(route)
  const parts = []
  for (let at = 0; at < text.length; at += 1200)
    parts.push(text.slice(at, at + 1200))
  return parts.map((part, i) => ({
    t: 'course' as const,
    i,
    part,
    last: i === parts.length - 1,
  }))
}
export function courseReceiver() {
  let buffer = '',
    expected = 0
  return (data: unknown): RaceRoute | null | undefined => {
    if (!data || typeof data !== 'object') return
    const { t, i, part, last } = data as ReturnType<
      typeof coursePackets
    >[number]
    if (
      t !== 'course' ||
      !Number.isInteger(i) ||
      typeof part !== 'string' ||
      part.length > 1200
    )
      return
    if (i === 0) {
      buffer = ''
      expected = 0
    }
    if (i !== expected || expected > 1024) return
    buffer += part
    expected++
    if (last !== true) return
    expected = 0
    try {
      const raw = JSON.parse(buffer)
      return raw === null ? null : parseRaceRoute(raw)
    } catch {
      return
    } finally {
      buffer = ''
    }
  }
}
