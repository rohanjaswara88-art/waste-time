import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { Box3, Color, MeshPhysicalMaterial, Object3D, Vector3, type Material, type Mesh } from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'

interface Props {
  url: string
  /** target size (world units) of the model's largest dimension */
  size: number
  /** named nodes are handed back so callers can animate hands, needles and lids */
  onNodes?: (nodes: Record<string, Object3D>) => void
  envIntensity?: number
}

/** Glass in these scans ships as a transmission/blend material, which is costly and shimmers on phones. */
function cheapGlass(m: Material): Material {
  const g = new MeshPhysicalMaterial({
    color: new Color('#cfe9ee'),
    transparent: true,
    opacity: 0.09,
    roughness: 0.03,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.4,
    depthWrite: false,
  })
  g.name = m.name
  return g
}

/** The scans are brass and amber; the site is chrome + lime, so pull the albedo most of the way to cool grey. */
function coolAlbedo(m: MeshPhysicalMaterial): void {
  if (m.userData.cooled) return
  m.userData.cooled = true
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lum) * vec3(0.9, 0.99, 1.02), 0.62);`,
    )
  }
  m.customProgramCacheKey = () => 'cool-albedo'
  m.needsUpdate = true
}

/**
 * Loads a glTF, centres + scales it into a unit box, and swaps glass for a stable cheap shell.
 * The scene is cloned so the same file can appear in more than one place.
 */
export default function Model({ url, size, onNodes, envIntensity = 1 }: Props) {
  const gltf = useGLTF(url)
  const { root, scale, offset } = useMemo(() => {
    const clone = cloneSkinned(gltf.scene) as Object3D
    clone.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      const next = mats.map((m) => {
        if (/glass|flame/i.test(m.name) || (m as MeshPhysicalMaterial).transmission > 0) {
          return /flame/i.test(m.name) ? m : cheapGlass(m)
        }
        const std = m as MeshPhysicalMaterial
        std.envMapIntensity = envIntensity
        if (std.map) std.map.anisotropy = 8
        coolAlbedo(std)
        return m
      })
      mesh.material = Array.isArray(mesh.material) ? next : next[0]
      mesh.castShadow = false
      mesh.receiveShadow = false
    })
    clone.updateMatrixWorld(true)
    const box = new Box3().setFromObject(clone)
    const dim = box.getSize(new Vector3())
    const c = box.getCenter(new Vector3())
    return {
      root: clone,
      scale: size / Math.max(dim.x, dim.y, dim.z),
      offset: c.multiplyScalar(-1),
    }
  }, [gltf.scene, size, envIntensity])

  useEffect(() => {
    if (!onNodes) return
    const nodes: Record<string, Object3D> = {}
    root.traverse((o) => {
      if (o.name) nodes[o.name] = o
    })
    onNodes(nodes)
  }, [root, onNodes])

  return (
    <group scale={scale}>
      <primitive object={root} position={offset} />
    </group>
  )
}
