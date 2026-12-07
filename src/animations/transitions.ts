/**
 * Page-transition bus. The <PageTransition/> component registers its runner;
 * anything (nav, ending button, preloader) can then trigger an organic wipe.
 *   mid()  runs while the screen is fully covered.
 */
export type TransitionRunner = (mid: () => void | Promise<void>, label?: string) => Promise<void>

let runner: TransitionRunner | null = null
let busy = false

export function registerTransition(r: TransitionRunner | null): void {
  runner = r
}

export function isTransitioning(): boolean {
  return busy
}

export async function runTransition(mid: () => void | Promise<void>, label?: string): Promise<void> {
  if (busy) return
  busy = true
  try {
    if (runner) await runner(mid, label)
    else await mid()
  } finally {
    busy = false
  }
}
