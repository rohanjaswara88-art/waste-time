import { isTouch, prefersReducedMotion } from '../../lib/device'
import { useAppState } from '../../state/appState'
import GhostCursor from '../../vendor/reactbits/GhostCursor'
import './ghost.css'

const skip = prefersReducedMotion() || isTouch()

/** One smoke cursor for the whole site: black ink on paper, glowing lime on the dark rooms. */
export default function GhostLayer() {
  const theme = useAppState((s) => s.theme)
  const phase = useAppState((s) => s.phase)
  if (phase !== 'entered' || skip) return null
  const light = theme === 'light'
  return (
    <div className="ghost-layer" aria-hidden="true">
      <GhostCursor
        theme={light ? 'light' : 'dark'}
        color={light ? '#0c0d0c' : '#c9f257'}
        brightness={light ? 1 : 0.85}
        size={light ? 96 : 110}
        trailLength={light ? 42 : 55}
        inertia={0.55}
        turbulence={0.7}
        drift={light ? 0.22 : 0.3}
        detail={1}
        bloomStrength={light ? 0 : 0.55}
        grainIntensity={light ? 0.06 : 0.04}
        fadeDelayMs={900}
        fadeDurationMs={1400}
        intro={false}
        zIndex={1}
      />
    </div>
  )
}
