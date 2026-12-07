import { gsap, EASE, SplitText } from './gsapSetup'

export type SplitBy = 'chars' | 'words' | 'lines'

interface RevealOptions {
  by?: SplitBy
  delay?: number
  duration?: number
  stagger?: number
  scrollTrigger?: gsap.plugins.ScrollTriggerInstanceVars
}

/**
 * Masked split-text reveal (chars / words / lines rise out of a clip mask).
 * Call inside useGSAP so the split and tween are reverted automatically.
 */
export function revealText(el: gsap.DOMTarget, o: RevealOptions = {}): gsap.core.Tween {
  const by = o.by ?? 'words'
  const type = by === 'lines' ? 'lines' : `lines,${by}`
  const split = SplitText.create(el, { type, mask: 'lines' })
  const targets = by === 'chars' ? split.chars : by === 'words' ? split.words : split.lines
  return gsap.from(targets, {
    yPercent: 118,
    rotate: by === 'chars' ? 7 : 0,
    transformOrigin: '0% 100%',
    duration: o.duration ?? 1.25,
    ease: EASE.out,
    delay: o.delay ?? 0,
    stagger: o.stagger ?? (by === 'chars' ? 0.028 : by === 'words' ? 0.07 : 0.12),
    scrollTrigger: o.scrollTrigger,
  })
}

/** Words light up one by one as the reader scrolls (scrubbed). */
export function scrubWords(
  el: gsap.DOMTarget,
  trigger: gsap.plugins.ScrollTriggerInstanceVars,
  from = 0.14,
): gsap.core.Tween {
  const split = SplitText.create(el, { type: 'words' })
  return gsap.fromTo(
    split.words,
    { opacity: from },
    { opacity: 1, ease: 'none', stagger: 0.12, scrollTrigger: { scrub: 0.6, ...trigger } },
  )
}

const GLYPHS = '▪▫—·/\\+*×'

/** Text morph: scrambles from the current string into the next one. */
export function morphText(el: HTMLElement, next: string, duration = 0.75): gsap.core.Tween {
  const from = el.textContent ?? ''
  const state = { p: 0 }
  gsap.killTweensOf(state)
  return gsap.to(state, {
    p: 1,
    duration,
    ease: 'power2.inOut',
    onUpdate: () => {
      const len = Math.round(from.length + (next.length - from.length) * state.p)
      let out = ''
      for (let i = 0; i < len; i++) {
        const settled = i < state.p * len * 1.15
        out += settled ? (next[i] ?? '') : GLYPHS[(Math.random() * GLYPHS.length) | 0]
      }
      el.textContent = out
    },
    onComplete: () => {
      el.textContent = next
    },
  })
}
