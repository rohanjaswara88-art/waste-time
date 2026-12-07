import { useEffect } from 'react'
import { getState, setState } from '../state/appState'

/** Reads which surface (`data-theme`) sits under the viewport's centre line, a few times a second. */
export function useSectionTheme(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return
    let last = 0
    const read = () => {
      const now = performance.now()
      if (now - last < 90) return
      last = now
      const el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
      const t = (el?.closest('[data-theme]') as HTMLElement | null)?.dataset.theme
      if ((t === 'light' || t === 'dark') && t !== getState().theme) {
        setState({ theme: t })
        document.documentElement.dataset.theme = t
      }
    }
    read()
    window.addEventListener('scroll', read, { passive: true })
    window.addEventListener('resize', read)
    const id = window.setInterval(read, 400)
    return () => {
      window.removeEventListener('scroll', read)
      window.removeEventListener('resize', read)
      window.clearInterval(id)
    }
  }, [enabled])
}
