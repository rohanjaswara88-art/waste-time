/**
 * A falling-sand table: a cellular automaton on an integer grid, with two silver ledges for the sand to
 * pile on and spill over. Typed arrays only, two sub-steps per frame so grains fall briskly, and the
 * caller can stop stepping entirely once everything has settled.
 */
export const SAND_W = 200
export const SAND_H = 250

const W = SAND_W
const H = SAND_H
const N = W * H
const SHADES = 8
const MOVED = 0x80
const LEDGE_ROWS = 4

/** Lime family, deep to pale, so a heap reads as grains rather than a flat fill. */
const PALETTE: [number, number, number][] = [
  [140, 196, 30],
  [158, 210, 38],
  [176, 224, 52],
  [190, 233, 66],
  [201, 242, 87],
  [212, 246, 112],
  [222, 250, 142],
  [168, 214, 44],
]
const FALLING: [number, number, number] = [222, 250, 118]
const CHROME_TOP: [number, number, number] = [236, 240, 234]
const CHROME_BODY: [number, number, number] = [150, 156, 150]

export interface SandSim {
  /** advance one frame; returns how many grains moved */
  step(): number
  pour(x: number, y: number, amount: number): void
  /** a heavy handful dropped at once */
  burst(x: number, y: number): void
  /** open the floor for a while so the sand runs out */
  drain(seconds: number): void
  draining(): boolean
  poured(): number
  paint(out: Uint32Array, scale: number): void
}

const pack = (r: number, g: number, b: number): number =>
  (255 << 24) | (Math.min(255, Math.max(0, b)) << 16) | (Math.min(255, Math.max(0, g)) << 8) | Math.min(255, Math.max(0, r))

export function createSandSim(): SandSim {
  const solid = new Uint8Array(N)
  const sand = new Uint8Array(N) // 0 empty, else shade 1..SHADES, | MOVED while falling
  const depth = new Uint16Array(W)
  let poured = 0
  let drainUntil = 0
  let flip = false

  // two ledges, offset so a stream cascades left to right and back
  const ledges = [
    { x0: Math.round(W * 0.05), x1: Math.round(W * 0.6), y: Math.round(H * 0.4) },
    { x0: Math.round(W * 0.4), x1: Math.round(W * 0.95), y: Math.round(H * 0.7) },
  ]
  for (const l of ledges) {
    for (let r = 0; r < LEDGE_ROWS; r++) {
      for (let x = l.x0; x <= l.x1; x++) {
        const round = r === 0 || r === LEDGE_ROWS - 1
        if (round && (x - l.x0 < 2 || l.x1 - x < 2)) continue
        solid[(l.y + r) * W + x] = r === 0 ? 2 : 1
      }
    }
  }

  const free = (i: number): boolean => sand[i] === 0 && solid[i] === 0

  const drop = (x: number, y: number): boolean => {
    if (x < 1 || y < 0 || x >= W - 1 || y >= H) return false
    const i = y * W + x
    if (!free(i)) return false
    sand[i] = 1 + Math.floor(Math.random() * SHADES)
    poured++
    return true
  }

  const sub = (): number => {
    let moved = 0
    flip = !flip
    for (let y = H - 2; y >= 0; y--) {
      for (let k = 0; k < W; k++) {
        const x = flip ? k : W - 1 - k
        const i = y * W + x
        const v = sand[i]
        if (!v) continue
        const below = i + W
        let to = -1
        if (free(below)) to = below
        else {
          const a = Math.random() < 0.5 ? -1 : 1
          if (x + a >= 0 && x + a < W && free(below + a)) to = below + a
          else if (x - a >= 0 && x - a < W && free(below - a)) to = below - a
        }
        if (to < 0) {
          sand[i] = v & ~MOVED
          continue
        }
        sand[to] = (v & ~MOVED) | MOVED
        sand[i] = 0
        moved++
      }
    }
    if (performance.now() < drainUntil) {
      const row = (H - 1) * W
      for (let x = 0; x < W; x++) {
        if (sand[row + x] && Math.random() < 0.3) {
          sand[row + x] = 0
          moved++
        }
      }
    }
    return moved
  }

  return {
    step() {
      return sub() + sub()
    },
    pour(px, py, amount) {
      for (let n = 0; n < amount; n++) {
        const x = Math.round(px + (Math.random() - 0.5) * 6)
        const y = Math.round(py + (Math.random() - 0.5) * 3)
        drop(x, y)
      }
    },
    burst(px, py) {
      const r = 15
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy > r * r || Math.random() < 0.18) continue
          drop(Math.round(px) + dx, Math.round(py) + dy - r)
        }
      }
    },
    drain(seconds) {
      drainUntil = performance.now() + seconds * 1000
    },
    draining: () => performance.now() < drainUntil,
    poured: () => poured,
    paint(out, scale) {
      depth.fill(0)
      const S = scale
      const stride = W * S
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = y * W + x
          const v = sand[i]
          let c = 0
          if (v) {
            const d = depth[x]
            depth[x] = d + 1
            const [pr, pg, pb] = v & MOVED ? FALLING : PALETTE[(v & 0x7f) - 1]
            const open = y === 0 || (sand[i - W] === 0 && solid[i - W] === 0)
            const shade = 1 - Math.min(d, 46) / 46 * 0.38 + (open ? 0.2 : 0)
            const o = open ? 18 : 0
            if (S === 1) {
              c = pack(pr * shade + o, pg * shade + o, pb * shade + o)
            } else {
              for (let sy = 0; sy < S; sy++) {
                for (let sx = 0; sx < S; sx++) {
                  const n = (((x * 73856093) ^ ((y * S + sy) * 19349663) ^ ((x * S + sx) * 83492791)) & 15) - 8
                  out[(y * S + sy) * stride + x * S + sx] = pack(pr * shade + o + n, pg * shade + o + n, pb * shade + o + n * 0.5)
                }
              }
              continue
            }
          } else if (solid[i]) {
            depth[x] = 0
            const t = solid[i] === 2
            const [r, g, b] = t ? CHROME_TOP : CHROME_BODY
            c = pack(r, g, b)
          } else {
            depth[x] = 0
          }
          if (S === 1) out[i] = c
          else {
            for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) out[(y * S + sy) * stride + x * S + sx] = c
          }
        }
      }
    },
  }
}
