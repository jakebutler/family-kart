import type { Ribbon } from './mesh'

// Match tire contacts to the rendered triangles, including the raised curbs,
// shoulder transitions and bridge planks. Keep the simulation's heights intact.
type Triangle = {
  x: number
  y: number
  z: number
  ux: number
  uz: number
  uy: number
  vx: number
  vz: number
  vy: number
}
const cell = (x: number, z: number) => x * 65536 + z
const bin = (v: number) => Math.floor(v / 4)
export class RoadSurface {
  private bins = new Map<number, Triangle[]>()

  add({ pos, idx }: Ribbon) {
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3,
        b = idx[i + 1] * 3,
        c = idx[i + 2] * 3
      const x = pos[a],
        y = pos[a + 1],
        z = pos[a + 2]
      const bx = pos[b] - x,
        bz = pos[b + 2] - z,
        cx = pos[c] - x,
        cz = pos[c + 2] - z
      const det = bx * cz - bz * cx
      if (Math.abs(det) < 1e-6) continue
      const tri = {
        x,
        y,
        z,
        ux: cz / det,
        uz: -cx / det,
        uy: pos[b + 1] - y,
        vx: -bz / det,
        vz: bx / det,
        vy: pos[c + 1] - y,
      }
      const endX = bin(Math.max(x, pos[b], pos[c]))
      const endZ = bin(Math.max(z, pos[b + 2], pos[c + 2]))
      for (let ix = bin(Math.min(x, pos[b], pos[c])); ix <= endX; ix++)
        for (
          let iz = bin(Math.min(z, pos[b + 2], pos[c + 2]));
          iz <= endZ;
          iz++
        ) {
          const id = cell(ix, iz)
          const list = this.bins.get(id)
          if (list) list.push(tri)
          else this.bins.set(id, [tri])
        }
    }
  }

  height(x: number, z: number, reference: number) {
    const faces = this.bins.get(cell(bin(x), bin(z)))
    let top = -Infinity
    if (faces)
      for (const f of faces) {
        const dx = x - f.x,
          dz = z - f.z
        const u = f.ux * dx + f.uz * dz,
          v = f.vx * dx + f.vz * dz
        if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue
        const y = f.y + f.uy * u + f.vy * v
        // Reject the other level of an overpass.
        if (Math.abs(y - reference) < 1.4 && y > top) top = y
      }
    return top
  }
}
