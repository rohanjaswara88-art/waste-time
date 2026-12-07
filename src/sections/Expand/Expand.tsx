import { useRef } from 'react'
import { ScrollTrigger, useGSAP } from '../../animations/gsapSetup'
import MagneticButton from '../../components/MagneticButton/MagneticButton'
import { scrollToTarget } from '../../hooks/useSmoothScroll'
import ScrollExpand from '../../vendor/reactbits/ScrollExpand'
import './expand.css'

const WIDE = `${import.meta.env.BASE_URL}img/watch-wide.webp`

/** The second slide, and the only place ScrollExpand is used: a small lime frame opens to full bleed. */
export default function Expand() {
  const root = useRef<HTMLElement>(null)

  // the surface flips from paper to dark once the frame has taken over the screen
  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      ScrollTrigger.create({
        trigger: el,
        start: () => `top+=${Math.round(window.innerHeight * 0.55)} top`,
        end: 'bottom top',
        invalidateOnRefresh: true,
        onToggle: (self) => {
          el.dataset.theme = self.isActive ? 'dark' : 'light'
        },
      })
    },
    { scope: root },
  )

  return (
    <section id="expand" className="expand paper" data-theme="light" ref={root} aria-label="The collection">
      <ScrollExpand
        src={WIDE}
        alt="A silver pocket watch, close up"
        title="Take your time."
        startWidth={40}
        startHeight={58}
        startRadius={30}
        endRadius={0}
        mediaZoom={1.3}
        scrollDistance={1.3}
        holdDistance={0.45}
        smoothing={0.12}
        overlayScrim={0.5}
        useWindowScroll
      >
        <div className="expand__copy">
          <h2 className="expand__title display">
            Four objects that <span className="mark">lost the argument</span> with the clock.
          </h2>
          <MagneticButton variant="solid" onClick={() => scrollToTarget('#rooms')} cursorLabel="Enter">
            Enter the rooms
          </MagneticButton>
        </div>
      </ScrollExpand>
    </section>
  )
}
