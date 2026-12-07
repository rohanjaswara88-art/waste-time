import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '../../animations/gsapSetup'
import { runTransition } from '../../animations/transitions'
import { enableSound, play } from '../../audio/soundEngine'
import { getState, setState, useAppState } from '../../state/appState'
import MagneticButton from '../MagneticButton/MagneticButton'
import './preloader.css'

export default function Preloader() {
  const phase = useAppState((s) => s.phase)
  const progress = useAppState((s) => s.progress)
  const [canEnter, setCanEnter] = useState(false)
  const [gone, setGone] = useState(false)

  const root = useRef<HTMLDivElement>(null)
  const num = useRef<HTMLSpanElement>(null)
  const top = useRef<SVGRectElement>(null)
  const bottom = useRef<SVGRectElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const target = useRef(0)
  const shown = useRef(0)
  const canEnterRef = useRef(false)

  target.current = progress

  // Smoothly chase the real progress value so the counter never jumps.
  useEffect(() => {
    const tick = (_t: number, deltaMs: number) => {
      const dt = Math.min(deltaMs / 1000, 0.5)
      const gap = target.current - shown.current
      // time-based chase with a minimum speed so the last percent never crawls
      shown.current += Math.min(gap, Math.max(0.25 * dt, gap * (1 - Math.exp(-dt * 5))))
      if (gap < 0.002) shown.current = target.current
      const p = shown.current
      if (num.current) num.current.textContent = String(Math.round(p * 100)).padStart(3, '0')
      if (bar.current) bar.current.style.transform = `scaleX(${p})`
      top.current?.setAttribute('height', String(18 * (1 - p)))
      top.current?.setAttribute('y', String(4 + 18 * p))
      bottom.current?.setAttribute('height', String(18 * p))
      bottom.current?.setAttribute('y', String(40 - 18 * p))
      if (p >= 0.999 && getState().phase === 'ready' && !canEnterRef.current) {
        canEnterRef.current = true
        setCanEnter(true)
      }
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  useEffect(() => {
    if (phase === 'ready') target.current = 1
  }, [phase])

  useGSAP(
    () => {
      if (!canEnter) return
      gsap.from('.preloader__enter > *', { y: 24, opacity: 0, duration: 1, stagger: 0.12, ease: 'expo.out' })
    },
    { scope: root, dependencies: [canEnter] },
  )

  const enter = (withSound: boolean) => {
    if (withSound) enableSound() // inside the click → satisfies autoplay policy
    play('chime')
    void runTransition(() => {
      setState({ phase: 'entered' })
      setGone(true)
    }, 'turning the hourglass')
  }

  if (gone) return null

  return (
    <div className="preloader" ref={root} role="status" aria-live="polite">
      <div className="preloader__center">
        <svg className="preloader__glass" viewBox="0 0 40 44" aria-hidden="true">
          <defs>
            <clipPath id="glassClip">
              <path d="M8 4h24c0 10-8 12-8 18s8 8 8 18H8c0-10 8-12 8-18S8 14 8 4z" />
            </clipPath>
          </defs>
          <g clipPath="url(#glassClip)">
            <rect ref={top} x="6" y="4" width="28" height="18" fill="#8fc21f" />
            <rect ref={bottom} x="6" y="40" width="28" height="0" fill="#8fc21f" />
          </g>
          <path
            d="M8 4h24c0 10-8 12-8 18s8 8 8 18H8c0-10 8-12 8-18S8 14 8 4z"
            fill="none"
            stroke="#0c0d0c"
            strokeWidth="0.7"
          />
        </svg>
        <p className="preloader__num display">
          <span ref={num}>000</span>
          <i>%</i>
        </p>
      </div>

      <div className="preloader__bottom">
        {canEnter ? (
          <div className="preloader__enter">
            <MagneticButton variant="solid" onClick={() => enter(true)} cursorLabel="Enter">
              Enter with sound
            </MagneticButton>
            <MagneticButton variant="ghost" onClick={() => enter(false)} cursorLabel="Enter">
              Enter in silence
            </MagneticButton>
          </div>
        ) : null}
        <div className="preloader__bar" aria-hidden="true">
          <div ref={bar} />
        </div>
      </div>
    </div>
  )
}
