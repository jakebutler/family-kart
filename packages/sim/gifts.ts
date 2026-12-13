import type { Input } from '../contracts'
import type { Kart, Race } from './index'

export type GiftState = {
  held: 'Dash' | 'Swap' | 'Catch-up' | null
  ticks: number
  immunity: number
  grants: number
  notice: string
  noticeTicks: number
  // Same indices as Kart.next after crossing. Index 0 is H.
  gates: number[]
  usedRows: boolean[]
  lastS: number
  resets: number
}

export function grantState(): GiftState {
  return {
    held: null,
    ticks: 0,
    immunity: 0,
    grants: 0,
    notice: '',
    noticeTicks: 0,
    gates: [],
    usedRows: [],
    lastS: 0,
    resets: 0,
  }
}

// Called while integrating movement. checkGifts ages the effect after movement
// so a fresh use at the end of this step gets its full duration from the next.
export function effectiveBoost(state: GiftState, brake: boolean): 1 | 1.2 {
  if (brake) state.ticks = 0
  return state.ticks > 0 ? 1.2 : 1
}

// One lap per race. Key each draw independently so an occupied slot,
// a different roster order or a skipped pickup never advances anyone's RNG.
function draw(seed: number, seat: number, lap: number, row: number) {
  let x =
    seed ^
    Math.imul(seat + 1, 0x9e3779b1) ^
    Math.imul(lap, 0x85ebca77) ^
    Math.imul(row + 1, 0xc2b2ae3d)
  // MurmurHash3 finalizer mixes adjacent keys before we use the low bit.
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return ((x ^ (x >>> 16)) & 1) === 0 ? 'Dash' : 'Swap'
}

function behind(k: Kart, leader: Kart) {
  if (k === leader) return false
  for (let i = Math.min(k.next, leader.next); i >= 0; i--) {
    const here = k.gift.gates[i],
      there = leader.gift.gates[i]
    if (here !== undefined && there !== undefined) return here - there >= 6000
  }
  return false
}

function pickup(k: Kart, leader: Kart, rows: readonly number[], seed: number) {
  const g = k.gift
  const from = g.lastS
  g.lastS = k.s
  if (g.resets !== k.resets) {
    // Teleporting never sweeps the skipped stretch or re-arms a used row.
    g.resets = k.resets
    g.ticks = 0
    return
  }
  if (k.next < 0 || k.s <= from) return
  for (let i = 0; i < rows.length; i++) {
    if (g.usedRows[i] || rows[i] <= from || rows[i] > k.s) continue
    g.usedRows[i] = true
    if (g.held !== null) continue
    g.held =
      g.grants === 0
        ? 'Dash'
        : behind(k, leader)
          ? 'Catch-up'
          : draw(seed, k.seat, 1, i)
    g.grants++
  }
}

type SwapListener = (fromSeat: number, toSeat: number) => void

function swap(user: Kart, active: Kart[], onSwap?: SwapListener) {
  let victim: Kart | undefined
  // Active seats are sorted, so equal gaps select the lower seat.
  for (const k of active) {
    if (k.gift.held !== 'Dash' || k.gift.immunity > 0) continue
    if (k.next < user.next || k.s <= user.s || k.s - user.s > 60) continue
    if (!victim || k.s < victim.s) victim = k
  }
  const g = user.gift
  if (!victim) {
    g.ticks = 60
    return
  }
  g.ticks = 90
  victim.gift.held = null
  victim.gift.immunity = 300
  victim.gift.notice = 'P' + (user.seat + 1) + ' took Dash'
  g.notice = 'Dash from P' + (victim.seat + 1)
  g.noticeTicks = victim.gift.noticeTicks = 90
  onSwap?.(victim.seat, user.seat)
}

// The caller enables this on enabled family and studio routes, once per active simulation
// step after all crossings. "use" is a fresh press for this step, never a hold.
export function checkGifts(
  r: Race,
  inputs: ReadonlyMap<number, Input>,
  rows: readonly number[],
  onSwap?: SwapListener,
) {
  const active: Kart[] = []
  for (const k of r.karts) {
    if (r.done || k.finish !== null || k.retired) {
      // Keep finished karts out of the transfer pool even on a finish tie.
      if (
        r.done ||
        k.gift.held !== null ||
        k.gift.grants ||
        k.gift.ticks ||
        k.gift.noticeTicks ||
        k.gift.immunity ||
        k.gift.gates.length
      )
        k.gift = grantState()
      continue
    }
    active.push(k)
    const g = k.gift
    if (g.ticks > 0) g.ticks--
    if (g.immunity > 0) g.immunity--
    if (g.noticeTicks > 0 && --g.noticeTicks === 0) g.notice = ''
  }
  if (!active.length) return
  active.sort((a, b) => a.seat - b.seat)
  const leader = active.reduce((a, b) =>
    b.next > a.next || (b.next === a.next && b.s > a.s) ? b : a,
  )
  for (const k of active) pickup(k, leader, rows, r.seed)
  for (const k of active) {
    const command = inputs.get(k.seat)
    const g = k.gift
    if (command?.brake) {
      g.ticks = 0
      continue
    }
    if (!command?.use || g.held === null) continue
    if (g.held === 'Swap') swap(k, active, onSwap)
    else g.ticks = g.held === 'Catch-up' ? 150 : 90
    g.held = null
  }
}
