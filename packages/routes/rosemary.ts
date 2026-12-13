import { compileProject, emptyProject, type Project } from './index'

// A game-scale, rounded sketch adapted from public Census TIGER/Line 2025
// street centerlines in Riverside County. All points are game-local metres.
// Landmark positions are art direction, not the locations of real buildings.
export function rosemary() {
  return compileProject(rosemaryProject())
}

export function rosemaryProject(): Project {
  const points = [
    [0, 0],
    [50, -11],
    [61, 14],
    [76, 48],
    [77, 114],
    [77, 192],
    [83, 223],
    [105, 260],
    [70, 290],
    [0, 335],
    [-52, 366],
    [-107, 396],
    [-166, 342],
    [-199, 283],
    [-204, 226],
    [-199, 158],
    [-161, 101],
    [-144, 57],
    [-143, -6],
    [-127, -61],
    [-90, -94],
    [-54, -54],
    [-41, -10],
    [-29, 6],
  ]
  return {
    ...emptyProject(),
    center: { lat: 0, lon: 0 },
    name: 'Rosemary Run',
    smooth: 1,
    vertices: points.map(([x, z]) => ({ x, z })),
    landmarks: [
      { kind: 'house', name: 'Home', x: 3, z: -14 },
      { kind: 'park', name: 'Los Alamos Hills', x: 96, z: 136 },
      { kind: 'school', name: 'Rail Ranch', x: 32, z: 297 },
      { kind: 'sign', name: 'Home stretch', x: -69, z: -40 },
    ],
    hazards: [
      { kind: 'ball', name: 'Loose ball', x: 76, z: 145 },
      { kind: 'sprinkler', name: 'Sprinkler', x: 79, z: 192 },
      { kind: 'puddle', name: 'Puddle', x: -5, z: 341 },
      { kind: 'sand', name: 'Sand', x: -202, z: 217 },
      { kind: 'barrier', name: 'Road work', x: -143, z: 39 },
    ],
  }
}
