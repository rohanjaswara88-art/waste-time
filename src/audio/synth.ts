/**
 * Offline sound synthesis: every sound is generated in code and wrapped as a WAV blob,
 * so there are no audio files to license, host or break. Howler plays the blobs.
 */
const RATE = 22050
const TAU = Math.PI * 2

function toWavUrl(samples: Float32Array): string {
  const buf = new ArrayBuffer(44 + samples.length * 2)
  const v = new DataView(buf)
  const w = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)))
  w(0, 'RIFF')
  v.setUint32(4, 36 + samples.length * 2, true)
  w(8, 'WAVE')
  w(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, RATE, true)
  v.setUint32(28, RATE * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  w(36, 'data')
  v.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    v.setInt16(44 + i * 2, s * 32767, true)
  }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

/** 14 s seamless drone: every partial completes an integer number of cycles over the loop. */
export function makeDrone(): string {
  const T = 14
  const n = RATE * T
  const out = new Float32Array(n)
  // [frequency (Hz, multiples of 1/T), amplitude, slow-LFO cycles per loop]
  const partials: Array<[number, number, number]> = [
    [55, 0.5, 1],
    [55.0714, 0.4, 2],
    [82.5, 0.3, 1],
    [110, 0.22, 3],
    [110.1428, 0.2, 2],
    [164.9286, 0.1, 4],
    [329.8571, 0.045, 3],
    [659.2857, 0.02, 5],
  ]
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    let s = 0
    for (const [f, a, lfo] of partials) {
      const m = 0.6 + 0.4 * Math.sin(TAU * lfo * (t / T) + f)
      s += Math.sin(TAU * f * t) * a * m
    }
    out[i] = s * 0.32
  }
  return toWavUrl(out)
}

/** Soft sand-hiss loop: filtered noise with an equal-power seam crossfade. */
export function makeHiss(): string {
  const L = RATE * 6
  const X = RATE * 1
  const raw = new Float32Array(L + X)
  let lp = 0
  let hp = 0
  for (let i = 0; i < raw.length; i++) {
    const white = Math.random() * 2 - 1
    lp += (white - lp) * 0.35
    hp += (lp - hp) * 0.02
    raw[i] = (lp - hp) * 0.7
  }
  const out = new Float32Array(L)
  for (let i = 0; i < L; i++) {
    if (i < X) {
      const t = i / X
      out[i] = raw[i] * Math.sin((t * Math.PI) / 2) + raw[L + i] * Math.cos((t * Math.PI) / 2)
    } else out[i] = raw[i]
  }
  return toWavUrl(out)
}

export function makeTick(): string {
  const n = Math.floor(RATE * 0.09)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    out[i] = (Math.sin(TAU * 1900 * t) * 0.6 + (Math.random() * 2 - 1) * 0.25) * Math.exp(-t * 90)
  }
  return toWavUrl(out)
}

export function makeHover(): string {
  const n = Math.floor(RATE * 0.16)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const f = 520 + 160 * (t / 0.16)
    out[i] = Math.sin(TAU * f * t) * Math.exp(-t * 28) * 0.4
  }
  return toWavUrl(out)
}

export function makeWhoosh(): string {
  const dur = 1.1
  const n = Math.floor(RATE * dur)
  const out = new Float32Array(n)
  let lp = 0
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    const k = Math.sin((Math.PI * t) / dur)
    const cutoff = 0.02 + 0.5 * k * k
    lp += ((Math.random() * 2 - 1) - lp) * cutoff
    out[i] = lp * k * 1.3
  }
  return toWavUrl(out)
}

export function makeChime(): string {
  const dur = 2.4
  const n = Math.floor(RATE * dur)
  const out = new Float32Array(n)
  const notes = [392, 587.33, 783.99, 1174.66]
  for (let i = 0; i < n; i++) {
    const t = i / RATE
    let s = 0
    notes.forEach((f, k) => {
      const start = k * 0.09
      if (t > start) s += Math.sin(TAU * f * (t - start)) * Math.exp(-(t - start) * (2.2 + k * 0.7)) * (0.34 - k * 0.05)
    })
    out[i] = s
  }
  return toWavUrl(out)
}
