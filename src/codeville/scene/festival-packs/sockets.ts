type Anchor = { at: readonly [number, number, number]; span: number }
const anchor = (x: number, y: number, z: number, span = 0): Anchor => ({ at: [x, y, z], span })

// Three.js world metres (Y up); spans run left to right in socket-local X.
export const sockets = {
  SOCKET_PLAZA_CENTER: [anchor(0, 0.557, 0)],
  SOCKET_BRIDGE_DECOR: [anchor(-21.62, 0.91, -0.63, 4.85), anchor(-21.62, 0.91, 0.9, 4.85)],
  SOCKET_EAVES_LIGHTS: [
    anchor(-15.6, 2.405, -17.99, 3.36),
    anchor(-12.17, 2.555, -17.99, 3.47),
    anchor(-8.7, 2.315, -17.99, 3.42),
    anchor(-5.3, 2.495, -17.99, 3.3),
    anchor(24.72, 1.92, -2.4, 2.94),
    anchor(24.34, 1.92, 3.7, 2.94),
  ],
  SOCKET_MARKET_BANNER: [anchor(24.72, 1.88, -2.38, 2.74), anchor(24.34, 1.88, 3.72, 2.74)],
  SOCKET_CANAL_LANTERNS: [anchor(-21.54, -0.22, 0.13)],
} satisfies Record<string, Anchor[]>
export type SocketName = keyof typeof sockets
