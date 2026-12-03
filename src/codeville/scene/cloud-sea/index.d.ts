import type { Group, Mesh, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three'
import type { Theme } from '../atmosphere'
type Shell = { position: Float32Array; normal: Float32Array }
export type PreparedClouds = { relief: Uint8Array; forms: { volume: Uint8Array; skin: Shell; low: Shell }[] }
export class CloudSea {
  readonly group: Group
  constructor(theme: Theme, sun: Vector3, meshes: Mesh[], renderer: WebGLRenderer, prepared?: PreparedClouds)
  setDetail(level: number): void
  warmPrograms(renderer: WebGLRenderer, scene: Scene, camera: OrthographicCamera): void
  setTheme(theme: Theme): void
  step(dt: number, active: boolean): void
  render(renderer: WebGLRenderer, scene: Scene, camera: OrthographicCamera): void
  dispose(): void
}
