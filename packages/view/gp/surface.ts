// Finds the drawn road under a wheel, so that tyres meet the triangles on
// screen: kerbs, planks and ramps included. The simulation keeps its heights.
type Face = {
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
/** The most that a wheel's ground can lie above the middle of its kart. */
const STEP = 0.85

export class RoadSurface {
  private bins = new Map<number, Face[]>()

  add({ pos, idx }: { pos: number[]; idx: number[] }) {
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3
      const b = idx[i + 1] * 3
      const c = idx[i + 2] * 3
      const x = pos[a]
      const y = pos[a + 1]
      const z = pos[a + 2]
      const bx = pos[b] - x
      const bz = pos[b + 2] - z
      const cx = pos[c] - x
      const cz = pos[c + 2] - z
      const det = bx * cz - bz * cx
      if (Math.abs(det) < 1e-6) continue
      const face = {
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
          if (list) list.push(face)
          else this.bins.set(id, [face])
        }
    }
  }

  /**
   * Highest face at most `STEP` above `near` and not far below it, or
   * -Infinity. A lane overhead is a roof, not ground.
   */
  height(x: number, z: number, near: number) {
    const faces = this.bins.get(cell(bin(x), bin(z)))
    let top = -Infinity
    if (faces)
      for (const f of faces) {
        const dx = x - f.x
        const dz = z - f.z
        const u = f.ux * dx + f.uz * dz
        const v = f.vx * dx + f.vz * dz
        if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue
        const y = f.y + f.uy * u + f.vy * v
        const rise = y - near
        if (rise < STEP && rise > -1.4 && y > top) top = y
      }
    return top
  }
}
