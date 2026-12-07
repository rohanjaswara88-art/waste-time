import { lazy, Suspense, useEffect } from 'react'
import { ScrollTrigger } from './animations/gsapSetup'
import GhostLayer from './components/GhostLayer/GhostLayer'
import Navigation from './components/Navigation/Navigation'
import PageTransition from './components/PageTransition/PageTransition'
import Preloader from './components/Preloader/Preloader'
import ScrollLine from './components/ScrollLine/ScrollLine'
import { useSectionTheme } from './hooks/useSectionTheme'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import { boot } from './lib/boot'
import Ending from './sections/Ending/Ending'
import Expand from './sections/Expand/Expand'
import Hero from './sections/Hero/Hero'
import Sandbox from './sections/Sandbox/Sandbox'
import { useAppState } from './state/appState'

// three.js + drei live in this chunk, so the landing (pure 2D shaders) paints without them
const Rooms = lazy(() => import('./sections/Rooms/Rooms'))

export default function App() {
  const phase = useAppState((s) => s.phase)
  useSmoothScroll(phase === 'entered')
  useSectionTheme(phase === 'entered')

  useEffect(() => {
    void boot()
  }, [])

  // Pin spacing is measured against final layout; refresh once everything is mounted + after fonts.
  useEffect(() => {
    if (phase !== 'entered') return
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 400)

    // Late layout shifts (counters, typed text, fonts) would leave scroll triggers stale: re-measure,
    // debounced, whenever the page's total height genuinely changes.
    let last = document.documentElement.scrollHeight
    let timer = 0
    const ro = new ResizeObserver(() => {
      const h = document.documentElement.scrollHeight
      if (Math.abs(h - last) < 4) return
      last = h
      window.clearTimeout(timer)
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 250)
    })
    ro.observe(document.body)
    return () => {
      window.clearTimeout(id)
      window.clearTimeout(timer)
      ro.disconnect()
    }
  }, [phase])

  return (
    <>
      <a className="skip-link" href="#rooms">
        Skip to the rooms
      </a>
      <Navigation />
      <ScrollLine />
      <main className="page">
        <Hero />
        <Expand />
        <Suspense
          fallback={<section id="rooms" data-theme="dark" style={{ minHeight: '320vh', background: 'var(--ink)' }} aria-hidden="true" />}
        >
          <Rooms />
        </Suspense>
        <Sandbox />
        <Ending />
      </main>
      <PageTransition />
      <Preloader />
      <GhostLayer />
    </>
  )
}
