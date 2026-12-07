import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from '../animations/gsapSetup'
import { scrollState } from '../state/appState'
import { clamp, prefersReducedMotion } from '../lib/device'
import { setEnergy } from '../audio/soundEngine'

let lenis: Lenis | null = null

export const getLenis = (): Lenis | null => lenis

export function scrollToTarget(target: string | number | HTMLElement, immediate = false): void {
  if (lenis) lenis.scrollTo(target, { duration: 1.8, immediate, easing: (t) => 1 - Math.pow(1 - t, 4) })
  else if (typeof target === 'number') window.scrollTo({ top: target })
  else {
    const el = typeof target === 'string' ? document.querySelector(target) : target
    el?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  }
}

/**
 * Lenis smooth scroll driven by the GSAP ticker so ScrollTrigger and the WebGL scenes
 * share one clock. Native scrolling is kept for touch and reduced-motion users.
 */
export function useSmoothScroll(enabled: boolean): void {
  useEffect(() => {
    scrollState.viewport = window.innerHeight
    let last = window.scrollY
    const onResize = () => (scrollState.viewport = window.innerHeight)
    const onScroll = () => (scrollState.y = window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)

    // smoothed velocity + scroll-energy for the audio bed
    // headings lean into the scroll: a few degrees of skew proportional to velocity, transform-only
    const skewing = !prefersReducedMotion()
    let skewSetters: Array<(v: number) => void> | null = null
    const track = () => {
      const dv = window.scrollY - last
      last = window.scrollY
      scrollState.velocity += (dv - scrollState.velocity) * 0.12
      setEnergy(Math.min(1, Math.abs(scrollState.velocity) / 60))
      if (!skewing) return
      skewSetters ??= gsap.utils
        .toArray<HTMLElement>('[data-skew]')
        .map((el) => gsap.quickSetter(el, 'skewY', 'deg') as (v: number) => void)
      const s = clamp(scrollState.velocity * -0.04, -3, 3)
      for (const set of skewSetters) set(s)
    }
    const resetSkew = () => (skewSetters = null)
    ScrollTrigger.addEventListener('refresh', resetSkew)
    gsap.ticker.add(track)

    let tick: ((t: number) => void) | null = null
    if (!prefersReducedMotion()) {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 })
      lenis.on('scroll', ScrollTrigger.update)
      tick = (t) => lenis?.raf(t * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
      if (!enabled) lenis.stop()
    }

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      ScrollTrigger.removeEventListener('refresh', resetSkew)
      gsap.ticker.remove(track)
      if (tick) gsap.ticker.remove(tick)
      lenis?.destroy()
      lenis = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!lenis) return
    if (enabled) lenis.start()
    else lenis.stop()
  }, [enabled])
}
