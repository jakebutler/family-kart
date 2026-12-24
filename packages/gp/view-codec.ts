import { openBattle, packBattle } from '../battle/codec'
import type { Race } from '../sim'
import { grantState } from '../sim/gifts'
import { chartAt, chartsOf, paceOf } from './rides/mag'
import { defaultTune } from './tune'
import {
  GP_EVENT_KINDS,
  GP_FLOWS,
  GP_ITEMS,
  GP_MODES,
  GP_PROJ_KINDS,
  type GpEvent,
  type GpFlow,
  type GpItemId,
  type GpKart,
  type GpMode,
  type GpProjectile,
  type GpState,
  type GpStats,
  type GpTrack,
  type GpView,
  type GpViewKart,
  type GpViewMsg,
  type GpViewProj,
} from './types'

export {
  GP_CLASSES,
  GP_EVENT_KINDS,
  GP_FLOWS,
  GP_ITEMS,
  GP_MODES,
  GP_PROJ_KINDS,
} from './types'

export const GP_FLAG = {
  skid: 1,
  star: 2,
  inWater: 8,
  trail: 16,
  boost: 32,
  invuln: 64,
  spin: 128,
  squash: 256,
  shock: 512,
  trick: 1024,
  wrongWay: 2048,
  roulette: 4096,
} as const

const GRID_S = -4
const ZERO_STATS: GpStats = {
  speed: 23.4,
  accel: 2.6,
  mass: 1,
  turnRate: 2.05,
  grip: 11,
  exit: 1,
  offroad: 0.52,
  glide: 1,
}

function q2(v: number) {
  return Math.round(v * 100) / 100
}

function idx(list: readonly string[], v: string | null) {
  if (v == null) return -1
  const i = list.indexOf(v)
  return i < 0 ? 0 : i
}

function flagsOf(k: GpKart) {
  let f = 0
  if (k.skid) f |= GP_FLAG.skid
  if (k.starTicks > 0) f |= GP_FLAG.star
  if (k.inWater) f |= GP_FLAG.inWater
  if (k.trail) f |= GP_FLAG.trail
  if (k.boostTicks > 0) f |= GP_FLAG.boost
  if (k.invulnTicks > 0) f |= GP_FLAG.invuln
  if (k.mode === 'spin') f |= GP_FLAG.spin
  if (k.mode === 'squash') f |= GP_FLAG.squash
  if (k.shockTicks > 0) f |= GP_FLAG.shock
  if (k.trickPending) f |= GP_FLAG.trick
  if (k.wrongWayTicks > 0) f |= GP_FLAG.wrongWay
  if (k.rouletteTicks > 0) f |= GP_FLAG.roulette
  return f
}

function packLive(rows: { cool: number }[]) {
  const chunks: number[] = []
  const n = rows.length
  const nChunks = Math.max(1, Math.ceil(n / 32) || 1)
  for (let c = 0; c < nChunks; c++) {
    let bits = 0
    const base = c * 32
    const end = Math.min(n, base + 32)
    for (let i = base; i < end; i++)
      if (rows[i].cool === 0) bits |= 1 << (i - base)
    chunks.push(bits >>> 0)
  }
  return chunks
}

function liveAt(chunks: number[], i: number) {
  const c = (i / 32) | 0
  const bit = i & 31
  return ((chunks[c] ?? 0) & (1 << bit)) !== 0
}

// Rows of more than 32 travel as a list of numbers with 32 bits each.
function chunksOf(first: number, chunks?: number[]) {
  return chunks?.length ? chunks : [first >>> 0]
}

function pickupCount(track: GpTrack | null, src: GpState | undefined) {
  if (src && src.boxes.length > 0) return src.boxes.length
  if (!track) return 0
  let n = 0
  for (let i = 0; i < track.boxes.length; i++) n += track.boxes[i].lanes.length
  return n > 0 ? n : track.boxes.length
}

function emptyKart(seat: number): GpKart {
  return {
    seat,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    yawRate: 0,
    pitch: 0,
    roll: 0,
    mode: 'ground',
    inWater: false,
    surface: 'road',
    groundedTicks: 0,
    airTicks: 0,
    hopTicks: 0,
    hopVy: 0,
    boostTicks: 0,
    boostMul: 1,
    boostSrc: 0,
    trickPending: false,
    trickKind: 0,
    coins: 0,
    item: null,
    trail: false,
    rouletteTicks: 0,
    starTicks: 0,
    shockTicks: 0,
    invulnTicks: 0,
    lap: 0,
    wrapS: 0,
    projI: 0,
    lastSafeS: 0,
    lastSafeX: 0,
    lastSafeYaw: 0,
    lastSafeI: 0,
    rescueTicks: 0,
    slipTicks: 0,
    rocket: 0,
    gasOn3: 0,
    gasFirstAfter2: -1,
    wrongWayTicks: 0,
    stats: { ...ZERO_STATS },
  }
}

function modeOf(i: number): GpMode {
  return GP_MODES[i] ?? 'ground'
}

function itemOf(i: number): GpItemId | null {
  if (i < 0) return null
  return GP_ITEMS[i] ?? null
}

function flowOf(i: number): GpFlow {
  return GP_FLOWS[i] ?? 'race'
}

function applyKart(dst: GpKart, row: GpViewKart, track: GpTrack | null) {
  const flags = row[10] | 0
  dst.x = row[0]
  dst.y = row[1]
  dst.z = row[2]
  dst.yaw = row[3]
  dst.pitch = row[4]
  dst.roll = row[5]
  dst.mode = modeOf(row[6] | 0)
  const v = row[7]
  dst.vx = v * Math.sin(dst.yaw)
  dst.vy = 0
  dst.vz = v * -Math.cos(dst.yaw)
  dst.lap = row[8] | 0
  dst.wrapS = row[9]
  dst.skid = (flags & GP_FLAG.skid) !== 0
  dst.yawRate = row[13] ?? 0
  dst.starTicks = flags & GP_FLAG.star ? 1 : 0
  dst.inWater = (flags & GP_FLAG.inWater) !== 0
  dst.trail = (flags & GP_FLAG.trail) !== 0
  dst.boostTicks = flags & GP_FLAG.boost ? 1 : 0
  dst.invulnTicks = flags & GP_FLAG.invuln ? 1 : 0
  dst.shockTicks = flags & GP_FLAG.shock ? 1 : 0
  dst.trickPending = (flags & GP_FLAG.trick) !== 0
  dst.wrongWayTicks = flags & GP_FLAG.wrongWay ? 1 : 0
  dst.rouletteTicks = flags & GP_FLAG.roulette ? 1 : 0
  if (flags & GP_FLAG.spin) dst.mode = 'spin'
  if (flags & GP_FLAG.squash) dst.mode = 'squash'
  dst.item = itemOf(row[11] | 0)
  dst.coins = row[12] | 0
  dst.ride = row[14]
  dst.rideN = row[15]
  dst.rideU = row[16]
  dst.rideV = row[17]
  dst.rideLat = row[18]
  dst.flat = undefined
  if (track?.rides) onMag(dst, v, track)
}

/** A kart on a mag road drives where it points, up and down as well. */
function onMag(dst: GpKart, v: number, track: GpTrack) {
  const charts = chartsOf(track)
  const c = charts ? chartAt(charts, dst.wrapS) : 0
  if (!c || dst.mode === 'rescue') return
  const level = Math.cos(dst.pitch)
  dst.vx = v * Math.sin(dst.yaw) * level
  dst.vy = v * Math.sin(dst.pitch)
  dst.vz = v * -Math.cos(dst.yaw) * level
  // Only that it is there and how fast it goes is known of the flat copy.
  dst.flat = {
    c,
    out: true,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: v,
    yaw: 0,
    pitch: 0,
    roll: 0,
  }
}

export function compactGpView(race: Race): GpView {
  const gp = race.gp as GpState
  const karts: GpViewKart[] = []
  const nK = Math.min(4, gp.karts.length)
  for (let i = 0; i < nK; i++) {
    const k = gp.karts[i]
    const row: GpViewKart = [
      q2(k.x),
      q2(k.y),
      q2(k.z),
      q2(k.yaw),
      q2(k.pitch),
      q2(k.roll),
      idx(GP_MODES, k.mode),
      q2(paceOf(k)),
      k.lap | 0,
      q2(k.wrapS),
      flagsOf(k),
      idx(GP_ITEMS, k.item),
      k.coins | 0,
      q2(k.yawRate),
    ]
    if (k.ride !== undefined)
      row.push(
        k.ride,
        q2(k.rideN ?? 0),
        Math.round((k.rideU ?? 0) * 1000) / 1000,
        q2(k.rideV ?? 0),
        q2(k.rideLat ?? 0),
      )
    karts.push(row)
  }
  const proj: GpViewProj[] = []
  for (let i = 0; i < gp.projectiles.length && proj.length < 40; i++) {
    const p = gp.projectiles[i]
    if (!p.live) continue
    proj.push([
      p.id | 0,
      idx(GP_PROJ_KINDS, p.kind),
      q2(p.x),
      q2(p.y),
      q2(p.z),
      q2(p.yaw),
    ])
  }
  const boxChunks = packLive(gp.boxes)
  const coinChunks = packLive(gp.coins)
  // Views go out less often than the engine steps. Repeat the last few steps;
  // the age lets the receiver skip what it has already shown.
  const events: GpView['events'] = []
  const last = race.tick - 1
  const recent = gp.recent?.filter((e) => e.tick > last - 8) ?? gp.events
  for (const e of recent.slice(-16))
    events.push([
      idx(GP_EVENT_KINDS, e.kind),
      e.seat | 0,
      q2(e.a),
      q2(e.b),
      Math.max(0, last - e.tick),
    ])
  const view: GpView = {
    t: 'gpview',
    klass: gp.klass,
    hazards: gp.hazards !== false && !gp.school,
    tick: race.tick | 0,
    flow: idx(GP_FLOWS, gp.flow),
    karts,
    proj,
    boxes: boxChunks[0] >>> 0,
    coins: coinChunks[0] >>> 0,
    events,
  }
  if (race.battle) view.battle = packBattle(race.battle, race.tick)
  if (gp.boxes.length > 32) view.boxChunks = boxChunks
  if (gp.coins.length > 32) view.coinChunks = coinChunks
  if (gp.crates) view.crates = packLive(gp.crates)
  if (gp.balls)
    view.balls = gp.balls.map((b) =>
      b.live ? [q2(b.x), q2(b.y), q2(b.z), b.net] : [],
    )
  if (gp.goals) view.goals = gp.goals.map((g) => [q2(g.lat), g.dive, g.n])
  return view
}

export function applyGpView(
  base: Race,
  view: GpView,
  track: GpTrack | null,
): Race {
  const src = base.gp
  const lapLength = track?.lapLength ?? src?.lapLength ?? 1150
  const laps = track?.laps ?? src?.laps ?? (view.battle ? 1 : 3)
  const nBox = pickupCount(track, src ?? undefined)
  const nCoin = track ? track.coins.length : (src?.coins.length ?? 0)
  const boxBits = chunksOf(view.boxes, view.boxChunks)
  const coinBits = chunksOf(view.coins, view.coinChunks)
  const karts: GpKart[] = []
  const legacy = []
  for (let i = 0; i < view.karts.length; i++) {
    const row = view.karts[i]
    const prev = src?.karts[i]
    const seat = prev?.seat ?? base.karts[i]?.seat ?? i
    const k = prev ? { ...prev, stats: { ...prev.stats } } : emptyKart(seat)
    applyKart(k, row, track)
    karts.push(k)
    const old = base.karts[i]
    const s = k.lap > 0 ? (k.lap - 1) * lapLength + k.wrapS : GRID_S
    legacy.push({
      seat,
      gift: old?.gift ?? grantState(),
      s,
      x: old?.x ?? 0,
      v: row[7],
      turn: old?.turn ?? 0,
      next: old?.next ?? -1,
      finish: old?.finish ?? null,
      retired: old?.retired ?? false,
      edgeTicks: old?.edgeTicks ?? 0,
      resets: old?.resets ?? 0,
      bump: old?.bump,
      drift: old?.drift,
    })
  }
  const projectiles: GpProjectile[] = []
  for (let i = 0; i < view.proj.length; i++) {
    const p = view.proj[i]
    projectiles.push({
      id: p[0] | 0,
      kind: GP_PROJ_KINDS[p[1] | 0] ?? 'seeker',
      owner: 0,
      x: p[2],
      y: p[3],
      z: p[4],
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: p[5],
      age: 0,
      bounce: 0,
      target: -1,
      live: true,
    })
  }
  const boxes = []
  for (let i = 0; i < nBox; i++)
    boxes.push({
      id: src?.boxes[i]?.id ?? i,
      cool: liveAt(boxBits, i) ? 0 : 1,
    })
  const coins = []
  for (let i = 0; i < nCoin; i++)
    coins.push({
      id: track?.coins[i]?.id ?? src?.coins[i]?.id ?? i,
      cool: liveAt(coinBits, i) ? 0 : 1,
    })
  const crates = view.crates && track?.crates
  const balls = view.balls?.map(([x = 0, y = 0, z = 0, net], i) => {
    const was = src?.balls?.[i]
    return {
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      i: was?.i ?? 0,
      last: -1,
      age: 0,
      net: net ?? 0,
      live: net !== undefined,
    }
  })
  const events: GpEvent[] = []
  for (let i = 0; i < view.events.length && events.length < 16; i++) {
    const e = view.events[i]
    events.push({
      tick: view.tick - 1 - (e[4] ?? 0),
      kind: GP_EVENT_KINDS[e[0] | 0] ?? 'hop',
      seat: e[1] | 0,
      a: e[2],
      b: e[3] ?? 0,
    })
  }
  let leaderLap = 0
  for (let i = 0; i < karts.length; i++)
    if (karts[i].lap > leaderLap) leaderLap = karts[i].lap
  const gp: GpState = {
    v: 1,
    key: track?.key ?? src?.key ?? 'falls',
    trackHash: track?.hash ?? src?.trackHash ?? '',
    tune: src?.tune ?? defaultTune(),
    tuneHash: src?.tuneHash ?? '',
    liveTune: src?.liveTune ?? false,
    flow: flowOf(view.flow | 0),
    flowTick: src?.flowTick ?? 0,
    countdownTick: src?.countdownTick ?? 0,
    lapLength,
    laps,
    klass: view.klass ?? src?.klass ?? 'gp',
    hazards: view.hazards ?? src?.hazards,
    karts,
    projectiles,
    nextProjId: src?.nextProjId ?? 1,
    boxes,
    coins,
    events,
    eventCap: 64,
    leaderLap,
    finished: src?.finished ?? 0,
  }
  if (crates)
    gp.crates = crates.map(({ id }, i) => ({
      id,
      cool: liveAt(view.crates!, i) ? 0 : 1,
    }))
  if (balls) gp.balls = balls
  if (view.goals)
    gp.goals = view.goals.map(([lat, dive, n]) => ({ lat, dive, n }))
  return {
    ghost: base.ghost,
    battle: view.battle && openBattle(view.battle, view.tick),
    gp,
    spent: base.spent,
    views: base.views,
    cpu: base.cpu,
    looks: base.looks,
    difficulty: base.difficulty,
    hazards: base.hazards,
    seed: base.seed,
    tick: view.tick,
    karts: legacy,
    deadline: base.deadline,
    done: base.done,
  }
}

export function buildGpViewMsg(race: Race, epoch: number): GpViewMsg {
  if (!race.gp) return { t: 'view', epoch, race: null }
  const gpView = compactGpView(race)
  const karts = []
  for (let i = 0; i < race.karts.length; i++) {
    const k = race.karts[i]
    karts.push({
      seat: k.seat,
      s: q2(k.s),
      x: q2(k.x),
      v: q2(k.v),
      turn: q2(k.turn),
      next: k.next,
      finish: k.finish,
      retired: k.retired,
      resets: k.resets,
    })
  }
  const msg: GpViewMsg = {
    t: 'view',
    epoch,
    race: {
      seed: race.seed,
      tick: race.tick,
      done: race.done,
      deadline: race.deadline,
      karts,
      gpView,
    },
  }
  if (race.views) msg.race!.views = race.views
  if (race.cpu) msg.race!.cpu = race.cpu
  if (race.looks) msg.race!.looks = race.looks
  return msg
}
