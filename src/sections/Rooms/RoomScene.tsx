import { Suspense, useCallback, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, PerspectiveCamera } from '@react-three/drei'
import { Quaternion, Vector3, type Group, type Object3D, type PointLight } from 'three'
import { clamp, damp } from '../../lib/device'
import { HDRI_URL, modelUrl, type ModelKey } from '../../lib/models'
import type { Tier } from '../../lib/device'
import Model from '../../scenes/shared/Model'
import type { RoomChannel } from './roomData'

interface Props {
  kind: ModelKey
  channel: RoomChannel
  tier: Tier
  bg: string
  rim: string
}

const SIZE: Record<ModelKey, number> = { watch: 3, compass: 2.75, mantel: 3.3, alarm: 3.3, lamp: 3.3 }

const AX_X = new Vector3(1, 0, 0)
const AX_Y = new Vector3(0, 1, 0)
const tmpQ = new Quaternion()

/** One object, one view. Reads its channel every frame; React never re-renders for motion. */
function Rig({ kind, channel, tier }: Pick<Props, 'kind' | 'channel' | 'tier'>) {
  const group = useRef<Group>(null)
  const light = useRef<PointLight>(null)
  const nodes = useRef<Record<string, Object3D>>({})
  const base = useRef<Record<string, Quaternion>>({})
  const aspect = useThree((st) => st.size.width / Math.max(1, st.size.height))

  const onNodes = useCallback((n: Record<string, Object3D>) => {
    nodes.current = n
    Object.entries(n).forEach(([k, o]) => (base.current[k] = o.quaternion.clone()))
  }, [])

  useFrame((state, dtRaw) => {
    const g = group.current
    if (!g) return
    const dt = Math.min(dtRaw, 0.05)
    const c = channel
    const t = state.clock.elapsedTime

    // drag inertia, then settle back to face the visitor
    if (!c.dragging) {
      c.yaw += c.vyaw * dt
      c.vyaw *= Math.pow(0.9, dt * 60)
      c.yaw = damp(c.yaw, 0, 0.9, dt)
      c.pitch = damp(c.pitch, 0, 1.4, dt)
    }

    const rev = c.rev
    const grow = 0.78 + 0.22 * (1 - Math.pow(1 - rev, 3))
    const entrance = (1 - rev) * (1 - rev) * Math.PI * 1.1
    const scroll = (c.p - 0.5) * 1.3

    // narrow panels (phones) get a smaller object so nothing clips the frame
    g.scale.setScalar(grow * clamp(aspect / 1.15, 0.68, 1))
    g.position.y = Math.sin(t * 0.8 + kind.length) * 0.05
    g.rotation.set(
      c.pitch - c.my * 0.28 + (kind === 'compass' ? Math.PI / 2 - 0.18 : 0) + Math.sin(t * 0.5) * 0.02,
      c.yaw + c.mx * 0.5 + scroll * (kind === 'compass' ? 0.5 : 0.9) + entrance + Math.sin(t * 0.37) * 0.05,
      kind === 'compass' ? scroll * 0.4 : 0,
    )

    // each object gets its own small piece of life
    const n = nodes.current
    const b = base.current
    const spin = (key: string, axis: Vector3, angle: number) => {
      const o = n[key]
      const q = b[key]
      if (!o || !q) return
      o.quaternion.copy(q).multiply(tmpQ.setFromAxisAngle(axis, angle))
    }
    if (kind === 'compass') {
      // the needle never settles: it wanders, sulks, and changes its mind
      const wander = Math.sin(t * 0.9) * 1.2 + Math.sin(t * 2.3 + 1) * 0.35 + c.yaw * 2 + (1 - rev) * 8
      const o = n.seadogs_compass_needle
      if (o) o.rotation.y = Math.PI / 4 + wander
    } else if (kind === 'alarm') {
      const now = new Date()
      const sec = now.getSeconds() + now.getMilliseconds() / 1000
      const min = now.getMinutes() + sec / 60
      const hr = (now.getHours() % 12) + min / 60
      spin('second_hand', AX_X, -(Math.floor(sec) + Math.min(1, (sec % 1) * 6)) * (Math.PI / 30))
      spin('minute_hand', AX_Y, -(min / 60) * Math.PI * 2)
      spin('houd_hand', AX_Y, -(hr / 12) * Math.PI * 2)
    } else if (kind === 'lamp' && light.current) {
      light.current.intensity =
        (1 + Math.sin(t * 9.1) * 0.12 + Math.sin(t * 23.7) * 0.07 + Math.sin(t * 3.3) * 0.1) * 32 * (0.4 + 0.6 * rev)
    }

    // slow dolly with scroll for depth
    state.camera.position.z = 7.6 - c.p * 0.9
  })

  return (
    <group ref={group}>
      <Suspense fallback={null}>
        <Model url={modelUrl(kind, tier)} size={SIZE[kind]} onNodes={onNodes} envIntensity={1.2} />
      </Suspense>
      {kind === 'lamp' && <pointLight ref={light} color="#ff9a6b" intensity={30} distance={9} decay={2} position={[0, 0.5, 1.1]} />}
    </group>
  )
}

/** Lighting + camera + environment for one panel's View. */
export default function RoomScene({ kind, channel, tier, bg, rim }: Props) {
  return (
    <>
      {/* one plain colour behind the object, nothing else */}
      <mesh position={[0, 0, -7]} renderOrder={-1}>
        <planeGeometry args={[34, 22]} />
        <meshBasicMaterial color={bg} toneMapped={false} depthWrite={false} />
      </mesh>
      <PerspectiveCamera makeDefault fov={28} position={[0, 0, 7.6]} near={0.1} far={40} />
      <Environment files={HDRI_URL} environmentIntensity={clamp(kind === 'lamp' ? 0.55 : 1.35, 0, 3)} />
      <directionalLight color="#f4f7ee" intensity={kind === 'lamp' ? 0.9 : 2.1} position={[-4, 5, 6]} />
      <pointLight color={rim} intensity={kind === 'lamp' ? 8 : 34} distance={14} decay={2} position={[4.5, -3, 2.5]} />
      <pointLight color="#e8efe4" intensity={30} distance={14} decay={2} position={[-5, 3, 3]} />
      <Rig kind={kind} channel={channel} tier={tier} />
    </>
  )
}
