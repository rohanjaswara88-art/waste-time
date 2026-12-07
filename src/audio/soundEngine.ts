import { Howl, Howler } from 'howler'
import { getState, setState } from '../state/appState'
import { registerTask, updateTask } from '../lib/loader'
import { makeChime, makeDrone, makeHiss, makeHover, makeTick, makeWhoosh } from './synth'

export type Cue = 'tick' | 'hover' | 'whoosh' | 'chime'

const AMBIENT_VOL = 0.34
const HISS_BASE = 0.05

interface Bank {
  drone: Howl
  hiss: Howl
  cues: Record<Cue, Howl>
}

let bank: Bank | null = null

/** Builds every Howl and reports real load progress to the preloader. */
export function initSound(): Promise<void> {
  registerTask('audio')
  const urls = {
    drone: makeDrone(),
    hiss: makeHiss(),
    tick: makeTick(),
    hover: makeHover(),
    whoosh: makeWhoosh(),
    chime: makeChime(),
  }
  const total = Object.keys(urls).length
  let loaded = 0
  return new Promise((resolve) => {
    const make = (src: string, o: Partial<ConstructorParameters<typeof Howl>[0]> = {}) =>
      new Howl({
        src: [src],
        format: ['wav'],
        html5: false,
        preload: true,
        volume: 0,
        onload: () => {
          loaded++
          updateTask('audio', loaded / total)
          if (loaded === total) resolve()
        },
        onloaderror: () => {
          loaded++
          updateTask('audio', loaded / total)
          if (loaded === total) resolve()
        },
        ...o,
      })
    bank = {
      drone: make(urls.drone, { loop: true }),
      hiss: make(urls.hiss, { loop: true }),
      cues: {
        tick: make(urls.tick),
        hover: make(urls.hover),
        whoosh: make(urls.whoosh),
        chime: make(urls.chime),
      },
    }
  })
}

const CUE_VOL: Record<Cue, number> = { tick: 0.28, hover: 0.1, whoosh: 0.32, chime: 0.3 }

export function play(cue: Cue): void {
  if (!bank || !getState().sound) return
  const h = bank.cues[cue]
  h.volume(CUE_VOL[cue])
  h.play()
}

/** Must be called from a user gesture (the preloader's enter button). */
export function enableSound(): void {
  if (!bank) return
  void Howler.ctx?.resume?.()
  setState({ sound: true })
  const { drone, hiss } = bank
  if (!drone.playing()) drone.play()
  if (!hiss.playing()) hiss.play()
  drone.fade(drone.volume(), AMBIENT_VOL, 2400)
  hiss.fade(hiss.volume(), HISS_BASE, 2400)
}

export function disableSound(): void {
  if (!bank) return
  setState({ sound: false })
  bank.drone.fade(bank.drone.volume(), 0, 600)
  bank.hiss.fade(bank.hiss.volume(), 0, 600)
  window.setTimeout(() => {
    if (!getState().sound) {
      bank?.drone.pause()
      bank?.hiss.pause()
    }
  }, 700)
}

export function toggleSound(): void {
  if (getState().sound) disableSound()
  else enableSound()
}

/** Scroll energy 0..1 drives the sand hiss — the environment answers the visitor. */
export function setEnergy(e: number): void {
  if (!bank || !getState().sound) return
  bank.hiss.volume(HISS_BASE + Math.min(1, e) * 0.16)
}
