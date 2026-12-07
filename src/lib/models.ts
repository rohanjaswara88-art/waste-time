import type { Tier } from './device'

/** Free CC0 scanned models from Poly Haven (see ASSETS.md). Textures are tiered for phones. */
export type ModelKey = 'watch' | 'compass' | 'mantel' | 'alarm' | 'lamp'

const base = import.meta.env.BASE_URL

export function modelUrl(key: ModelKey, tier: Tier): string {
  switch (key) {
    case 'watch': {
      const r = tier === 'high' ? '2k' : '1k'
      return `${base}models/pocket_watch/${r}/pocket_watch_${r}.gltf`
    }
    case 'compass':
      return `${base}models/seadogs_compass/1k/seadogs_compass_1k.gltf`
    case 'mantel':
      return `${base}models/mantel_clock_01/1k/mantel_clock_01_1k.gltf`
    case 'alarm':
      return `${base}models/alarm_clock_01/1k/alarm_clock_01_1k.gltf`
    case 'lamp':
      return `${base}models/vintage_oil_lamp/1k/vintage_oil_lamp_1k.gltf`
  }
}

export const HDRI_URL = `${base}hdri/studio.hdr`
