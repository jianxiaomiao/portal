export type TrialResponse = 'mail' | 'radar' | 'parcel' | 'blocked'
export interface TrialScene {
  locate(anchor: string): { x: number; y: number } | undefined
  readonly framed: boolean
  frameTrial(open: boolean): void
  glowStudioBook(): void
  respond(effect: TrialResponse, fraction: number): void
}
