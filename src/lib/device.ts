export type Tier = 'high' | 'mid' | 'low'

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const isTouch = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(hover: none), (pointer: coarse)').matches

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/** Rough device-class detection used to scale 3D quality. */
export function getTier(): Tier {
  if (typeof window === 'undefined') return 'mid'
  const forced = new URLSearchParams(window.location.search).get('tier')
  if (forced === 'high' || forced === 'mid' || forced === 'low') return forced
  const nav = navigator as Navigator & { deviceMemory?: number }
  const cores = nav.hardwareConcurrency ?? 4
  const mem = nav.deviceMemory ?? 4
  if (isTouch() || window.innerWidth < 700) return 'low'
  if (cores >= 8 && mem >= 8) return 'high'
  if (cores >= 4) return 'mid'
  return 'low'
}

export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v))
export const smoothstep = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export const damp = (a: number, b: number, lambda: number, dt: number): number =>
  a + (b - a) * (1 - Math.exp(-lambda * dt))
