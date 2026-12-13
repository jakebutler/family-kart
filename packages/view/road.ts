import * as T from 'three'
import { pose, LENGTH } from '../sim'

import type { District } from './district'
function asphalt(theme: District) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 512, 0)
  const stops: [number, string][] = [
    [0, '#253457'],
    [0.115, '#415074'],
    [0.17, '#58688a'],
    [0.24, '#475372'],
    [0.37, '#566387'],
    [0.5, '#495977'],
    [0.64, '#5a6786'],
    [0.78, '#465271'],
    [0.855, '#526184'],
    [0.94, '#404c68'],
    [1, '#263557'],
  ]
  const dirt = [
    '#78543c',
    '#ab6645',
    '#d18452',
    '#c58250',
    '#daa164',
    '#c7814c',
    '#dfa86a',
    '#c48350',
    '#cc804e',
    '#a26643',
    '#71472d',
  ]
  const evening = [
    '#282247',
    '#42365d',
    '#564770',
    '#423958',
    '#443c69',
    '#39335a',
    '#46406d',
    '#4c3c65',
    '#56446b',
    '#483856',
    '#33294b',
  ]
  for (const [i, [offset, color]] of stops.entries())
    gradient.addColorStop(
      offset,
      theme === 'forest' ? dirt[i] : theme === 'retro' ? evening[i] : color,
    )
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 512, 512)
  let rng = 4587
  const random = () => {
    rng = (rng * 16807) % 2147483647
    return rng / 2147483647
  }
  for (let j = 0; j < 7000; j++) {
    ctx.fillStyle = j % 2 ? 'rgba(178,213,255,.10)' : 'rgba(8,18,41,.1)'
    ctx.fillRect(random() * 512, random() * 512, random() * 1.8, random() * 8)
  }
  if (theme === 'forest') {
    // Worn tire ruts fade toward the middle of the trail. Coarser gravel
    // gathers beside the racing line and repeated tracks cross it.
    for (let i = 0; i < 1400; i++) {
      const x = random() * 512,
        y = random() * 512
      const r = (0.6 + random() ** 4 * 5) * (Math.abs(x - 256) / 236 + 0.23)
      ctx.fillStyle = ['#55351b42', '#ffe8a355', '#622f213d'][i % 3]
      ctx.fillRect(x, y, r, r * 1.57)
    }
    for (const x of [40, 91, 171, 325, 423, 464]) {
      for (let i = 0; i < 86; i++) {
        const t = (i * Math.PI) / 43
        const u = x + 15 * Math.sin(t + x)
        ctx.fillStyle = i % 2 ? '#683a2422' : '#7141281a'
        ctx.fillRect(u, (512 * i) / 86, 13, 7)
      }
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 4 ? '#825339' : '#997446'
      ctx.fillRect(
        i % 2 ? 0 : 512 - random() * 22,
        random() * 512,
        random() * 20,
        random() * 12,
      )
    }
  } else {
    ctx.fillStyle =
      theme === 'retro'
        ? '#6df8de'
        : theme === 'airport'
          ? '#ffe663'
          : '#fff7d6'
    ctx.fillRect(38, 0, 6, 512)
    ctx.fillRect(468, 0, 6, 512)
    ctx.fillStyle = theme === 'retro' ? '#eeae91' : '#a0aec1'
    for (let i = 0; i < 2; i++)
      for (const x of [179, 329]) ctx.fillRect(x, 256 * i, 4, 74)
    ctx.fillStyle = '#313956'
    for (let i = 0; i < 4; i++)
      for (const x of [26, 460]) ctx.fillRect(x, 128 * i, 26, 128)
    for (let i = 0; i < 4; i++)
      for (const x of [0, 482]) {
        ctx.fillStyle =
          theme === 'retro'
            ? i % 2
              ? '#ff4e8b'
              : '#ffcf96'
            : theme === 'airport'
              ? i % 2
                ? '#ffc526'
                : '#2a354f'
              : i % 2
                ? '#ff3948'
                : '#fff7ee'
        ctx.fillRect(x, i * 128, 30, 128)
        ctx.fillStyle = '#17295333'
        ctx.fillRect(x === 0 ? 0 : 507, i * 128, 5, 128)
      }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
export function buildRoad(theme: District = 'snow') {
  const geo = new T.BufferGeometry()
  const coords: number[] = [],
    uv: number[] = [],
    faces: number[] = []
  const segments = Math.ceil(LENGTH)
  const repeats = Math.max(1, Math.round(LENGTH / 8))
  for (let i = 0; i <= segments; i++) {
    const s = (i * LENGTH) / segments
    for (const offset of [-5.62, 5.62]) {
      const p = pose(s, offset)
      coords.push(p.x, 0.02, p.z)
      uv.push(offset > 0 ? 1 : 0, (i * repeats) / segments)
    }
    if (!s) continue
    const n = i * 2
    faces.push(n - 2, n - 1, n, n, n - 1, n + 1)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(faces)
  return new T.Mesh(geo, new T.MeshBasicMaterial({ map: asphalt(theme) }))
}
