import type { Atom, Bond, Graph, Molecule, SpatialPoint } from './model'

export type Geometry = { coordinates: SpatialPoint[]; note: string } | { error: string }
type Constraint = { a: number; b: number; distance: number; strength: number; minimum?: boolean }
const radii: Record<string, number> = { H: .32, B: .84, C: .76, N: .71, O: .66, F: .57, Si: 1.11, P: 1.07, S: 1.05, Cl: 1.02, Br: 1.2, I: 1.39 }
const length = (atoms: Atom[], bond: Bond) => {
  const a = atoms[bond.a].element
  const b = atoms[bond.b].element
  if (a === 'C' && b === 'C') return bond.order === 1.5 ? 1.40 : bond.order === 2 ? 1.34 : bond.order === 3 ? 1.20 : 1.53
  return radii[a] + radii[b] - (bond.order === 1.5 ? .10 : bond.order === 2 ? .18 : bond.order === 3 ? .27 : 0)
}
const dist = (a: SpatialPoint,b: SpatialPoint) => Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const cos = (degrees: number) => Math.cos(degrees * Math.PI / 180)

function neighborhoods(graph: Graph) {
  const adjacent = graph.atoms.map((): { id: number; bond: Bond }[] => [])
  for (const bond of graph.bonds) {
    adjacent[bond.a].push({ id:bond.b,bond })
    adjacent[bond.b].push({ id:bond.a,bond })
  }
  return adjacent
}

function bounds(graph: Graph) {
  const adjacent = neighborhoods(graph)
  const linked = new Set<string>()
  const constraints: Constraint[] = []
  const link = (a: number,b: number,distance: number,strength: number) => {
    linked.add(Math.min(a,b) + ':' + Math.max(a,b))
    constraints.push({ a,b,distance,strength })
  }
  for (const bond of graph.bonds) link(bond.a,bond.b,length(graph.atoms,bond),.78)
  for (const [id, neighbors] of adjacent.entries()) {
    const atom = graph.atoms[id]
    const multiple = neighbors.filter(({ bond }) => bond.order >= 2)
    let angle = 109.47
    if (neighbors.length === 2 && (multiple.some(({ bond }) => bond.order === 3) || multiple.length === 2)) angle = 180
    else if (atom.aromatic || (multiple.length === 1 && neighbors.length <= 3) || (atom.element === 'C' && neighbors.length === 3 && atom.charge === 1)) angle = 120
    else if (atom.element === 'O') angle = 105
    else if (atom.element === 'N' && neighbors.length === 3) angle = 107
    for (const [index, a] of neighbors.entries()) for (const b of neighbors.slice(index + 1)) {
      const ring = graph.rings.find(cycle => {
        const center = cycle.indexOf(id)
        if (center < 0) return false
        const sides = [cycle[(center + 1) % cycle.length],cycle[(center + cycle.length - 1) % cycle.length]]
        return sides.includes(a.id) && sides.includes(b.id)
      })
      const ideal = ring && (ring.length <= 4 || atom.aromatic) ? (ring.length - 2) * 180 / ring.length : angle
      const p = length(graph.atoms,a.bond)
      const q = length(graph.atoms,b.bond)
      link(a.id,b.id,Math.sqrt(p*p + q*q - 2*p*q*cos(ideal)),ring && ring.length <= 5 ? .2 : .27)
    }
  }
  for (const ring of graph.rings.filter(cycle => cycle.every(id => graph.atoms[id].aromatic))) {
    const sides = ring.length
    for (let i = 0; i < sides; i++) for (let j = i + 3; j < sides; j++) {
      const step = Math.min(j-i,sides-j+i)
      if (step >= 3) link(ring[i],ring[j],1.4 * Math.sin(step*Math.PI/sides) / Math.sin(Math.PI/sides),.15)
    }
  }
  for (const bond of graph.bonds.filter(bond => bond.order === 2 || bond.aromatic)) {
    const origin = graph.atoms[bond.a].point
    const end = graph.atoms[bond.b].point
    const side = ([x,y]: [number,number]) => (end[0]-origin[0])*(y-origin[1]) - (end[1]-origin[1])*(x-origin[0])
    for (const a of adjacent[bond.a].filter(item => item.id !== bond.b)) for (const b of adjacent[bond.b].filter(item => item.id !== bond.a)) {
      const key = Math.min(a.id,b.id) + ':' + Math.max(a.id,b.id)
      if (linked.has(key)) continue
      const p = length(graph.atoms,a.bond)
      const q = length(graph.atoms,b.bond)
      const same = side(graph.atoms[a.id].point)*side(graph.atoms[b.id].point) > 0
      link(a.id,b.id,Math.hypot(length(graph.atoms,bond)+(p+q)*.5,(p+(same ? -q : q))*Math.sqrt(3)/2),.12)
    }
  }
  // Use neighboring cells of the starting depiction to find close nonbonded pairs.
  const cells = new Map<string,number[]>()
  for (const atom of graph.atoms) {
    const [x,y] = atom.point.map(value => Math.floor(value/5))
    for (let dx=-1; dx<=1; dx++) for (let dy=-1; dy<=1; dy++) {
      for (const id of cells.get((x+dx)+':'+(y+dy)) ?? []) {
        if (linked.has(id + ':' + atom.id)) continue
        const hydrogens = Number(graph.atoms[id].element === 'H') + Number(atom.element === 'H')
        constraints.push({ a:id,b:atom.id,distance:2.43-.27*hydrogens,strength:.08,minimum:true })
      }
    }
    const key = x+':'+y
    if (!cells.has(key)) cells.set(key,[])
    cells.get(key)!.push(atom.id)
  }
  return constraints
}

export function connectedComponents(graph: Graph) {
  const adjacent = neighborhoods(graph)
  const remaining = new Set(graph.atoms.map(atom => atom.id))
  const groups: number[][] = []
  for (const id of remaining) {
    const group = [id]
    remaining.delete(id)
    for (const current of group) {
      for (const neighbor of adjacent[current]) if (remaining.delete(neighbor.id)) group.push(neighbor.id)
    }
    groups.push(group)
  }
  return groups
}

function separateComponents(points: SpatialPoint[], groups: number[][]) {
  let offset = 0
  for (const group of groups) {
    const first = points[group[0]][0]
    const [min,max] = group.reduce(([low,high],id) => [Math.min(low,points[id][0]),Math.max(high,points[id][0])],[first,first])
    for (const id of group) points[id][0] += offset-min
    offset += max-min+4
  }
}

export function conformerCandidates(molecule: Molecule): { candidates: SpatialPoint[][]; graph: Graph } | { error: string } {
  const graph = molecule.expanded?.graph ?? molecule.graph
  if (graph.bonds.some(bond => !(graph.atoms[bond.a].element in radii) || !(graph.atoms[bond.b].element in radii) || ![1,1.5,2,3].includes(bond.order))) return { error: 'This structure contains an element or bond type outside the available geometry model.' }
  const components = connectedComponents(graph)
  if (graph.rings.some(ring => ring.length > 8) || graph.rings.some(ring => graph.rings.some(other => other !== ring && ring.filter(id => other.includes(id)).length > 2))) return { error: 'Geometry for large or bridged rings is outside the supported 3D model.' }
  const constraints = bounds(graph)
  const candidates: SpatialPoint[][] = []
  const stereo = molecule.stereoCenters > molecule.unspecifiedStereoCenters || molecule.stereoBonds.length > 0
  for (let seed = 0; seed < (stereo ? 16 : 5); seed++) {
    const points: SpatialPoint[] = graph.atoms.map(({ point, id }) => [point[0]*.84,point[1]*.84, .35*Math.sin((id+1)*(1.81+seed*.62))])
    for (let iteration = 0; iteration < 250; iteration++) {
      const rate = 1 - .69 * iteration / 250
      for (const { a,b,distance,strength,minimum } of constraints) {
        const left = points[a]
        const right = points[b]
        const d = dist(left,right)
        if (d < 1e-7 || (minimum && d >= distance)) continue
        const step = (d-distance)/d*strength*rate*.5
        for (let axis = 0; axis < 3; axis++) {
          const delta = (right[axis]-left[axis])*step
          left[axis] += delta
          right[axis] -= delta
        }
      }
    }
    if (graph.bonds.every(bond => Math.abs(dist(points[bond.a],points[bond.b])-length(graph.atoms,bond)) < .22)) {
      if (components.length > 1) separateComponents(points,components)
      const center = [0,1,2].map(axis => points.reduce((sum,point) => sum+point[axis],0)/points.length)
      candidates.push(points.map(point => [point[0]-center[0],point[1]-center[1],point[2]-center[2]]))
      if (!stereo) break
    }
  }
  return { candidates, graph }
}

export function spatialMolblock(graph: Graph, points: SpatialPoint[]) {
  return ['ConceptLab','  ConceptLab        3D','','  0  0  0     0  0            999 V3000',
    'M  V30 BEGIN CTAB','M  V30 COUNTS ' + graph.atoms.length + ' ' + graph.bonds.length + ' 0 0 0','M  V30 BEGIN ATOM',
    ...graph.atoms.map(atom => 'M  V30 ' + (atom.id+1) + ' ' + atom.element + ' ' + points[atom.id].map(value => value.toFixed(5)).join(' ') + ' 0' + (atom.charge ? ' CHG=' + atom.charge : '') + (atom.isotope ? ' MASS=' + atom.isotope : '')),
    'M  V30 END ATOM','M  V30 BEGIN BOND',
    ...graph.bonds.map(bond => 'M  V30 ' + (bond.id+1) + ' ' + (bond.aromatic ? 4 : bond.order) + ' ' + (bond.a+1) + ' ' + (bond.b+1)),
    'M  V30 END BOND','M  V30 END CTAB','M  END',''].join('\n')
}
