import { useSound } from '../../hooks/useSound'
import MagneticButton from '../MagneticButton/MagneticButton'
import './sound.css'

export default function SoundController() {
  const { enabled, toggle } = useSound()
  return (
    <MagneticButton
      variant="bare"
      onClick={toggle}
      ariaPressed={enabled}
      ariaLabel={enabled ? 'Mute sound' : 'Turn sound on'}
      className="sound"
      strength={0.5}
    >
      <span className={`sound__bars${enabled ? ' is-on' : ''}`} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
    </MagneticButton>
  )
}
