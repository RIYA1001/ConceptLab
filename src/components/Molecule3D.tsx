import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Maximize2 } from 'lucide-react'
import { Component, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Quaternion, Vector3 } from 'three'
import { modelGeometry } from '../chemistry/client'
import type { Geometry } from '../chemistry/geometry'
import { elementColors } from '../chemistry/model'
import type { Molecule, Selection, SpatialPoint } from '../chemistry/model'
import type { Representation } from '../state/session'

class CanvasBoundary extends Component<{ children: ReactNode }, { unavailable: boolean }> {
  state = { unavailable: false }
  static getDerivedStateFromError() { return { unavailable: true } }
  render() { return this.state.unavailable ? <p className="notice warning">WebGL is unavailable. Switch to 2D to inspect this structure.</p> : this.props.children }
}

const vdw: Record<string,number> = { H:1.2,C:1.7,N:1.55,O:1.52,F:1.47,P:1.8,S:1.8,Cl:1.75,Br:1.85,I:1.98 }
const geometryCache = new WeakMap<Molecule,Promise<Geometry>>()

function Cylinder({ from,to,color,radius,onSelect }: { from: Vector3; to: Vector3; color: string; radius: number; onSelect: () => void }) {
  const center = from.clone().lerp(to,.5)
  const axis = to.clone().sub(from)
  const distance = axis.length()
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.normalize())
  return <mesh position={center} quaternion={rotation} onClick={event => { event.stopPropagation(); onSelect() }}>
    <cylinderGeometry args={[radius,radius,distance,12]}/><meshStandardMaterial color={color} metalness={.06} roughness={.55}/>
  </mesh>
}

type Props = { molecule: Molecule; hydrogen: boolean; representation: Representation; selection: Selection; onSelect: (value: Selection) => void }
type SceneProps = Props & { coordinates: SpatialPoint[] }

function Scene({ molecule,coordinates,hydrogen,representation,selection,onSelect }: SceneProps) {
  const graph = molecule.inputCoordinates ? molecule.graph : molecule.expanded?.graph ?? molecule.graph
  const points = useMemo(() => coordinates.map(point => new Vector3(...point)),[coordinates])
  const atoms = graph.atoms.filter(atom => hydrogen || atom.id < molecule.graph.atoms.length)
  const visible = new Set(atoms.map(atom => atom.id))
  const radius = representation === 'stick' ? .075 : .105
  return <>
    <ambientLight intensity={1.4}/><directionalLight position={[4,6,7]} intensity={2.1}/><directionalLight position={[-5,-3,-4]} intensity={.45}/>
    <OrbitControls makeDefault enableDamping dampingFactor={.12} minDistance={.8} maxDistance={70}/>
    {representation !== 'space' && graph.bonds.filter(bond => visible.has(bond.a) && visible.has(bond.b)).map(bond => {
      const from = points[bond.a]
      const to = points[bond.b]
      const axis = to.clone().sub(from).normalize()
      const reference = Math.abs(axis.y) < .9 ? new Vector3(0,1,0) : new Vector3(1,0,0)
      const cross = axis.cross(reference).normalize()
      const offsets = bond.order === 3 ? [-.15,0,.15] : bond.order === 2 ? [-.11,.11] : [0]
      const selected = selection?.kind === 'bond' && selection.id === bond.id
      const onPick = () => onSelect({ kind:'bond',id:bond.id })
      return <group key={bond.id}>{offsets.map(offset => {
        const shift = cross.clone().multiplyScalar(offset)
        const a = from.clone().add(shift)
        const b = to.clone().add(shift)
        const mid = a.clone().lerp(b,.5)
        return <group key={offset}><Cylinder from={a} to={mid} radius={offsets.length > 1 ? radius*.7 : radius} color={selected ? '#818ac1' : elementColors[graph.atoms[bond.a].element] ?? '#88909d'} onSelect={onPick}/><Cylinder from={mid} to={b} radius={offsets.length > 1 ? radius*.7 : radius} color={selected ? '#818ac1' : elementColors[graph.atoms[bond.b].element] ?? '#88909d'} onSelect={onPick}/></group>
      })}</group>
    })}
    {atoms.map(atom => {
      const selected = selection?.kind === 'atom' && selection.id === atom.id
      const size = representation === 'space' ? vdw[atom.element] ?? 1.7 : representation === 'stick' ? .13 : atom.element === 'H' ? .23 : .36
      return <mesh key={atom.id} position={points[atom.id]} onClick={event => { event.stopPropagation(); onSelect({ kind:'atom',id:atom.id }) }}>
        <sphereGeometry args={[size,24,16]}/><meshStandardMaterial color={elementColors[atom.element] ?? '#88909d'} emissive={selected ? '#414a84' : '#000000'} emissiveIntensity={selected ? .95 : 0} roughness={.36}/>
      </mesh>
    })}
  </>
}

export default function Molecule3D(props: Props) {
  const { molecule,selection } = props
  const [result,setResult] = useState<{ molecule: Molecule; geometry: Geometry }>()
  const [revision,setRevision] = useState(0)
  useEffect(() => {
    let current = true
    let request = geometryCache.get(molecule)
    if (!request) {
      request = modelGeometry(molecule)
      geometryCache.set(molecule,request)
    }
    void request.then(geometry => { if (current) setResult({ molecule,geometry }) })
    return () => { current = false }
  },[molecule])
  const geometry = result?.molecule === molecule ? result.geometry : undefined
  if (!geometry) return <div className="molecule-view three-message"><p className="loading" role="status">Generating molecular geometry…</p></div>
  if ('error' in geometry) return <div className="molecule-view three-message"><p className="notice warning" role="status">{geometry.error}</p></div>
  const span = geometry.coordinates.reduce((span,point) => Math.max(span,Math.hypot(...point)),1.2)
  const graph = molecule.inputCoordinates ? molecule.graph : molecule.expanded?.graph ?? molecule.graph
  const bond = selection?.kind === 'bond' ? graph.bonds[selection.id] : undefined
  const length = bond ? new Vector3(...geometry.coordinates[bond.a]).distanceTo(new Vector3(...geometry.coordinates[bond.b])) : undefined
  const neighbors = selection?.kind === 'atom' ? graph.bonds.flatMap(item => item.a === selection.id ? [item.b] : item.b === selection.id ? [item.a] : []) : []
  const origin = selection?.kind === 'atom' ? new Vector3(...geometry.coordinates[selection.id]) : undefined
  const angle = origin && neighbors.length >= 2 ? new Vector3(...geometry.coordinates[neighbors[0]]).sub(origin).angleTo(new Vector3(...geometry.coordinates[neighbors[1]]).sub(origin))*180/Math.PI : undefined
  return <div className="molecule-view three-view">
    <div className="three-canvas" aria-label={molecule.name + ' interactive 3D structure'}>
      <CanvasBoundary><Canvas key={revision} camera={{ position:[span*.6,span*.5,span*3.65+1.3],fov:42,near:.05,far:Math.max(150,span*12) }} dpr={[1,1.65]} onPointerMissed={() => props.onSelect(null)} fallback={<p className="notice warning">WebGL is unavailable in this browser.</p>}>
        <Scene {...props} coordinates={geometry.coordinates}/>
      </Canvas></CanvasBoundary>
    </div>
    <div className="canvas-toolbar"><div><p className="small muted">{geometry.note} Drag to rotate. Scroll or pinch to zoom.</p>{length !== undefined && <p className="small">Approximate bond length <strong>{length.toFixed(2)} Å</strong></p>}{angle !== undefined && <p className="small">Angle between neighbors {neighbors[0]+1} and {neighbors[1]+1} <strong>{angle.toFixed(1)}°</strong></p>}</div><button className="icon-button" title="Reset camera" aria-label="Reset camera" onClick={() => setRevision(value => value+1)}><Maximize2 size={17}/></button></div>
  </div>
}
