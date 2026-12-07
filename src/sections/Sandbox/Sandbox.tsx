import { useEffect, useMemo, useRef } from 'react'
import { gsap, useGSAP } from '../../animations/gsapSetup'
import { revealText } from '../../animations/textAnimations'
import { play } from '../../audio/soundEngine'
import MagneticButton from '../../components/MagneticButton/MagneticButton'
import { getTier, prefersReducedMotion } from '../../lib/device'
import { SAND_H, SAND_W, createSandSim } from '../../lib/sandSim'
import './sandbox.css'

const DOUBLE_MS = 330
const DOUBLE_PX = 36
const POUR_PER_FRAME = 9
const DRAIN_SECONDS = 3.2

/** A table of sand: hold to pour a stream, double-click to drop a heap, drain it to start again. */
export default function Sandbox() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const counter = useRef<HTMLSpanElement>(null)
  const drainRef = useRef<() => void>(() => {})
  const scale = useMemo(() => (getTier() === 'low' ? 1 : 2), [])

  useEffect(() => {
    const cv = canvas.current
    const box = stage.current
    if (!cv || !box) return
    const ctx = cv.getContext('2d', { alpha: true })
    if (!ctx) return
    const sim = createSandSim()
    const img = ctx.createImageData(SAND_W * scale, SAND_H * scale)
    const buf = new Uint32Array(img.data.buffer)

    let pointer: { x: number; y: number } | null = null
    let visible = false
    let intro = 0
    let hot = 0 // frames left to keep painting after the last movement
    let raf = 0
    let shown = -1
    let lastTap = { t: 0, x: 0, y: 0 }

    drainRef.current = () => {
      sim.drain(DRAIN_SECONDS)
      play('whoosh')
      hot = 240
    }

    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible) return
      if (intro > 0) {
        intro--
        sim.pour(SAND_W * 0.3, 4, 12)
        hot = 120
      }
      if (pointer) {
        sim.pour(pointer.x, pointer.y, POUR_PER_FRAME)
        hot = 120
      }
      if (hot <= 0 && !sim.draining()) return
      const moved = sim.step()
      hot = moved > 0 || pointer || sim.draining() ? Math.max(hot, 30) : hot - 1
      sim.paint(buf, scale)
      ctx.putImageData(img, 0, 0)
      const n = sim.poured()
      if (n !== shown && counter.current) {
        counter.current.textContent = n.toLocaleString()
        shown = n
      }
    }
    raf = requestAnimationFrame(loop)

    const io = new IntersectionObserver(
      ([e]) => {
        const was = visible
        visible = e.isIntersecting
        if (visible && !was && shown < 0) intro = prefersReducedMotion() ? 0 : 55
        if (visible) hot = Math.max(hot, 10)
      },
      { threshold: 0.2 },
    )
    io.observe(cv)

    const toCell = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      return {
        x: Math.min(SAND_W - 2, Math.max(1, ((e.clientX - r.left) / r.width) * SAND_W)),
        y: Math.min(SAND_H - 2, Math.max(1, ((e.clientY - r.top) / r.height) * SAND_H)),
      }
    }
    const down = (e: PointerEvent) => {
      const c = toCell(e)
      const now = performance.now()
      const close = Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < DOUBLE_PX
      if (now - lastTap.t < DOUBLE_MS && close) {
        sim.burst(c.x, c.y)
        play('tick')
        hot = 200
        lastTap = { t: 0, x: 0, y: 0 }
        gsap.fromTo(box, { y: 0 }, { y: 7, duration: 0.07, yoyo: true, repeat: 3, ease: 'power1.inOut', overwrite: true, clearProps: 'y' })
      } else {
        lastTap = { t: now, x: e.clientX, y: e.clientY }
      }
      pointer = c
      cv.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (pointer) pointer = toCell(e)
    }
    const up = () => {
      pointer = null
    }
    cv.addEventListener('pointerdown', down)
    cv.addEventListener('pointermove', move)
    cv.addEventListener('pointerup', up)
    cv.addEventListener('pointercancel', up)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      cv.removeEventListener('pointerdown', down)
      cv.removeEventListener('pointermove', move)
      cv.removeEventListener('pointerup', up)
      cv.removeEventListener('pointercancel', up)
    }
  }, [scale])

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      revealText('.sandbox__title', { by: 'words', scrollTrigger: { trigger: el, start: 'top 65%' } })
      if (prefersReducedMotion()) return
      gsap.from('.sandbox__panel', {
        opacity: 0,
        y: 70,
        scale: 0.94,
        duration: 1.5,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 60%' },
      })
      gsap.from('.sandbox__count, .sandbox__actions', {
        opacity: 0,
        y: 28,
        duration: 1.2,
        stagger: 0.12,
        ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 55%' },
      })
    },
    { scope: root },
  )

  return (
    <section id="sandbox" className="sandbox" data-theme="dark" ref={root} aria-labelledby="sandbox-title">
      <div className="sandbox__copy">
        <h2 id="sandbox-title" className="sandbox__title display h2">
          Pour some <span className="mark">time</span>.
        </h2>
        <p className="lead dim">Hold to pour. Double-click to drop a heap.</p>
        <p className="sandbox__count display">
          <span ref={counter}>0</span>
          <em> grains</em>
        </p>
        <div className="sandbox__actions">
          <MagneticButton variant="solid" onClick={() => drainRef.current()} cursorLabel="Drain">
            Drain it
          </MagneticButton>
        </div>
      </div>

      <div className="sandbox__stage" data-no-ghost>
        <div className="sandbox__panel" ref={stage}>
          <canvas
            ref={canvas}
            width={SAND_W * scale}
            height={SAND_H * scale}
            className="sandbox__canvas"
            data-cursor="view"
            data-cursor-label="Pour"
            role="img"
            aria-label="A table of sand. Hold to pour, double-click to drop a heap."
          />
        </div>
      </div>
    </section>
  )
}
