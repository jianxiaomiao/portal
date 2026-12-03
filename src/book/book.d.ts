export type BookState = 'cover' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'closed'

export interface BookSnapshot {
  state: BookState
  targetState: BookState
  chapter: number
  busy: boolean
  ready: boolean
  sleeping: boolean
  isInteracting: boolean
  interactKind: string | null
  lockPanorama: boolean
}

export interface MountBookOptions {
  initialState?: BookState
  lockPanorama?: boolean
  embedded?: boolean
  showChrome?: boolean
  keyboardNav?: boolean
  assetBaseUrl?: string
  onInteractChange?: (interacting: boolean, detail: { kind: string | null }) => void
  onStateChange?: (snapshot: BookSnapshot) => void
  onError?: (error: unknown) => void
}

export interface BookController {
  ready: Promise<BookController>
  setTargetState(nextState: BookState | number): Promise<BookSnapshot>
  sleep(): void
  wake(): void
  setLockPanorama(enabled: boolean): void
  getState(): BookSnapshot
  dispose(): void
}

export function mountBook(container: HTMLElement, options?: MountBookOptions): BookController
export function parseBookState(state: BookState | number): number
