import * as T from 'three'
import { course } from '../sim'
import { coastSky } from './coast-sky'
import { districtOf } from './district'
import { californiaSky } from './california-sky'

// Seamless 360° hand-shaped skyline; each chase camera sees its own section.
// Far mountains stay at optical infinity. Only the trees and berms parallax.
export function skyline() {
  const el = document.createElement('canvas')
  const width = 4096,
    height = 512
  el.width = width
  el.height = height
  const ctx = el.getContext('2d')!
  const area = districtOf(course)
  if (area === 'forest' || area === 'retro' || area === 'airport')
    coastSky(ctx, area)
  else if (course) californiaSky(ctx, course)
  else snow(ctx, width, height)
  return panorama(el)
}

function snow(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const blue = ctx.createLinearGradient(0, 0, 0, 416)
  blue.addColorStop(0, '#1466e4')
  blue.addColorStop(0.43, '#368cf6')
  blue.addColorStop(0.8, '#82d8fc')
  blue.addColorStop(1, '#f1fdff')
  ctx.fillStyle = blue
  ctx.fillRect(0, 0, width, height)
  const poly = (color: string, ...p: number[]) => {
    ctx.beginPath()
    ctx.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  for (let i = 0; i < 29; i++) {
    const x = (i * 313) % width,
      y = 180 + 38 * Math.sin(i * 7.5),
      r = 30 + 10 * Math.cos(i * 17)
    ctx.fillStyle = '#f4ffffc0'
    for (let j = -3; j <= 3; j++) {
      ctx.beginPath()
      ctx.arc(
        x + j * r * 0.8,
        y + Math.abs(j) * 6,
        r * (0.5 + Math.abs(Math.sin(i * 25 + j)) * 0.82),
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
  }
  const mountain = (x: number, y: number, spread: number, near: boolean) => {
    const h = 446 - y
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(spread / 100, h / 100)
    const lit = near ? '#6699db' : '#95c6f6',
      shade = near ? '#4674be' : '#76a3e3'
    poly(lit, -130, 100, -44, 29, -34, 27, 0, 0, 86, 100)
    poly(shade, 0, 0, 27, 19, 41, 29, 47, 29, 132, 100, -17, 100, 9, 35)
    poly(near ? '#4689d3' : '#95c6f6', -54, 100, -13, 26, -22, 83, 3, 100)
    poly(
      '#f5fcff',
      -66,
      47,
      -44,
      29,
      -34,
      27,
      0,
      0,
      8,
      36,
      -9,
      22,
      -31,
      48,
      -23,
      31,
      -48,
      52,
      -40,
      39,
    )
    poly('#bfebff', 0, 0, 47, 29, 73, 51, 44, 39, 44, 48, 19, 27, 32, 53, 8, 36)
    poly('#95cefb', 4, 24, 26, 61, 19, 57, 11, 43, -1, 31)
    poly('#afdbf9', -44, 29, -34, 27, -40, 39, -66, 47)
    ctx.restore()
  }
  for (const n of [18, 15]) {
    for (let i = -2; i <= n + 2; i++) {
      const j = (i + n) % n
      mountain(
        (i * width) / n + 43 * Math.sin(j * 26),
        n === 18 ? 243 + 52 * Math.cos(8 * j) : 303 + 44 * Math.sin(51 * j),
        n === 18 ? 178 : 193,
        n === 15,
      )
    }
  }
  for (let i = -1; i < 101; i++) {
    const x = i * 41,
      y = 391 - Math.sin(i * 1.41) * 11
    poly(
      '#6697cc',
      x - 46,
      452,
      x - 32,
      y + 9,
      x,
      y,
      x + 36,
      y + 6,
      x + 60,
      452,
    )
    for (let j = -2; j <= 2; j++) {
      const t = x + j * 8
      poly('#649ace', t - 8, y + 15, t, y - 13 - ((i * j) % 8), t + 8, y + 15)
    }
  }
  const haze = ctx.createLinearGradient(0, 326, 0, 440)
  haze.addColorStop(0, '#e3faff00')
  haze.addColorStop(1, '#cff2ff')
  ctx.fillStyle = haze
  ctx.fillRect(0, 326, width, 200)
}

function panorama(el: HTMLCanvasElement) {
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = T.RepeatWrapping
  const m = new T.Mesh(
    new T.CylinderGeometry(146, 146, 110, 80, 1, true),
    new T.MeshBasicMaterial({ side: T.BackSide, fog: false, map: tex }),
  )
  m.position.y = 36
  return m
}
