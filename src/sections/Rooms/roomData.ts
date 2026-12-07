import type { ModelKey } from '../../lib/models'

export type RevealKind = 'iris' | 'curtain' | 'blinds' | 'diagonal'

export interface RoomDef {
  id: string
  numeral: string
  name: string
  model: ModelKey
  reveal: RevealKind
  line: string
  /** one plain colour behind the object */
  bg: string
  /** colour of the accent light that kisses the object's edge */
  rim: string
}

export const ROOMS: readonly RoomDef[] = [
  {
    id: 'detour',
    numeral: 'I',
    name: 'The Detour',
    model: 'compass',
    reveal: 'iris',
    line: 'The needle points somewhere better than where you were going.',
    bg: '#c9f257',
    rim: '#ffffff',
  },
  {
    id: 'idle-hour',
    numeral: 'II',
    name: 'The Idle Hour',
    model: 'mantel',
    reveal: 'curtain',
    line: 'It told four generations the time. Nobody listened. That is the point.',
    bg: '#b9b1f5',
    rim: '#ffffff',
  },
  {
    id: 'snooze',
    numeral: 'III',
    name: 'The Snooze',
    model: 'alarm',
    reveal: 'blinds',
    line: 'Nine more minutes is not a delay. It is self-respect.',
    bg: '#a7d5ee',
    rim: '#ffffff',
  },
  {
    id: 'long-stare',
    numeral: 'IV',
    name: 'The Long Stare',
    model: 'lamp',
    reveal: 'diagonal',
    line: 'Nobody reads by it. It burns because staring at a flame is a plan.',
    bg: '#25215f',
    rim: '#c9f257',
  },
] as const

/** Mutable per-room channel: DOM events + ScrollTriggers write, the WebGL rig reads (no React renders). */
export interface RoomChannel {
  /** 0..1 progress of the panel through the viewport */
  p: number
  /** 0..1 how much of the entrance reveal has played */
  rev: number
  /** pointer inside the panel, -0.5..0.5 */
  mx: number
  my: number
  /** drag rotation in radians + angular velocity */
  yaw: number
  pitch: number
  vyaw: number
  dragging: boolean
}

export const makeChannel = (): RoomChannel => ({
  p: 0,
  rev: 0,
  mx: 0,
  my: 0,
  yaw: 0,
  pitch: 0,
  vyaw: 0,
  dragging: false,
})
