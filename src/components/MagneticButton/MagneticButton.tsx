import { useRef, type ReactNode, type MouseEventHandler } from 'react'
import { gsap, useGSAP } from '../../animations/gsapSetup'
import { isTouch, prefersReducedMotion } from '../../lib/device'
import { play } from '../../audio/soundEngine'
import './magnetic.css'

interface Props {
  children: ReactNode
  href?: string
  onClick?: MouseEventHandler<HTMLElement>
  variant?: 'solid' | 'ghost' | 'bare' | 'disc'
  /** 0–1: how far the inner layer travels toward the pointer. The hit area never moves. */
  strength?: number
  cursor?: string
  cursorLabel?: string
  className?: string
  ariaLabel?: string
  ariaPressed?: boolean
  ariaExpanded?: boolean
  type?: 'button' | 'submit'
}

/**
 * The outer element is a fixed hit-area; only the inner layer is pulled toward the
 * pointer, so a magnetic control can never slide out from under the cursor.
 */
export default function MagneticButton({
  children,
  href,
  onClick,
  variant = 'ghost',
  strength = 0.32,
  cursor = 'link',
  cursorLabel,
  className = '',
  ariaLabel,
  ariaPressed,
  ariaExpanded,
  type = 'button',
}: Props) {
  const outer = useRef<HTMLElement>(null)
  const inner = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const el = outer.current
      const layer = inner.current
      if (!el || !layer || isTouch() || prefersReducedMotion()) return
      const maxShift = 18
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect()
        const dx = e.clientX - (r.left + r.width / 2)
        const dy = e.clientY - (r.top + r.height / 2)
        gsap.to(layer, {
          x: Math.max(-maxShift, Math.min(maxShift, dx * strength)),
          y: Math.max(-maxShift, Math.min(maxShift, dy * strength)),
          duration: 0.5,
          ease: 'power3.out',
          overwrite: 'auto',
        })
      }
      const leave = () =>
        gsap.to(layer, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' })
      const enter = () => play('hover')
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerleave', leave)
      el.addEventListener('pointerenter', enter)
      return () => {
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerleave', leave)
        el.removeEventListener('pointerenter', enter)
      }
    },
    { scope: outer },
  )

  const common = {
    className: `mag mag--${variant} ${className}`,
    'data-magnetic': '',
    'data-cursor': cursor,
    'data-cursor-label': cursorLabel,
    'aria-label': ariaLabel,
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      play('tick')
      onClick?.(e)
    },
  }

  const content = (
    <span className="mag__inner" ref={inner}>
      {children}
    </span>
  )

  if (href) {
    return (
      <a {...common} href={href} ref={outer as React.RefObject<HTMLAnchorElement>}>
        {content}
      </a>
    )
  }
  return (
    <button
      {...common}
      type={type}
      aria-pressed={ariaPressed}
      aria-expanded={ariaExpanded}
      ref={outer as React.RefObject<HTMLButtonElement>}
    >
      {content}
    </button>
  )
}
