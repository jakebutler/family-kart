import * as T from 'three'
import { canvasTex } from './mesh'

export type LapSky = {
  zenith: string
  horizon: string
  fog: string
  near: number
  far: number
  sun: string
  hemiSky: string
  hemiGround: string
}

export const LAP_SKY: LapSky[] = [
  {
    zenith: '#2f6f9a',
    horizon: '#d7efe4',
    fog: '#c6e9dd',
    near: 28,
    far: 160,
    sun: '#fff3d8',
    hemiSky: '#fffafa',
    hemiGround: '#acc6ff',
  },
  {
    zenith: '#4a5d6a',
    horizon: '#9aafb4',
    fog: '#9aafb4',
    near: 18,
    far: 120,
    sun: '#d0d8dc',
    hemiSky: '#d0d8dc',
    hemiGround: '#6a7a80',
  },
  {
    zenith: '#3a2a62',
    horizon: '#ffb070',
    fog: '#e8a070',
    near: 26,
    far: 150,
    sun: '#ffc490',
    hemiSky: '#ffd0a8',
    hemiGround: '#6a4060',
  },
]

function paintSky(lap: number) {
  const pal = LAP_SKY[Math.max(0, Math.min(2, lap - 1))]
  return canvasTex(
    2048,
    512,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, pal.zenith)
      g.addColorStop(0.48, pal.horizon)
      g.addColorStop(1, pal.fog)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      const sx = lap === 3 ? 1480 : 420
      const sy = lap === 3 ? 250 : 140
      const glow = ctx.createRadialGradient(sx, sy, 16, sx, sy, 240)
      glow.addColorStop(0, lap === 2 ? '#e8eef0aa' : '#ffe9a0dd')
      glow.addColorStop(1, '#ffffff00')
      ctx.fillStyle = glow
      ctx.fillRect(sx - 240, sy - 240, 480, 480)
      ctx.fillStyle = lap === 3 ? '#ffb060' : '#fff4c8'
      ctx.beginPath()
      ctx.arc(sx, sy, lap === 2 ? 22 : 36, 0, Math.PI * 2)
      ctx.fill()
      if (lap !== 2) {
        ctx.fillStyle = lap === 3 ? '#ffd0a888' : '#f4ffffbb'
        for (let i = 0; i < 11; i++) {
          const x = 60 + i * 190
          const y = 78 + (i % 3) * 16
          ctx.beginPath()
          ctx.ellipse(x, y, 62, 18, 0, 0, Math.PI * 2)
          ctx.ellipse(x + 40, y + 4, 44, 15, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      } else {
        ctx.fillStyle = '#8a9aa088'
        for (let i = 0; i < 14; i++) {
          ctx.beginPath()
          ctx.ellipse(
            40 + i * 150,
            90 + (i % 4) * 12,
            80,
            16,
            0,
            0,
            Math.PI * 2,
          )
          ctx.fill()
        }
      }
      const ridge = (color: string, y0: number, amp: number) => {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.moveTo(0, h)
        for (let x = 0; x <= w; x += 10) {
          const y =
            y0 + Math.sin(x * 0.01) * amp + Math.sin(x * 0.027) * amp * 0.45
          ctx.lineTo(x, y)
        }
        ctx.lineTo(w, h)
        ctx.closePath()
        ctx.fill()
      }
      ridge(lap === 3 ? '#5a3a58' : '#3d5e4c', 328, 28)
      ridge(lap === 3 ? '#3a2848' : '#2a4636', 378, 18)
      ctx.fillStyle = lap === 3 ? '#c8b8a0' : '#d5e4e0'
      ctx.beginPath()
      ctx.moveTo(960, 322)
      ctx.lineTo(1038, 168)
      ctx.lineTo(1116, 322)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(1088, 332)
      ctx.lineTo(1148, 198)
      ctx.lineTo(1210, 332)
      ctx.fill()
      ctx.fillStyle = '#f4fbf8'
      ctx.beginPath()
      ctx.moveTo(1038, 168)
      ctx.lineTo(1058, 208)
      ctx.lineTo(1018, 208)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(1148, 198)
      ctx.lineTo(1164, 228)
      ctx.lineTo(1132, 228)
      ctx.fill()
    },
    true,
  )
}

export function buildSky() {
  const maps = [paintSky(1), paintSky(2), paintSky(3)]
  const mat = new T.MeshBasicMaterial({
    side: T.BackSide,
    fog: false,
    map: maps[0],
  })
  const mesh = new T.Mesh(new T.SphereGeometry(1, 32, 18), mat)
  mesh.frustumCulled = false
  return {
    mesh,
    setLap(lap: number) {
      mat.map = maps[Math.max(0, Math.min(2, lap - 1))]
      mat.needsUpdate = true
    },
    follow(cam: T.PerspectiveCamera, fogFar: number) {
      const scale = Math.max(280, fogFar + 140)
      mesh.scale.setScalar(scale)
      mesh.position.copy(cam.position)
    },
  }
}

export const WATER_FOG = { color: '#1a5a68', near: 6, far: 42 }
