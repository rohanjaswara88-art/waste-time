import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)

/** Timing standards — keep in sync with variables.css */
export const EASE = {
  out: 'expo.out',
  soft: 'power3.out',
  inOut: 'expo.inOut',
  organic: 'sine.inOut',
} as const

if (import.meta.env.DEV) (window as unknown as { __gsap: typeof gsap }).__gsap = gsap

export { gsap, ScrollTrigger, SplitText, useGSAP }
