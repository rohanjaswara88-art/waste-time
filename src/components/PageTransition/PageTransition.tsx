import { useEffect, useRef } from 'react'
import { gsap } from '../../animations/gsapSetup'
import { registerTransition } from '../../animations/transitions'
import { play } from '../../audio/soundEngine'
import { prefersReducedMotion } from '../../lib/device'
import './transition.css'

/** Five control points; x fixed, y animated 0..100 (percent of viewport). */
const XS = [0, 25, 50, 75, 100]
const STAGGER = [0.14, 0.07, 0, 0.07, 0.14]

/** Catmull-Rom → cubic Bézier so the leading edge reads as a liquid curve. */
function edgePath(ys: number[], anchor: 'top' | 'bottom'): string {
  const p = XS.map((x, i) => ({ x, y: ys[i] }))
  let d = `M${p[0].x},${p[0].y}`
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)]
    const p1 = p[i]
    const p2 = p[i + 1]
    const p3 = p[Math.min(p.length - 1, i + 2)]
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2.x},${p2.y}`
  }
  const edge = anchor === 'bottom' ? 100 : 0
  return `${d} L100,${edge} L0,${edge} Z`
}

export default function PageTransition() {
  const path = useRef<SVGPathElement>(null)
  const label = useRef<HTMLParagraphElement>(null)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ys = [120, 120, 120, 120, 120]
    const draw = (anchor: 'top' | 'bottom') => path.current?.setAttribute('d', edgePath(ys, anchor))

    const runner = async (mid: () => void | Promise<void>, text = 'the sand is falling') => {
      const el = root.current
      if (!el) return mid()
      if (label.current) label.current.textContent = text
      if (prefersReducedMotion()) {
        await mid()
        return
      }
      el.style.visibility = 'visible'
      play('whoosh')

      // Phase 1 — cover (anchored to the bottom, edge rises)
      ys.fill(120)
      draw('bottom')
      await new Promise<void>((res) => {
        const tl = gsap.timeline({ onComplete: res })
        ys.forEach((_, i) =>
          tl.to(ys, { [i]: -20, duration: 0.95, ease: 'expo.inOut', onUpdate: () => draw('bottom') }, STAGGER[i]),
        )
        tl.fromTo(label.current, { yPercent: 120, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out' }, 0.4)
      })

      await mid()
      await new Promise((r) => setTimeout(r, 260))

      // Phase 2 — reveal (anchored to the top, edge continues upward)
      ys.fill(120)
      draw('top')
      await new Promise<void>((res) => {
        const tl = gsap.timeline({ onComplete: res })
        tl.to(label.current, { yPercent: -120, opacity: 0, duration: 0.5, ease: 'expo.in' }, 0)
        ys.forEach((_, i) =>
          tl.to(ys, { [i]: -20, duration: 1.05, ease: 'expo.inOut', onUpdate: () => draw('top') }, 0.2 + STAGGER[i]),
        )
      })
      el.style.visibility = 'hidden'
    }

    registerTransition(runner)
    return () => registerTransition(null)
  }, [])

  return (
    <div className="transition" ref={root} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path ref={path} d={edgePath([120, 120, 120, 120, 120], 'bottom')} />
      </svg>
      <p className="transition__label mono" ref={label} />
    </div>
  )
}
