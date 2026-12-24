import { MOTE, type MoteSpec } from './particles'

export const TIER = ['#dfe8f2', '#49d6ff', '#ffa02e', '#ff5ce0']
export const PARTY = ['#ff5a4a', '#ffd24a', '#4ad0ff', '#7dff6a', '#d070ff']

const DUST: Record<string, string> = {
  grass: '#a3c878',
  dirt: '#c9a06c',
  road: '#d5d8dc',
  ice: '#e8f6ff',
  water: '#e8ffff',
  boost: '#ffd24a',
}
export const puff = (
  color: string,
  size = 0.32,
  life = 0.5,
  alpha = 0.6,
): MoteSpec => ({
  kind: MOTE.puff,
  color,
  size,
  life,
  grow: 1.1,
  fall: -0.5,
  alpha,
})
export const DUSTS = Object.fromEntries(
  Object.entries(DUST).map(([k, c]) => [k, puff(c)]),
)
export const SMOKE = puff('#eef1f5', 0.34, 0.45, 0.5)
export const STEAM: MoteSpec = {
  ...puff('#f4f6f8', 0.8, 2.6, 0.75),
  grow: 1.5,
  fall: -0.8,
  drag: 0.6,
}
export const SPARKS = TIER.map((color): MoteSpec => ({
  kind: MOTE.spark,
  color,
  size: 0.1,
  life: 0.26,
  fall: 12,
  drag: 0.5,
}))
export const SPRAY: MoteSpec = {
  kind: MOTE.drop,
  color: '#effcff',
  size: 0.1,
  life: 0.8,
  fall: 11,
  drag: 0.5,
  alpha: 0.85,
}
/** Fine water that hangs behind the drops. */
export const FROTH: MoteSpec = {
  ...puff('#f4fcff', 0.32, 0.6, 0.42),
  grow: 1.5,
  fall: 5,
}
export const MIST: MoteSpec = {
  ...puff('#eaf7fb', 2.2, 2.2, 0.32),
  grow: 1.6,
  fall: -0.2,
  drag: 0.5,
}
export const VAPOR: MoteSpec = {
  ...puff('#e9f4f6', 0.9, 0.9, 0.62),
  grow: 1.4,
  drag: 0.8,
}
export const BUBBLE: MoteSpec = {
  kind: MOTE.bubble,
  color: '#d8ffff',
  size: 0.13,
  life: 1.1,
  fall: -3.4,
  drag: 1.4,
  alpha: 0.95,
}
export const WIND: MoteSpec = {
  kind: MOTE.spark,
  color: '#eaffff',
  size: 0.07,
  life: 0.35,
  fall: 0,
  drag: 0,
  alpha: 0.6,
}
export const GLINT: MoteSpec = {
  kind: MOTE.star,
  color: '#ffe27a',
  size: 0.34,
  life: 0.5,
  grow: -0.4,
  fall: 1,
}
export const STAR = PARTY.map((color): MoteSpec => ({
  ...GLINT,
  color,
  life: 0.45,
}))
export const PAPER = PARTY.map((color): MoteSpec => ({
  kind: MOTE.chip,
  color,
  size: 0.085,
  life: 1.1,
  fall: 7,
  drag: 1.6,
}))
export const STREAMER = PARTY.map((color): MoteSpec => ({
  ...PAPER[0],
  color,
  size: 0.095,
  life: 3.4,
  fall: 1.7,
}))
export const FEATHER: MoteSpec = {
  kind: MOTE.leaf,
  color: '#7a5136',
  size: 0.13,
  life: 1.3,
  fall: 2,
  drag: 2.4,
}
export const CHIPS: MoteSpec = {
  ...PAPER[0],
  kind: MOTE.clod,
  color: '#d59b5c',
  size: 0.1,
  life: 0.8,
}
export const FIRE: MoteSpec = {
  ...puff('#ff8a2d', 0.55, 0.55, 0.95),
  kind: MOTE.flame,
  grow: 2.4,
  fall: -2,
}
export const EMBER: MoteSpec = {
  kind: MOTE.ember,
  color: '#ff8a3a',
  size: 0.05,
  life: 1.2,
  fall: 1.2,
  drag: 1.4,
}
/** Light that fills the air for a moment. */
export const FLASH: MoteSpec = {
  kind: MOTE.glow,
  color: '#ffd49a',
  size: 1.4,
  life: 0.16,
  alpha: 0.7,
}
export const JUICE: MoteSpec = {
  ...SPRAY,
  color: '#ffb23a',
  size: 0.12,
  alpha: 0.95,
}
export const NIBBLE: MoteSpec = { ...SPARKS[2], size: 0.09, life: 0.2 }
