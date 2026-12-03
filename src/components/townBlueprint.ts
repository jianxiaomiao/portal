import { townViews } from '../codeville/scene/townViews'
import { openingStages } from './townOpening'

type Point = [x: number, y: number, z: number]
type Line = Point[]

function deck(left: number, right: number, near: number, far: number, y: number): Line {
  return [[left, y, far], [right, y, far], [right, y, near], [left, y, near], [left, y, far]]
}

function elevations(left: number, right: number, near: number, far: number, top: number, base: number): Line[] {
  return [
    [[left, top, near], [left, base, near], [right, base, near], [right, base, far], [right, top, far]],
    [[right, top, near], [right, base, near]],
  ]
}

function ring(x: number, y: number, z: number, radius: number): Line {
  return Array.from({ length: 37 }, (_, i) => {
    const angle = i * Math.PI / 18
    return [x + radius * Math.cos(angle), y, z + radius * Math.sin(angle)]
  })
}

// Survey lines in Town.glb world coordinates, projected through the same home shots as the canvas.
const plaza = [ring(0, 0.47, 0, 3.66), ring(0, 0.49, 0, 2.25)]

const quay: Line[] = [
  [[-19.5, 0, -13.5], [-19.5, 0, 13.5]],
  [[-25.2, 0, -13.5], [-25.2, 0, 13.5]],
  deck(-25.2, -19.5, 1.5, -0.2, 0.45),
  [[-22.9, 0.1, -14.7], [23.2, 0.1, -14.7], [23.2, 0.1, 14.8], [-18, 0.1, 14.8]],
]

const street: Line[] = [
  [[-7.25, 0.23, 0], [-7.25, 0.23, -8.4], [-6.4, 0.23, -10], [-4.8, 0.23, -10.6],
    [4.8, 0.23, -10.6], [6.4, 0.23, -10], [7.25, 0.23, -8.4], [7.25, 0.23, 0]],
  [[7.25, 0.23, 0], [7.25, 0.23, 8.4], [6.4, 0.23, 10], [4.8, 0.23, 10.6],
    [-4.8, 0.23, 10.6], [-6.4, 0.23, 10], [-7.25, 0.23, 8.4], [-7.25, 0.23, 0]],
]

const terrace = [-17.4, -13.9, -10.4, -6.95].flatMap((x): Line[] => [
  [
    [x, 2.4, -21.2], [x, 3.6, -19.6], [x, 2.4, -17.72], [x, 0.2, -17.72],
    [x + 3.43, 0.2, -17.72], [x + 3.43, 2.4, -17.72],
    [x + 3.43, 3.6, -19.6], [x + 3.43, 2.4, -21.2],
  ],
  [[x, 3.6, -19.6], [x + 3.43, 3.6, -19.6]],
  [[x, 2.4, -17.72], [x + 3.43, 2.4, -17.72]],
])

const nexus: Line[] = [
  deck(-15.11, -7.68, -2.9, -8.56, 3.42),
  ...elevations(-15.11, -7.68, -2.9, -8.56, 3.42, 0.43),
  deck(-14.88, -9.5, -3.4, -8.27, 5.12),
  ...elevations(-14.88, -9.5, -3.4, -8.27, 5.12, 3.42),
  [[-12.94, 5.12, -6.27], [-12.94, 5.92, -6.27]],
  ring(-12.92, 6.24, -6.28, 0.83),
]
const flowops: Line[] = [
  deck(7.65, 15.05, -2.96, -8.49, 4.16),
  ...elevations(7.65, 15.05, -2.96, -8.49, 4.16, 0.42),
  ...[8.3, 10.45, 12.6, 14.75].map((x): Line => [[x, 4.17, -8.16], [x, 4.17, -3.32]]),
  [[8.3, 4.17, -5.72], [14.75, 4.17, -5.72]],
]
const newcrisp: Line[] = [
  deck(-14.86, -7.94, 8.42, 2.96, 3.12),
  ...elevations(-14.86, -7.94, 8.42, 2.96, 3.12, 0.4),
  [[-14.86, 3.25, 8.42], [-14.86, 4.18, 7.06], [-14.86, 4.68, 5.7], [-14.86, 4.18, 4.34], [-14.86, 3.25, 2.96]],
  [[-7.94, 3.25, 8.42], [-7.94, 4.18, 7.06], [-7.94, 4.68, 5.7], [-7.94, 4.18, 4.34], [-7.94, 3.25, 2.96]],
  [[-14.86, 4.68, 5.7], [-7.94, 4.68, 5.7]],
  [[-13.42, 3.63, 4.75], [-13.42, 6.48, 4.75]],
]
const studio: Line[] = [
  deck(7.95, 14.85, 8.48, 2.92, 3.04),
  ...elevations(8.23, 14.58, 8.18, 3.15, 3.04, 0.4),
  [[7.95, 3.04, 2.92], [7.95, 5, 5.7], [7.95, 3.04, 8.48]],
  [[14.85, 3.04, 2.92], [14.85, 5, 5.7], [14.85, 3.04, 8.48]],
  [[7.95, 5, 5.7], [14.85, 5, 5.7]],
]

const anchors: Point[] = [
  [0, 0.49, 0], [-19.5, 0.45, 1.5], [-12.92, 6.24, -6.28], [11.4, 4.16, -5.75],
  [-11.4, 4.68, 5.7], [11.4, 5, 5.7], [-17.4, 3.6, -19.6], [23.2, 0.1, 14.8],
]
const anchorStarts = [0, 61, 27, 45, 36, 53, 68, 62]

const draftingOrder = [
  { id: 'plaza', from: 5, to: 30, lines: plaza },
  { id: 'street', from: 17, to: 43, lines: street },
  { id: 'nexus', from: 29, to: 54, lines: nexus },
  { id: 'newcrisp', from: 40, to: 65, lines: newcrisp },
  { id: 'flowops', from: 49, to: 74, lines: flowops },
  { id: 'studio', from: 58, to: 80, lines: studio },
  { id: 'quay', from: 63, to: 82, lines: quay },
  { id: 'terrace', from: 70, to: 83, lines: terrace },
]

function makeProjector(shot: typeof townViews.home) {
  const [x, y, z] = shot.offset
  const horizontal = Math.hypot(x, z)
  const distance = Math.hypot(x, y, z)
  return function project([px, py, pz]: Point) {
    const dx = px - shot.target[0], dy = py - shot.target[1], dz = pz - shot.target[2]
    const right = (z * dx - x * dz) / horizontal
    const up = (horizontal * dy - y * (x * dx + z * dz) / horizontal) / distance
    return [+(shot.width / 2 + right).toFixed(3), +(shot.height / 2 - up).toFixed(3)] as const
  }
}

function projectBlueprint(shot: typeof townViews.home) {
  const project = makeProjector(shot)
  const groups = draftingOrder.map(({ id, from, to, lines }) => ({
    id,
    paths: lines.map((line, index) => {
      const delay = Math.min(7, index * 2.3)
      return {
        d: `M${line.map(point => project(point).join(' ')).join('L')}`,
        from: from + delay,
        to: to + delay * 0.65,
      }
    }),
  }))
  return {
    viewBox: `0 0 ${shot.width} ${shot.height}`,
    points: anchors.map((point, index) => ({ xy: project(point), at: anchorStarts[index] })),
    groups,
  }
}

export const townBlueprints = [
  { mode: 'wide', ...projectBlueprint(townViews.home) },
  { mode: 'portrait', ...projectBlueprint(townViews.portrait) },
]

const openingGeometry = {
  wide: {
    shot: townViews.home,
    clouds: [
      'M2.8 27.8 C4 26 5.5 25.6 7 26.2 C7.7 23.6 10.5 23.9 11.1 26 C12.3 25.8 13.5 26.5 14 27.7',
      'M57 38.1 C58.2 36 60.2 35.7 61.7 36.6 C63 33.8 66.1 34.1 67.2 36.4 C68.4 36 69.5 36.4 70.1 37.6',
    ],
    travel: [
      'M2.8 27.8 C4.6 25.3 5.5 25.6 7 26.2 C7.7 23.6 10.5 23.9 11.1 26 Q12.7 25.8 13.5 26.2',
      'M13.5 26.2 C15.6 24.7 15.6 20.2 18.4 16.2 C21.7 11.4 28.2 12.9 32.8 15.9',
      'M32.8 15.9 C36.2 18.1 41.1 21.2 39 25.2 C37.3 28.5 31.6 26.7 30.2 22.6 C29.3 19.6 29 16.5 25.2 14.9',
      'M25.2 14.9 C22.7 11 28.9 9.7 32.9 10.7 C38.2 12.1 47 12.8 48.8 17.8',
      'M48.8 17.8 C53.8 17.8 60.9 19.2 61.9 22.9 C63.1 27.6 56.2 31.1 56.4 35.3',
      'M56.4 35.3 C56.4 36.2 56.7 37.4 57 38.1 C58.2 36 60.2 35.7 61.7 36.6 C63 33.8 66.1 34.1 67.2 36.4 C68.4 36 69.5 36.4 70.1 37.6',
    ],
  },
  portrait: {
    shot: townViews.portrait,
    clouds: [
      'M1.5 8.8 C2.2 7.4 3.3 7.1 4.1 7.6 C4.7 5.7 6.4 5.6 7.2 7 C8.4 6.7 9.3 7.2 9.7 8.5',
      'M32.6 39.3 C33.7 37.7 34.9 37.6 36.1 38 C37.1 35.9 39.1 36.1 40 37.7 C41 37.4 41.8 37.9 42.1 38.8',
    ],
    travel: [
      'M1.5 8.8 C2.2 7.4 3.3 7.1 4.1 7.6 C4.7 5.7 6.4 5.6 7.2 7 Q8.3 6.6 9.2 7.8',
      'M9.2 7.8 C8 9.8 6.5 12.4 8.2 15.2 C9.9 17.5 13.9 16.1 15.1 18',
      'M15.1 18 C17.1 20.5 21.6 21.1 21.1 24.2 C20.6 26.5 16.4 26.8 15.5 24.1 C14.3 20.5 13.3 15.2 15.6 12.1 C17 10.2 19.9 9.4 22.6 9.8',
      'M22.6 9.8 C30 9.8 32.5 16.9 31 21.6 C30.1 24.2 25.6 25.1 25.1 27.4',
      'M25.1 27.4 C24 30.1 25.5 33.7 28.6 34 C31.3 34.4 34.7 35.6 34.1 37.2',
      'M34.1 37.2 Q33.6 38.7 32.6 39.3 C33.7 37.7 34.9 37.6 36.1 38 C37.1 35.9 39.1 36.1 40 37.7 C41 37.4 41.8 37.9 42.1 38.8',
    ],
  },
}

export const openingBlueprints = (['wide', 'portrait'] as const).map(mode => {
  const { shot, clouds, travel } = openingGeometry[mode]
  const project = makeProjector(shot)
  const lines = (paths: Line[]) => paths.map(line => `M${line.map(point => project(point).join(' ')).join('L')}`)
  const pathsByStage = [
    [clouds[0]],
    lines(quay.slice(0, 3)),
    lines([...street, ...plaza]),
    lines([...nexus.slice(0, 6), ...newcrisp.slice(0, 6)]),
    lines([...flowops.slice(0, 3), flowops[4], flowops[6], ...studio]),
    [...lines([quay[3], [[-18, 0.1, 14.8], [-22.9, 0.1, -14.7]]]), clouds[1]],
  ]

  return {
    mode,
    viewBox: `0 0 ${shot.width} ${shot.height}`,
    travel,
    groups: openingStages.map(({ id, duration }, index) => ({
      id,
      paths: pathsByStage[index].map((d, pathIndex, paths) => {
        const order = pathIndex / Math.max(1, paths.length - 1)
        return { d, from: duration * 0.45 * order, to: duration * (0.72 + 0.28 * order) }
      }),
    })),
  }
})
