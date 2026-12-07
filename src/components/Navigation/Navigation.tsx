import { useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../../animations/gsapSetup'
import { scrollToTarget } from '../../hooks/useSmoothScroll'
import { useAppState } from '../../state/appState'
import MagneticButton from '../MagneticButton/MagneticButton'
import SoundController from '../SoundController/SoundController'
import './navigation.css'

const LINKS = [
  { id: 'rooms', label: 'Rooms' },
  { id: 'sandbox', label: 'Workshop' },
  { id: 'end', label: 'Credits' },
] as const

/** A floating white pill, as in the reference: it stays pearl-white over light and dark alike. */
export default function Navigation() {
  const phase = useAppState((s) => s.phase)
  const [active, setActive] = useState<string>('')
  const [open, setOpen] = useState(false)

  useGSAP(() => {
    ;['hero', 'expand', 'rooms', 'sandbox', 'end'].forEach((id) => {
      const el = document.getElementById(id)
      if (!el) return
      ScrollTrigger.create({
        trigger: el,
        refreshPriority: -1,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => self.isActive && setActive(id),
      })
    })
  }, [])

  useGSAP(
    () => {
      if (phase !== 'entered') return
      gsap.from('.nav__pill', { y: -40, opacity: 0, duration: 1.4, ease: 'expo.out', delay: 0.9 })
    },
    { dependencies: [phase] },
  )

  const go = (id: string) => {
    setOpen(false)
    scrollToTarget(id === 'hero' ? 0 : `#${id}`)
  }

  return (
    <header className="nav" data-intro>
      <div className="nav__pill">
        <a
          href="#hero"
          className="nav__logo"
          onClick={(e) => {
            e.preventDefault()
            go('hero')
          }}
        >
          Waste Time<i>.</i>
        </a>

        <nav className={`nav__links${open ? ' is-open' : ''}`} aria-label="Sections" id="site-nav">
          {LINKS.map((l) => (
            <MagneticButton
              key={l.id}
              variant="bare"
              href={`#${l.id}`}
              className={active === l.id ? 'is-active' : ''}
              onClick={(e) => {
                e.preventDefault()
                go(l.id)
              }}
            >
              {l.label}
            </MagneticButton>
          ))}
        </nav>

        <div className="nav__tools">
          <SoundController />
          <a
            className="nav__cta"
            href="#rooms"
            onClick={(e) => {
              e.preventDefault()
              go('rooms')
            }}
          >
            Enter
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <path d="M1 6h9M6.5 2 10.5 6 6.5 10" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </a>
          <button
            className="nav__burger"
            aria-expanded={open}
            aria-controls="site-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  )
}
