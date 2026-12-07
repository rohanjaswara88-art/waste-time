import { initSound } from '../audio/soundEngine'
import { loadFonts, registerTask } from './loader'
import { setState } from '../state/appState'

let booted = false

/**
 * Registers every loading task up front (so progress never reads 100% early),
 * then runs them. The 'scene' task is completed by <SceneLayer/> when WebGL renders.
 */
export async function boot(): Promise<void> {
  if (booted) return
  booted = true
  document.documentElement.dataset.phase = 'loading'
  ;['fonts', 'audio', 'scene'].forEach(registerTask)
  setState({ progress: 0 })
  await Promise.all([loadFonts(), initSound()])
}
