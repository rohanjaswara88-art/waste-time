import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from '../../animations/gsapSetup'
import { clamp } from '../../lib/device'
import { useAppState } from '../../state/appState'
import './line.css'

/** Where the pen tip sits in the viewport, as a fraction of its height. */
const TIP = 0.7
const STEP_PX = 6

interface Built {
  main: string
  sketch: string
  cumMain: Float32Array
  cumSketch: Float32Array
  samples: number
}

/** A smooth random function of s in [0,1]: knots every `gap`, eased between, so the pen drifts left and right. */
function makeDrift(rand: () => number, gap: number) {
  const n = Math.ceil(1 / gap) + 2
  const k = Array.from({ length: n }, () => rand())
  return (s: number) => {
    const f = s / gap
    const i = Math.floor(f)
    const t = f - i
    const e = t * t * (3 - 2 * t)
    return k[i] * (1 - e) + k[i + 1] * e
  }
}

/**
 * The page-long pen line. The path is laid out once in document space (top to bottom, wandering the full
 * width, looping now and then) and drawn only as far as the scroll position has reached. Only the dash
 * offset and one translate change while scrolling.
 */
function build(W: number, H: number, vh: number, small: boolean): Built {
  const maxScroll = Math.max(1, H - vh)
  const samples = Math.max(200, Math.round((maxScroll + vh) / STEP_PX))
  const rand = Math.random
  const drift = makeDrift(rand, 0.07)
  const fine = makeDrift(rand, 0.018)
  const margin = Math.min(48, W * 0.06)
  const span = W - margin * 2

  // loops: a circular scribble at a few random places, never overlapping
  const loops: { at: number; len: number; r: number; turns: number }[] = []
  const count = small ? 4 : 7
  for (let i = 0; i < count; i++) {
    const at = (i + 0.35 + rand() * 0.4) / count
    loops.push({
      at: clamp(at, 0.06, 0.93),
      len: 0.03 + rand() * 0.02,
      r: (small ? 44 : 70) + rand() * (small ? 26 : 60),
      turns: rand() < 0.35 ? 2 : 1,
    })
  }

  const point = (s: number, jitter: number) => {
    let x = margin + span * drift(s) + (fine(s) - 0.5) * 70 * (small ? 0.5 : 1)
    let y = s * maxScroll + TIP * vh
    for (const l of loops) {
      const u = (s - l.at) / l.len
      if (u <= 0 || u >= 1) continue
      const env = Math.sin(u * Math.PI)
      const th = u * Math.PI * 2 * l.turns
      x += Math.sin(th) * l.r * Math.min(1, env * 2.2)
      y += (1 - Math.cos(th)) * l.r * 0.9 * Math.min(1, env * 2.2)
    }
    // hand tremor, and a second pass that never quite retraces the first
    x += Math.sin(s * 900) * 1.4 + jitter * Math.sin(s * 211 + 1.7)
    y += Math.cos(s * 760) * 1.2 + jitter * Math.cos(s * 173)
    return [clamp(x, 6, W - 6), y] as const
  }

  const line = (jitter: number, lag: number) => {
    const cum = new Float32Array(samples + 1)
    let d = ''
    let px = 0
    let py = 0
    for (let i = 0; i <= samples; i++) {
      const s = clamp(i / samples - lag, 0, 1)
      const [x, y] = point(s, jitter)
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
      if (i) cum[i] = cum[i - 1] + Math.hypot(x - px, y - py)
      px = x
      py = y
    }
    return { d, cum }
  }

  const a = line(0, 0)
  const b = line(7, 0.006)
  return { main: a.d, sketch: b.d, cumMain: a.cum, cumSketch: b.cum, samples }
}

/** Length along `cum` for a fractional sample position. */
const lengthAt = (cum: Float32Array, pos: number): number => {
  const i = Math.min(cum.length - 2, Math.max(0, Math.floor(pos)))
  return cum[i] + (cum[i + 1] - cum[i]) * (pos - i)
}

export default function ScrollLine() {
  const group = useRef<SVGGElement>(null)
  const main = useRef<SVGPathElement>(null)
  const sketch = useRef<SVGPathElement>(null)
  const theme = useAppState((s) => s.theme)

  useEffect(() => {
    const g = group.current
    const a = main.current
    const b = sketch.current
    if (!g || !a || !b) return
    let built: Built | null = null
    let maxScroll = 1
    const shown = { s: 0 }
    let lastY = -1
    let lastS = -1

    const paint = () => {
      if (!built) return
      const y = window.scrollY
      if (y !== lastY) {
        g.setAttribute('transform', `translate(0 ${(-y).toFixed(1)})`)
        lastY = y
      }
      if (shown.s === lastS) return
      lastS = shown.s
      const pos = shown.s * built.samples
      const la = lengthAt(built.cumMain, pos)
      const lb = lengthAt(built.cumSketch, pos)
      a.style.strokeDashoffset = `${built.cumMain[built.samples] - la}`
      b.style.strokeDashoffset = `${built.cumSketch[built.samples] - lb}`
    }

    const layout = () => {
      const W = window.innerWidth
      const vh = window.innerHeight
      const H = document.documentElement.scrollHeight
      maxScroll = Math.max(1, H - vh)
      built = build(W, H, vh, W < 760)
      a.setAttribute('d', built.main)
      b.setAttribute('d', built.sketch)
      a.style.strokeDasharray = `${built.cumMain[built.samples]}`
      b.style.strokeDasharray = `${built.cumSketch[built.samples]}`
      shown.s = clamp(window.scrollY / maxScroll, 0, 1)
      lastS = -1
      lastY = -1
      paint()
    }

    layout()
    const onTick = () => {
      if (!built) return
      const target = clamp(window.scrollY / maxScroll, 0, 1)
      // the ink follows the scroll a beat behind, so the pen feels like it is being dragged
      shown.s += (target - shown.s) * 0.12
      if (Math.abs(target - shown.s) < 0.00002) shown.s = target
      paint()
    }
    gsap.ticker.add(onTick)

    let timer = 0
    const relayout = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(layout, 250)
    }
    window.addEventListener('resize', relayout)
    ScrollTrigger.addEventListener('refreshInit', relayout)
    return () => {
      gsap.ticker.remove(onTick)
      window.clearTimeout(timer)
      window.removeEventListener('resize', relayout)
      ScrollTrigger.removeEventListener('refreshInit', relayout)
    }
  }, [])

  return (
    <div className={`pen pen--${theme}`} data-intro aria-hidden="true">
      <svg width="100%" height="100%">
        <g ref={group}>
          <path ref={sketch} className="pen__path pen__path--sketch" />
          <path ref={main} className="pen__path pen__path--main" />
        </g>
      </svg>
    </div>
  )
}
