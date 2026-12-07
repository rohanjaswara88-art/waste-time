import { useEffect, useRef } from 'react'
import { gsap, SplitText, useGSAP } from '../../animations/gsapSetup'
import { revealText, scrubWords } from '../../animations/textAnimations'
import { runTransition } from '../../animations/transitions'
import MagneticButton from '../../components/MagneticButton/MagneticButton'
import { scrollToTarget } from '../../hooks/useSmoothScroll'
import { prefersReducedMotion } from '../../lib/device'
import './ending.css'

const CHIPS = ['React', 'three.js', 'GSAP', 'Lenis', 'GLSL shaders', 'React Bits', 'Poly Haven scans']

const JOKES = [
  'I would have finished this credits roll sooner, but I kept refreshing it.',
  'You have now spent longer here than a meeting that could have been an email.',
  'Time is money. Which makes this site a donation.',
  'If you listen closely, that is the sound of your to-do list not growing.',
  'No productivity was harmed in the making of this website. None was present.',
]
const JOKE_HOLD_MS = 3800

/** One line at a time: the old words fall out of their mask, the new ones rise into it. No typing. */
function JokeRotator() {
  const el = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const node = el.current
    if (!node || prefersReducedMotion()) return
    let i = 0
    let alive = true
    let timer = 0
    let split: SplitText | null = null

    const words = (text: string) => {
      node.textContent = text
      split = SplitText.create(node, { type: 'lines,words', mask: 'lines' })
      return split.words
    }
    const next = () => {
      if (!alive) return
      const out = split?.words ?? []
      gsap.to(out, {
        yPercent: -125,
        duration: 0.55,
        stagger: 0.025,
        ease: 'power3.in',
        onComplete: () => {
          if (!alive) return
          split?.revert()
          i = (i + 1) % JOKES.length
          gsap.from(words(JOKES[i]), { yPercent: 125, duration: 1.1, stagger: 0.045, ease: 'expo.out' })
          timer = window.setTimeout(next, JOKE_HOLD_MS)
        },
      })
    }
    gsap.from(words(JOKES[0]), { yPercent: 125, duration: 1.1, stagger: 0.045, ease: 'expo.out', delay: 0.2 })
    timer = window.setTimeout(next, JOKE_HOLD_MS + 1200)
    return () => {
      alive = false
      window.clearTimeout(timer)
      gsap.killTweensOf(split?.words ?? [])
      split?.revert()
    }
  }, [])

  return (
    <p ref={el} className="ending__joke display" aria-live="off">
      {JOKES[0]}
    </p>
  )
}

export default function Ending() {
  const root = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const reduced = prefersReducedMotion()

      revealText('.ending__title', { by: 'words', scrollTrigger: { trigger: el, start: 'top 55%' } })
      if (reduced) return

      // each statement fills in word by word as you scroll, and its rule draws across first
      gsap.utils.toArray<HTMLElement>('.ending__say').forEach((row) => {
        const text = row.querySelector<HTMLElement>('.ending__text')
        gsap.from(row.querySelector('.ending__rule'), {
          scaleX: 0,
          transformOrigin: '0 50%',
          duration: 1.4,
          ease: 'expo.out',
          scrollTrigger: { trigger: row, start: 'top 88%' },
        })
        if (text) scrubWords(text, { trigger: row, start: 'top 82%', end: 'bottom 58%' }, 0.16)
        gsap.fromTo(
          row.querySelectorAll('.mark'),
          { '--mark': 0 },
          { '--mark': 1, duration: 1.1, ease: 'expo.inOut', scrollTrigger: { trigger: row, start: 'top 62%' } },
        )
      })

      // the tool names pop in like stamps, each at its own slight angle
      gsap.from('.ending__chip', {
        scale: 0,
        rotate: () => gsap.utils.random(-14, 14),
        y: 18,
        duration: 0.9,
        stagger: 0.07,
        ease: 'back.out(2.2)',
        scrollTrigger: { trigger: '.ending__chips', start: 'top 85%' },
      })
      gsap.from('.ending__cta', {
        opacity: 0,
        y: 30,
        duration: 1.2,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.ending__cta', start: 'top 95%' },
      })
    },
    { scope: root },
  )

  const begin = () =>
    runTransition(() => {
      scrollToTarget(0, true)
    }, '')

  return (
    <section id="end" className="ending" data-theme="light" ref={root} aria-labelledby="end-title">
      <div className="ending__dome" />
      <div className="ending__content">
        <div className="ending__grid">
          <h2 id="end-title" className="ending__title display" data-skew>
            Nothing was <em>accomplished.</em>
          </h2>

          <div className="ending__says">
            <div className="ending__say">
              <i className="ending__rule" aria-hidden="true" />
              <p className="ending__text">
                Made by <span className="mark">Rohan</span>, one unhurried hour at a time.
              </p>
            </div>

            <div className="ending__say">
              <i className="ending__rule" aria-hidden="true" />
              <p className="ending__text">Built with</p>
              <ul className="ending__chips">
                {CHIPS.map((c) => (
                  <li key={c} className="ending__chip">
                    {c}
                  </li>
                ))}
              </ul>
            </div>

            <div className="ending__say">
              <i className="ending__rule" aria-hidden="true" />
              <p className="ending__text">
                To prove a website can have <span className="mark">no goal</span> and still be worth your time.
              </p>
            </div>
          </div>
        </div>

        <JokeRotator />

        <div className="ending__cta">
          <MagneticButton variant="solid" onClick={begin} cursorLabel="Again" className="ending__btn">
            Begin again ↑
          </MagneticButton>
        </div>
      </div>
    </section>
  )
}
