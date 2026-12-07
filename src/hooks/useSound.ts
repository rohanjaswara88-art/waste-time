import { useCallback } from 'react'
import { play, toggleSound, type Cue } from '../audio/soundEngine'
import { useAppState } from '../state/appState'

/** React facade over the Howler engine. */
export function useSound() {
  const enabled = useAppState((s) => s.sound)
  const cue = useCallback((c: Cue) => play(c), [])
  return { enabled, play: cue, toggle: toggleSound }
}
