import { getState, setState } from '../state/appState'

/**
 * Real loading progress: every heavy dependency registers a task and reports 0..1.
 * Overall progress is the mean of all tasks.
 */
const tasks = new Map<string, number>([
  ['fonts', 0],
  ['audio', 0],
  ['scene', 0],
])

export function registerTask(id: string): void {
  if (!tasks.has(id)) tasks.set(id, 0)
}

export function updateTask(id: string, value: number): void {
  tasks.set(id, Math.min(1, Math.max(tasks.get(id) ?? 0, value)))
  let sum = 0
  tasks.forEach((v) => (sum += v))
  const progress = sum / tasks.size
  setState({ progress })
  if (progress >= 0.999 && getState().phase === 'loading') setState({ phase: 'ready' })
}

export function loadFonts(): Promise<void> {
  const faces = [
    '800 1em "Bricolage Grotesque"',
    'italic 400 1em "Instrument Serif"',
    '400 1em "Hanken Grotesk"',
    '500 1em "Hanken Grotesk"',
    '400 1em "DM Mono"',
  ]
  registerTask('fonts')
  let done = 0
  const bump = () => updateTask('fonts', ++done / faces.length)
  const timeout = new Promise<void>((res) =>
    setTimeout(() => {
      updateTask('fonts', 1)
      res()
    }, 7000),
  )
  const all = Promise.all(faces.map((f) => document.fonts.load(f).then(bump, bump))).then(() => undefined)
  return Promise.race([all, timeout])
}
