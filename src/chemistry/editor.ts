import { elements } from './model'
import type { Atom, BondOrder, Graph, Point } from './model'

export type EditorGraph = Pick<Graph,'atoms'|'bonds'>
export const blankGraph: EditorGraph = { atoms: [],bonds: [] }
export const editorElements = ['C','N','O','S','P','F','Cl','Br','I','H'] as const
export const nextId = (values: { id: number }[]) => values.reduce((next,value) => Math.max(next,value.id+1),0)

export function editorAtom(element: string, id: number, point: Point): Atom {
  return { id,point,element,atomicNumber:elements.indexOf(element),charge:0,hydrogens:0,isotope:0,aromatic:false,stereo:'unspecified' }
}

export function placeRing(graph: EditorGraph, count: number, aromatic: boolean, center: Point): EditorGraph {
  const start = nextId(graph.atoms)
  const firstBond = nextId(graph.bonds)
  const radius = count === 5 ? 56 : 67
  const atoms = Array.from({ length:count },(_,index) => {
    const angle = Math.PI*(2*index/count-.5)
    return editorAtom('C',start+index,[center[0]+radius*Math.cos(angle),center[1]+radius*Math.sin(angle)])
  })
  const bonds = atoms.map((atom,index) => ({ id:firstBond+index,a:atom.id,b:atoms[(index+1)%count].id,order:aromatic ? 1.5 : 1,aromatic,stereo:'unspecified' }))
  return { atoms:[...graph.atoms,...atoms],bonds:[...graph.bonds,...bonds] }
}

export function toEditorGraph(graph: Graph): EditorGraph {
  const minX = Math.min(...graph.atoms.map(atom => atom.point[0]))
  const maxX = Math.max(...graph.atoms.map(atom => atom.point[0]))
  const minY = Math.min(...graph.atoms.map(atom => atom.point[1]))
  const maxY = Math.max(...graph.atoms.map(atom => atom.point[1]))
  const zoom = Math.min(62,480/Math.max(maxX-minX,1),295/Math.max(maxY-minY,1))
  return { atoms:graph.atoms.map(atom => ({ ...atom,point:[390+(atom.point[0]-(minX+maxX)/2)*zoom,220-(atom.point[1]-(minY+maxY)/2)*zoom] })),bonds:graph.bonds }
}

export function editorMolblock(graph: EditorGraph) {
  const ids = new Map(graph.atoms.map((atom,index) => [atom.id,index+1]))
  const atoms = graph.atoms.map(atom => 'M  V30 ' + ids.get(atom.id) + ' ' + atom.element + ' ' +(atom.point[0]/60).toFixed(4) + ' ' +(-atom.point[1]/60).toFixed(4) + ' 0 0' + (atom.charge ? ' CHG=' + atom.charge : '') + (atom.isotope ? ' MASS=' + atom.isotope : ''))
  const bonds = graph.bonds.map((bond,index) => 'M  V30 ' + (index+1) + ' ' + (bond.order === 1.5 ? 4 : bond.order) + ' ' + ids.get(bond.wedgeFrom === bond.b ? bond.b : bond.a) + ' ' + ids.get(bond.wedgeFrom === bond.b ? bond.a : bond.b) + (bond.wedge ? ' CFG=' + bond.wedge : ''))
  return ['ConceptLab','  ConceptLab        2D','','  0  0  0     0  0            999 V3000','M  V30 BEGIN CTAB','M  V30 COUNTS '+atoms.length+' '+bonds.length+' 0 0 0','M  V30 BEGIN ATOM',...atoms,'M  V30 END ATOM','M  V30 BEGIN BOND',...bonds,'M  V30 END BOND','M  V30 END CTAB','M  END',''].join('\n')
}

export function upsertBond(graph: EditorGraph,a: number,b: number,order: BondOrder): EditorGraph {
  if (a === b) return graph
  const existing = graph.bonds.find(bond => (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a))
  const bond = { id:existing?.id ?? nextId(graph.bonds),a,b,order,aromatic:order === 1.5,stereo:'unspecified' }
  return { ...graph,bonds:existing ? graph.bonds.map(value => value.id === existing.id ? bond : value) : [...graph.bonds,bond] }
}

export function valenceWarnings(graph: EditorGraph) {
  const ordinary: Record<string,number> = { H:1,C:4,N:3,O:2,F:1,Cl:1,Br:1,I:1,P:5,S:6 }
  return graph.atoms.flatMap(atom => {
    const maximum = ordinary[atom.element]
    const bonds = graph.bonds.filter(bond => bond.a === atom.id || bond.b === atom.id)
    const valence = bonds.reduce((sum,bond) => sum+bond.order,0)
    return maximum && atom.charge === 0 && !bonds.some(bond => bond.aromatic) && valence > maximum ? [atom.id] : []
  })
}
