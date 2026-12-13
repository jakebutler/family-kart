// Read-only offline K05 calculator. Keep dependency-free for the Mac ZIP.
import { readFileSync, statSync } from 'node:fs'

const usage = `Usage: node tools/evidence.mjs [--physical] <family-kart-test.json> <Latency-samples.csv>
Use - for an input you haven't recorded yet.
Only use --physical after confirming both files came from the same four-iPhone TV test.`
const phones = [1, 2, 3, 4].map((n) => 'iPhone ' + n)
const count = (n) => Number.isSafeInteger(n) && n >= 0
const p95 = (sorted) => sorted[Math.ceil(sorted.length * 0.95) - 1]
const format = (value) => Number(value.toFixed(4)).toString()

function input(file, limit) {
  const info = statSync(file)
  if (!info.isFile() || info.size > limit * 1024 * 1024)
    throw new Error(`Expected a regular file up to ${limit} MiB.`)
  return readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
}

function frames(text) {
  let log
  try {
    log = JSON.parse(text)
  } catch {
    throw new Error('Expected JSON from Save test log.')
  }
  if (!log || !Array.isArray(log.intervals))
    throw new Error('Missing raw intervals. Export again from Test metrics.')
  if (
    typeof log.build !== 'string' ||
    !/^[\w.+-]{1,80}$/.test(log.build) ||
    (log.automated !== undefined && typeof log.automated !== 'boolean') ||
    typeof log.started !== 'string' ||
    !Number.isFinite(Date.parse(log.started)) ||
    !Array.isArray(log.display) ||
    log.display.length !== 2 ||
    !log.display.every((n) => count(n) && n > 0) ||
    !count(log.races) ||
    !count(log.drops) ||
    !count(log.frames) ||
    ![log.activeSeconds, log.maxMs, log.p95ms].every(
      (n) => Number.isFinite(n) && n >= 0,
    )
  )
    throw new Error('Invalid host metadata. Use the original JSON export.')
  if (
    !Array.isArray(log.events) ||
    !log.events.every(
      (e, i) =>
        e &&
        count(e.ms) &&
        typeof e.event === 'string' &&
        (!i || e.ms >= log.events[i - 1].ms),
    )
  )
    throw new Error('Invalid or missing event history.')
  const events = new Set(log.events.map((e) => e.event))
  const a = log.intervals
  if (
    a.length &&
    (!events.has('race') ||
      !phones.every((_, i) => events.has('bound P' + (i + 1))))
  )
    throw new Error(
      'Expected four seat bindings and an active race in event history.',
    )
  const bad = a.findIndex((n) => !Number.isFinite(n) || n <= 0)
  if (bad !== -1)
    throw new Error(
      `Interval #${bad + 1} must be a positive number of milliseconds.`,
    )
  if (a.length !== log.frames)
    throw new Error('Frame count differs from raw intervals.')
  a.sort((a, b) => a - b)
  const seconds = a.reduce((a, b) => a + b, 0) / 1000
  const tail = p95(a) ?? 0
  const worst = a.at(-1) ?? 0
  if (!Number.isFinite(seconds)) throw new Error('Invalid active duration.')
  if (seconds * 1000 > (log.events.at(-1)?.ms ?? 0) + 1)
    throw new Error('Frame durations exceed recorded session time.')
  const mismatch =
    log.activeSeconds !== +seconds.toFixed(1) ||
    log.p95ms !== +tail.toFixed(2) ||
    log.maxMs !== +worst.toFixed(2)
  return {
    build: log.build,
    started: new Date(log.started).toISOString(),
    races: log.races,
    drops: log.drops,
    display: log.display,
    n: a.length,
    seconds,
    tail,
    worst,
    mismatch,
    automated: log.automated === true,
  }
}

// Parse quoted fields, commas and line breaks. Formulas are opaque text.
function* records(text) {
  const csv = text.replace(/\r\n?/g, '\n') + '\n'
  let row = [],
    value = '',
    quoted = false,
    closed = false,
    line = 1,
    start = 1
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i]
    if (quoted) {
      if (c === '"') {
        if (csv[i + 1] === '"') {
          value += '"'
          i++
        } else {
          quoted = false
          closed = true
        }
      } else value += c
    } else if (c === ',' || c === '\n') {
      row.push(value.trim())
      if (row.length > 8)
        throw new Error(`Line ${start} has more than eight columns.`)
      value = ''
      closed = false
      if (c === '\n') {
        if (row.some(Boolean)) yield [start, row]
        row = []
        start = line + 1
      }
    } else if (closed || (c === '"' && value)) {
      throw new Error(`Invalid CSV quoting near line ${line}.`)
    } else if (c === '"') quoted = true
    else value += c
    if (c === '\n') line++
  }
  if (quoted) throw new Error(`Unclosed quoted field near line ${start}.`)
}

function latency(text, build) {
  const data = new Map(phones.map((name) => [name, new Map()]))
  const seen = new Set()
  const rows = records(text)
  const header = rows.next().value?.[1]
  if (
    header?.slice(0, 6).join(',') !==
    'Build,Device,Sample,Capture fps,Contact frame,Visible turn frame'
  )
    throw new Error(
      'Expected the original Latency-samples.csv column headings.',
    )
  let footer = false
  for (const [line, row] of rows) {
    const [version, name, sample, fps, contact, turn] = row
    if (!version && name === 'Device' && row[6] === '19th fastest of 20') {
      footer = true
      continue
    }
    const device = data.get(name)
    if (footer && device && !row.slice(2, 6).some(Boolean) && !version) continue
    const id = Number(sample)
    if (!device || !/^(?:[1-9]|1\d|20)$/.test(sample))
      throw new Error(`Line ${line} needs iPhone 1–4 and sample 1–20.`)
    const key = name + ' #' + id
    if (seen.has(key)) throw new Error(`Duplicate ${key} on line ${line}.`)
    seen.add(key)
    if (version && build && version !== build)
      throw new Error(`Build mismatch at ${key}. Keep one build per sheet.`)
    if (![fps, contact, turn].every(Boolean)) continue
    const rate = Number(fps),
      from = Number(contact),
      to = Number(turn)
    if (!/^\d+(\.\d+)?$/.test(fps) || !Number.isFinite(rate) || rate < 120)
      throw new Error(
        `${key} needs the actual capture rate of at least 120 fps.`,
      )
    if (
      ![contact, turn].every((s) => /^\d+$/.test(s) && count(Number(s))) ||
      to < from
    )
      throw new Error(
        `${key} needs whole frame numbers, with turn at or after contact.`,
      )
    device.set(id, ((to - from) * 1000) / rate)
  }
  return data
}

function main(args) {
  if (args[0] === '--help') {
    console.log(usage)
    return 0
  }
  const physical = args[0] === '--physical'
  if (physical) args.shift()
  if (args.length !== 2 || args.some((arg) => arg.startsWith('--'))) {
    console.error(usage)
    return 2
  }
  const [json, csv] = args
  let status = 0
  function issue(message, severity = 1) {
    console.log(message)
    status = Math.max(status, severity)
  }
  function invalid(label, error) {
    const reason = error.code
      ? `Cannot read file (${error.code}). Check its path and permissions.`
      : error.message
    issue(`${label} INVALID · ${reason}`, 2)
  }
  console.log('Family Kart · K05 measurements')
  if (!physical)
    issue(
      'Review only · Physical origin unconfirmed. Simulations cannot establish K05.',
    )
  else
    console.log(
      'Physical setup confirmed by operator · File origin cannot be verified automatically.',
    )
  let f
  if (json === '-') issue('F4 MISSING · Save test log on the Mac.')
  else
    try {
      f = frames(input(json, 32))
      if (f.automated)
        issue(
          'F4 AUTOMATED · Browser rehearsal only. Collect a fresh log from physical devices.',
        )
      console.log(
        `Host ${f.build} · ${f.started} · ${f.display.join('×')} · ${f.races} completed · ${f.drops} drops`,
      )
      console.log(
        `F4 · ${f.n} frames · ${format(f.seconds)} s / 180 s` +
          (f.n
            ? ` · p95 ${format(f.tail)} ms (≤33.4) · max ${format(f.worst)} ms (≤250)`
            : ''),
      )
      if (f.mismatch)
        issue(
          'F4 INVALID · Summary differs from raw intervals. Re-export the original log.',
          2,
        )
      if (f.seconds < 180)
        issue(
          'F4 INCOMPLETE · Collect more active racing in this same tab, then save again.',
        )
      if (f.tail > 33.4) issue('F4 OVER · Frame p95 exceeds 33.4 ms.')
      if (f.worst > 250) issue('F4 OVER · A stall exceeds 250 ms.')
    } catch (err) {
      invalid('F4', err)
    }
  if (csv === '-')
    issue('F3 MISSING · Record samples 1–20 for each of the four iPhones.')
  else
    try {
      const data = latency(input(csv, 1), f?.build)
      for (const [phone, device] of data) {
        const label = `F3 ${phone} · ${device.size}/20`
        if (device.size !== 20) {
          const missing = Array.from({ length: 20 }, (_, i) => i + 1).filter(
            (i) => !device.has(i),
          )
          issue(`${label} · MISSING samples ${missing.join(', ')}`)
        } else {
          const measured = p95([...device.values()].sort((a, b) => a - b))
          console.log(`${label} · p95 ${format(measured)} ms (≤150)`)
          if (measured > 150) issue(`F3 OVER · ${phone} exceeds 150 ms.`)
        }
      }
    } catch (err) {
      invalid('F3', err)
    }
  if (!status)
    console.log(
      'F3/F4 numbers are within limits. Check the original footage and equipment record.',
    )
  console.log(
    'Manual only · F1 joining and fifth player · F2 controls and views · F5 loss and recovery · F6 three races and rematches.',
  )
  console.log(
    'Record observations in Physical-tests.csv. No K05 decision or worksheet edits were made.',
  )
  return status
}
process.exitCode = main(process.argv.slice(2))
