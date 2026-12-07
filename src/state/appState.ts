import { useSyncExternalStore } from 'react'

export type Phase = 'loading' | 'ready' | 'entered'

export interface AppState {
  phase: Phase
  progress: number
  sound: boolean
  sceneFailed: boolean
  /** surface under the viewport centre: drives the ghost-cursor ink and the vine colour */
  theme: 'light' | 'dark'
}

let state: AppState = { phase: 'loading', progress: 0, sound: false, sceneFailed: false, theme: 'light' }
const listeners = new Set<() => void>()

export const getState = (): AppState => state

export function setState(patch: Partial<AppState>): void {
  state = { ...state, ...patch }
  if (typeof document !== 'undefined' && patch.phase) {
    document.documentElement.dataset.phase = patch.phase
  }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useAppState<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => select(state))
}

/** Mutable, non-reactive scroll data read by the WebGL scenes every frame. */
export const scrollState = {
  y: 0,
  velocity: 0, // smoothed px / frame
  viewport: 1,
}
