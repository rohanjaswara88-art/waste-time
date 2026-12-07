import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { useGLTF, View } from '@react-three/drei'
import { gsap, useGSAP } from '../../animations/gsapSetup'
import { revealText } from '../../animations/textAnimations'
import { getTier, prefersReducedMotion, webglAvailable } from '../../lib/device'
import { modelUrl } from '../../lib/models'
import RoomScene from './RoomScene'
import { makeChannel, ROOMS, type RoomDef } from './roomData'
import './rooms.css'

/** The cover that hides each object until its own, different entrance plays. */
function Shutters({ kind, numeral }: { kind: RoomDef['reveal']; numeral: string }) {
  if (kind === 'curtain') {
    return (
      <>
        <span className="shut shut--half shut--l" />
        <span className="shut shut--half shut--r" />
        <span className="shut__seam" />
      </>
    )
  }
  if (kind === 'blinds') {
    return (
      <span className="shut__blinds">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className="shut shut--strip" />
        ))}
      </span>
    )
  }
  return (
    <span className={`shut shut--${kind}`}>
      <span className="shut__numeral display">{numeral}</span>
    </span>
  )
}

export default function Rooms() {
  const root = useRef<HTMLElement>(null)
  const tier = useMemo(getTier, [])
  const channels = useRef(ROOMS.map(makeChannel)).current
  const [armed, setArmed] = useState(false)
  const [visible, setVisible] = useState(false)
  const [failed, setFailed] = useState(() => !webglAvailable())

  // Only wake the GPU when the gallery is close, and sleep again when it has passed.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const near = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setArmed(true)
          near.disconnect()
        }
      },
      { rootMargin: '120% 0px' },
    )
    const live = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '10% 0px' })
    near.observe(el)
    live.observe(el)
    return () => {
      near.disconnect()
      live.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!armed || failed) return
    ROOMS.forEach((r) => useGLTF.preload(modelUrl(r.model, tier)))
  }, [armed, failed, tier])

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const reduce = prefersReducedMotion()

      gsap.utils.toArray<HTMLElement>('.room', el).forEach((room, i) => {
        const def = ROOMS[i]
        const ch = channels[i]
        const q = gsap.utils.selector(room)

        // scroll position of the panel feeds the 3D rig (parallax rotation + dolly), scrubbed and free
        gsap.to(ch, {
          p: 1,
          ease: 'none',
          scrollTrigger: { trigger: room, start: 'top bottom', end: 'bottom top', scrub: 0.5 },
        })

        // text: a different treatment per room
        const by = (['chars', 'words', 'lines', 'chars'] as const)[i]
        revealText(q('.room__name'), {
          by,
          scrollTrigger: { trigger: room, start: 'top 68%' },
        })
        gsap.from(q('.room__line'), {
          opacity: 0,
          y: 34,
          duration: 1.3,
          stagger: 0.12,
          ease: 'expo.out',
          scrollTrigger: { trigger: room, start: 'top 62%' },
        })
        if (reduce) {
          ch.rev = 1
          gsap.set(q('.shut, .shut__seam, .shut__blinds'), { display: 'none' })
          return
        }

        // the entrance: the cover opens in this room's own way while the object spins into place
        const tl = gsap.timeline({
          paused: true,
          scrollTrigger: { trigger: room, start: 'top 70%', once: true, onEnter: () => tl.play() },
        })
        if (import.meta.env.DEV) {
          const w = window as unknown as { __roomTl?: gsap.core.Timeline[] }
          ;(w.__roomTl ??= [])[i] = tl
        }
        tl.fromTo(
          q('.room__stage'),
          { scale: 0.9, yPercent: 8 },
          { scale: 1, yPercent: 0, duration: 1.6, ease: 'expo.out' },
          0,
        )
        tl.to(ch, { rev: 1, duration: 2.6, ease: 'power3.out' }, 0.25)

        if (def.reveal === 'iris') {
          const hole = { r: 0 }
          const cover = q('.shut--iris')[0] as HTMLElement
          tl.to(
            hole,
            {
              r: 78,
              duration: 1.9,
              ease: 'expo.inOut',
              onUpdate: () => cover.style.setProperty('--r', `${hole.r}%`),
            },
            0.15,
          )
          tl.to(q('.shut__numeral'), { scale: 1.6, opacity: 0, duration: 1.2, ease: 'power2.in' }, 0.15)
        } else if (def.reveal === 'curtain') {
          tl.to(q('.shut--l'), { xPercent: -100, duration: 1.7, ease: 'expo.inOut' }, 0.2)
          tl.to(q('.shut--r'), { xPercent: 100, duration: 1.7, ease: 'expo.inOut' }, 0.2)
          tl.fromTo(q('.shut__seam'), { scaleY: 0, opacity: 1 }, { scaleY: 1, duration: 0.5, ease: 'power3.out' }, 0)
          tl.to(q('.shut__seam'), { opacity: 0, duration: 0.5 }, 0.9)
        } else if (def.reveal === 'blinds') {
          tl.to(
            q('.shut--strip'),
            {
              scaleY: 0,
              transformOrigin: (idx: number) => (idx % 2 ? '50% 0%' : '50% 100%'),
              duration: 1.3,
              ease: 'power4.inOut',
              stagger: { each: 0.09, from: 'center' },
            },
            0.15,
          )
        } else {
          tl.to(
            q('.shut--diagonal'),
            {
              clipPath: 'polygon(0% 0%, 0% 0%, 0% 0%, 0% 0%)',
              duration: 1.9,
              ease: 'expo.inOut',
            },
            0.15,
          )
          tl.to(q('.shut__numeral'), { xPercent: -40, opacity: 0, duration: 1.2, ease: 'power2.in' }, 0.15)
        }
      })
    },
    { scope: root, dependencies: [] },
  )

  // pointer: hover tilts the object, dragging turns it and lets go with inertia
  const move = (i: number) => (e: React.PointerEvent<HTMLElement>) => {
    const ch = channels[i]
    const r = e.currentTarget.getBoundingClientRect()
    const mx = (e.clientX - r.left) / r.width - 0.5
    const my = (e.clientY - r.top) / r.height - 0.5
    if (ch.dragging) {
      const dx = e.movementX
      ch.yaw += dx * 0.012
      ch.vyaw = dx * 0.012 * 60
      ch.pitch = Math.max(-0.7, Math.min(0.7, ch.pitch + e.movementY * 0.006))
    } else {
      gsap.to(ch, { mx, my, duration: 0.7, ease: 'power3.out', overwrite: 'auto' })
    }
  }
  const down = (i: number) => (e: React.PointerEvent<HTMLElement>) => {
    channels[i].dragging = true
    channels[i].vyaw = 0
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const up = (i: number) => (e: React.PointerEvent<HTMLElement>) => {
    channels[i].dragging = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }
  const leave = (i: number) => () => {
    if (!channels[i].dragging) gsap.to(channels[i], { mx: 0, my: 0, duration: 1.1, ease: 'power3.out', overwrite: 'auto' })
  }
  const key = (i: number) => (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') channels[i].vyaw -= 4
    else if (e.key === 'ArrowRight') channels[i].vyaw += 4
  }

  return (
    <section id="rooms" className="rooms" data-theme="dark" ref={root} aria-labelledby="rooms-title">
      {armed && !failed && (
        <Canvas
          className="rooms__canvas"
          frameloop={visible ? 'always' : 'never'}
          dpr={tier === 'low' ? 1 : [1, tier === 'high' ? 1.75 : 1.4]}
          gl={{ antialias: tier !== 'low', powerPreference: 'high-performance', alpha: true, stencil: false }}
          onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', () => setFailed(true))}
          aria-hidden="true"
        >
          <View.Port />
        </Canvas>
      )}
      <div className="rooms__inner">
        <h2 id="rooms-title" className="sr-only">
          The rooms: four objects
        </h2>

        {ROOMS.map((r, i) => (
          <article key={r.id} className={`room room--${i % 2 ? 'flip' : 'std'}`} aria-label={r.name}>
            <div className="room__panel" data-parallax={i % 2 ? 18 : 28}>
              <div className="room__stage">
                <View className="room__view" index={i + 1}>
                  {armed && !failed && <RoomScene kind={r.model} channel={channels[i]} tier={tier} bg={r.bg} rim={r.rim} />}
                </View>
                <div
                  className="room__frame"
                  role="img"
                  aria-label={`${r.name}: a 3D scan you can turn. Drag, or use the left and right arrow keys.`}
                  tabIndex={0}
                  data-cursor="drag"
                  data-cursor-label="Turn"
                  onPointerMove={move(i)}
                  onPointerDown={down(i)}
                  onPointerUp={up(i)}
                  onPointerCancel={up(i)}
                  onPointerLeave={leave(i)}
                  onKeyDown={key(i)}
                >
                  <span className="room__ghost display" aria-hidden="true">
                    {r.numeral}
                  </span>
                  <Shutters kind={r.reveal} numeral={r.numeral} />
                </div>
              </div>
            </div>

            <div className="room__text" data-parallax={i % 2 ? 40 : 24}>
              <h3 className="room__name display" data-skew>{r.name}</h3>
              <p className="room__line">{r.line}</p>
            </div>
          </article>
        ))}
      </div>

    </section>
  )
}
