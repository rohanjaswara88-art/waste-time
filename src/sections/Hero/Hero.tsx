import { useEffect, useMemo, useRef } from 'react'
import { gsap, useGSAP } from '../../animations/gsapSetup'
import { revealText } from '../../animations/textAnimations'
import MagneticButton from '../../components/MagneticButton/MagneticButton'
import { scrollToTarget } from '../../hooks/useSmoothScroll'
import { prefersReducedMotion } from '../../lib/device'
import { updateTask } from '../../lib/loader'
import { useAppState } from '../../state/appState'
import HalftoneReveal from '../../vendor/reactbits/HalftoneReveal'
import './hero.css'

const WATCH = `${import.meta.env.BASE_URL}img/watch-hero.png`

/** a swiped patch stays clean this long, then the print creeps back in at a constant rate */
const CLEAN_SECONDS = 10

/** Light landing: a giant wordmark, a halftone-printed watch the cursor develops into the real thing. */
export default function Hero() {
  const phase = useAppState((s) => s.phase)
  const root = useRef<HTMLElement>(null)
  const small = useMemo(() => window.innerWidth < 760, [])

  // the preloader waits for the watch to be decoded, so the print never arrives half-drawn
  useEffect(() => {
    const img = new Image()
    img.src = WATCH
    const done = () => updateTask('scene', 1)
    void img.decode().then(done, done)
    const id = window.setTimeout(done, 9000)
    return () => window.clearTimeout(id)
  }, [])

  useGSAP(
    () => {
      if (phase !== 'entered' || !root.current) return
      if (prefersReducedMotion()) return

      const tl = gsap.timeline({ delay: 0.1 })
      tl.add(revealText('.hero__word', { by: 'chars', duration: 1.5, stagger: 0.04 }), 0)
      tl.fromTo('.hero .mark', { '--mark': 0 }, { '--mark': 1, duration: 1.2, ease: 'expo.inOut' }, 0.95)
      tl.from('.hero__stage', { scale: 0.9, opacity: 0, duration: 1.8, ease: 'expo.out' }, 0.2)
      tl.from('.hero__hud', { scale: 0.8, opacity: 0, rotate: -40, duration: 2.2, ease: 'expo.out' }, 0.5)
      tl.from('.hero__fade', { y: 26, opacity: 0, duration: 1.3, stagger: 0.1, ease: 'expo.out' }, 1.1)
      tl.from('.hero__disc', { scale: 0, rotate: -90, duration: 1.4, ease: 'elastic.out(1, 0.55)' }, 1.5)

      // leaving the landing: the watch drifts up and swells, the wordmark lags behind
      gsap.to('.hero__stage', {
        yPercent: -8,
        scale: 1.08,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 },
      })
      gsap.to('.hero__word', {
        yPercent: 22,
        opacity: 0.2,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom 20%', scrub: 0.6 },
      })
      gsap.to('.hero__hud svg', {
        rotate: 120,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6 },
      })
    },
    { scope: root, dependencies: [phase] },
  )

  return (
    <section id="hero" className="hero paper" data-theme="light" data-no-ghost ref={root} aria-labelledby="hero-title">
      <h1 id="hero-title" className="hero__word display" data-intro data-skew>
        <span className="hero__w">Waste</span>
        <span className="hero__w">
          <span className="mark">Time</span>.
        </span>
      </h1>

      <div className="hero__stage" data-intro>
        <HalftoneReveal
          src={WATCH}
          fit="contain"
          mode="duotone"
          shape="dot"
          transparent
          cellSize={small ? 5 : 6}
          angle={45}
          inkColor="#0c0d0c"
          accentColor="#8fc21f"
          paperColor="#eceee8"
          contrast={1.18}
          revealRadius={small ? 120 : 190}
          softness={0.65}
          linger={CLEAN_SECONDS}
          dotScale={1}
          intro={!prefersReducedMotion()}
        />
        <div className="hero__hud" aria-hidden="true">
          <svg viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="97" className="hud__ring" />
            <circle cx="100" cy="100" r="92" className="hud__dash" />
            {Array.from({ length: 120 }, (_, i) => {
              const a = (i / 120) * Math.PI * 2
              const long = i % 10 === 0
              const r1 = 97
              const r2 = long ? 93 : 95
              return (
                <line
                  key={i}
                  x1={100 + Math.cos(a) * r1}
                  y1={100 + Math.sin(a) * r1}
                  x2={100 + Math.cos(a) * r2}
                  y2={100 + Math.sin(a) * r2}
                  className={long ? 'hud__tick hud__tick--long' : 'hud__tick'}
                />
              )
            })}
            <circle cx="100" cy="3" r="1.6" className="hud__bead" />
          </svg>
        </div>
      </div>

      <div className="hero__foot" data-intro>
        <div className="hero__left hero__fade">
          <p className="hero__tag">
            A museum of
            <br />
            unhurried hours.
          </p>
          <i className="hero__dotline" aria-hidden="true" />
        </div>
      </div>

      <div className="hero__disc" data-intro>
        <MagneticButton variant="disc" onClick={() => scrollToTarget('#expand')} strength={0.4} cursorLabel="Begin">
          <span className="disc__label">
            Begin
            <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true">
              <path d="M6 1v9M2 6.5 6 10.5 10 6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </span>
        </MagneticButton>
      </div>
    </section>
  )
}
