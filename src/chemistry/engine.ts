import lanosterolConformer from './lanosterol-3d.mol?raw'
import type { MainModule, Mol } from '@rdkit/rdkit'
import rdkitWasm from '@rdkit/rdkit/RDKit_minimal.wasm?url'
import { catalog, functionalGroups, normalizeName } from './catalog'
import { analyzeFormula, formulaCandidate } from './formula'
import type { InputResult, FormulaResult } from './model'
import { elements } from './model'
import type { Atom, Depiction, FunctionalGroup, Graph, InputFormat, Molecule, MoleculeResult, Point } from './model'
import { conformerCandidates, connectedComponents, spatialMolblock } from './geometry'
import type { Geometry } from './geometry'
type RDAtom = { z: number; impHs: number; chg: number; isotope: number; stereo: string }
type RDBond = { bo?: number; stereo?: string; atoms: [number, number] }
type RDJSON = {
  defaults: { atom: RDAtom; bond: { bo: number; stereo: string } };
  molecules: { atoms: Partial<RDAtom>[]; bonds: RDBond[]; conformers?: { coords: Point[] }[];
    extensions: { name: string; aromaticAtoms?: number[]; aromaticBonds?: number[]; atomRings?: number[][]; cipCodes?: [number, string][] }[] }[];
}

let pending: Promise<MainModule> | undefined
function loadRDKit() {
  pending ??= import('@rdkit/rdkit').then(({ default: init }) =>
    init({ locateFile: () => new URL(rdkitWasm, import.meta.url).href }),
  ).catch((error: unknown) => {
    pending = undefined
    throw error
  })
  return pending
}

function parseGraph(mol: Mol, mapped: boolean): Graph {
  const doc = JSON.parse(mol.get_json()) as RDJSON
  const data = doc.molecules[0]
  const extra = data.extensions.find(extension => extension.name === 'rdkitRepresentation')
  const coords = data.conformers?.[0]?.coords ?? []
  const cip = new Map(extra?.cipCodes)
  const maps = mapped ? mol.get_v3Kmolblock().split('BEGIN ATOM')[1]?.split('END ATOM')[0]
    .split(/\r?\n/).flatMap(line => {
      const fields = line.trim().split(/\s+/)
      return fields[0] === 'M' && fields[1] === 'V30' && /^\d+$/.test(fields[2] ?? '') ? [Number(fields[7])] : []
    }) : undefined
  const wedges = new Map<number,{ wedge: number; wedgeFrom: number }>()
  if (cip.size) {
    for (const line of mol.get_v3Kmolblock().split(/\r?\n/)) {
      const bond = line.match(/^M {2}V30 (\d+) 1 (\d+) \d+ .*?CFG=([13])\b/)
      if (bond) wedges.set(Number(bond[1])-1,{ wedge:Number(bond[3]),wedgeFrom:Number(bond[2])-1 })
    }
  }
  return {
    atoms: data.atoms.map((value, id): Atom => {
      const atom = { ...doc.defaults.atom, ...value }
      return { id, element: elements[atom.z] ?? '*', atomicNumber: atom.z, charge: atom.chg, hydrogens: atom.impHs, isotope: atom.isotope, stereo: atom.stereo, aromatic: extra?.aromaticAtoms?.includes(id) ?? false, cip: cip.get(id), map: maps?.[id] || undefined, point: coords[id] ? [coords[id][0],coords[id][1]] : [0,0] }
    }),
    bonds: data.bonds.map((value, id) => {
      const [a,b] = value.atoms
      const aromatic = extra?.aromaticBonds?.includes(id) ?? false
      return { id, a, b, ...wedges.get(id), order: aromatic ? 1.5 : value.bo ?? doc.defaults.bond.bo, aromatic, stereo: value.stereo ?? doc.defaults.bond.stereo }
    }),
    rings: extra?.atomRings ?? [],
  }
}

function formula(graph: Graph) {
  const counts = new Map<string, number>()
  for (const atom of graph.atoms) {
    counts.set(atom.element, (counts.get(atom.element) ?? 0) + 1)
    if (atom.hydrogens) counts.set('H', (counts.get('H') ?? 0) + atom.hydrogens)
  }
  const order = [...counts.keys()].sort((a,b) => {
    const rank = (key: string) => counts.has('C') ? key === 'C' ? 0 : key === 'H' ? 1 : 2 : 2
    return rank(a) - rank(b) || a.localeCompare(b)
  })
  return order.map(element => element + (counts.get(element) === 1 ? '' : counts.get(element))).join('')
}

function depict(mol: Mol, graph: Graph, structural = false): Depiction {
  const width = 600
  const height = 360
  const atoms = graph.atoms.map(atom => atom.id)
  const transparent = Object.fromEntries(atoms.map(id => [id, [0,0,0,0]]))
  const radii = Object.fromEntries(atoms.map(id => [id, .012]))
  const options = { width, height, clearBackground: false, padding: .11, continuousHighlight: false, circleAtoms: true, bondLineWidth: 2.1, atoms, bonds: [], highlightAtomRadii: radii, highlightAtomColors: transparent, explicitMethyl: structural, includeAtomTags: false,
    atomLabels: structural ? Object.fromEntries(graph.atoms.filter(atom => atom.element === 'C' && !atom.charge && !atom.isotope).map(atom => [atom.id, 'C'])) : undefined }
  const points: Point[] = graph.atoms.map(() => [width / 2,height / 2])
  const svg = mol.get_svg_with_highlights(JSON.stringify(options)).replace(/<ellipse cx='([^']+)' cy='([^']+)'[^>]*class='atom-(\d+)'[^>]*\/>/g, (_, x: string, y: string, id: string) => {
    points[Number(id)] = [Number(x),Number(y)]
    return ''
  }).replace(/^.*?(?=<svg)/s, '')
  return { svg, points, width, height, graph }
}

type CatalogEntry = typeof catalog[number] & { formula: string; charge: string; inchi: string; canonical: string }
let catalogEntries: CatalogEntry[] | undefined
function indexCatalog(rd: MainModule) {
  catalogEntries ??= catalog.flatMap(entry => {
    const molecule = rd.get_mol(entry.smiles, '{"removeHs":false}')
    if (!molecule) return []
    try {
      const graph = parseGraph(molecule,false)
      return [{ ...entry, canonical: molecule.get_smiles(), formula: formula(graph), charge:String(graph.atoms.reduce((sum,atom) => sum+atom.charge,0)), inchi: getInchi(molecule) }]
    } finally { molecule.delete() }
  })
  return catalogEntries
}

function getInchi(mol: Mol) {
  try { return mol.get_inchi() } catch { return '' }
}

type Resolved = { source: string; name?: string; conformer?: string } | Exclude<MoleculeResult, { molecule: unknown }> | FormulaResult
function resolve(rd: MainModule, input: string, format: InputFormat): Resolved {
  const entries = indexCatalog(rd)
  const normalized = normalizeName(input)
  if (format === 'auto' || format === 'name' || format === 'description') {
    const match = entries.find(entry => (format !== 'description' && [entry.name, ...(entry.aliases ?? [])].some(name => normalizeName(name) === normalized)) ||
      (format !== 'name' && entry.descriptions?.some(description => normalizeName(description) === normalized)))
    if (match) return {
      source:match.smiles,name:match.name,conformer:match.name === 'Lanosterol' ? lanosterolConformer : undefined,
    }
  }
  if (format === 'inchi' || (format === 'auto' && /^InChI=/i.test(input))) {
    const match = entries.find(entry => entry.inchi === input)
    return match ? { source: match.smiles, name: match.name } : { error: 'No exact match for this InChI in the local catalog. Enter a SMILES string or a supported name for the same structure.' }
  }
  if (format === 'auto' || format === 'formula') {
    const formulaKey = input.normalize('NFKC').replace(/\s+/g,'').replace(/[·∙]/g,'.')
    const hydrate = entries.find(entry => entry.formulaAliases?.includes(formulaKey))
    if (hydrate) return { source:hydrate.smiles,name:hydrate.name }
  }
  if (format === 'auto' && /^([A-Z][a-z]?)\s*[‐‑‒–—−≡]\s*([A-Z][a-z]?)$/.test(input)) {
    return { source:input.replace(/\s+/g,'').replace(/[‐‑‒–—−]/g,'-').replace('≡','#') }
  }
  if (format === 'formula' || (format === 'auto' && formulaCandidate(input))) {
    try {
      const composition = analyzeFormula(input)
      const choices = entries.filter(entry => entry.formula === composition.formula && entry.charge === composition.charge).map(entry => ({ label:entry.name,value:entry.smiles,format:'smiles' as const }))
      if (format === 'auto' && !/\d/.test(input)) choices.push({ label:'Interpret as SMILES',value:input,format:'smiles' })
      return { composition,choices }
    } catch (error) {
      if (format === 'formula' || input.includes('·')) return { error:error instanceof Error ? error.message : 'Check the formula notation.' }
    }
  }
  if (format === 'name' || format === 'description') return { error: 'This name or description has no exact match in the local catalog. Enter a SMILES string to specify the structure.' }
  if (/(?:>>|→|\s->\s)/.test(input)) return { error: 'This looks like a reaction. Open the Chemical Transformation Lab to interpret it.' }
  if (/\s/.test(input) && format === 'auto') return { error: 'This description has no exact local match. Enter a supported molecule name or a SMILES string.' }
  return { source: input }
}

function groupsFor(rd: MainModule, mol: Mol, graph: Graph): FunctionalGroup[] {
  const matches: FunctionalGroup[] = functionalGroups.flatMap(group => {
    const query = rd.get_qmol(group.smarts)
    if (!query) return []
    try {
      const found = JSON.parse(mol.get_substruct_matches(query)) as { atoms: number[]; bonds: number[] }[] | object
      if (!Array.isArray(found) || !found.length) return []
      return [{ name: group.name, description: group.description, atoms: [...new Set(found.flatMap(hit => hit.atoms))], bonds: [...new Set(found.flatMap(hit => hit.bonds))] }]
    } finally { query.delete() }
  })
  const aromatics = graph.atoms.filter(atom => atom.aromatic).map(atom => atom.id)
  if (aromatics.length) matches.push({ name: 'Aromatic system', description: 'A conjugated ring system with delocalized π electrons.', atoms: aromatics, bonds: graph.bonds.filter(bond => bond.aromatic).map(bond => bond.id) })
  return matches
}

export type AnalyzeOptions = { internal?: boolean; mapped?: boolean; compact?: boolean; composition?: boolean }

export async function analyze(raw: string, format: InputFormat = 'auto', options: AnalyzeOptions = {}): Promise<InputResult> {
  const molfile = /V(?:2000|3000)\s*[\r\n]/.test(raw) && raw.includes('M  END')
  const input = molfile ? raw.trimEnd() : raw.trim()
  if (molfile && /\$\$\$\$\s*\S/.test(input)) return { error:'Select one record from this multi-record SD file to inspect it.' }
  if (!input) return { error: 'Enter a chemical name, formula, or SMILES string.' }
  const rd = await loadRDKit()
  const resolved: Resolved = options.internal || molfile ? { source: input } : resolve(rd,input,format)
  if ('error' in resolved) return resolved
  if ('composition' in resolved) return options.composition ? resolved : { error:'This formula specifies composition. Choose a structure or supply SMILES or a molfile for connectivity.',choices:resolved.choices }
  const fromPubChem = Boolean(resolved.conformer && !options.compact && !options.mapped)
  const molecule = rd.get_mol(fromPubChem ? resolved.conformer! : resolved.source, JSON.stringify({ removeHs:fromPubChem,parseName:false }))
  if (!molecule) return { error: 'RDKit could not parse this structure. Check atom symbols, bond notation, ring closures, charges, and valence.' }
  try {
    if (!molecule.is_valid() || !molecule.get_num_atoms()) return { error: 'Enter a molecule containing at least one valid atom.' }
    const incoming = (molfile || fromPubChem) ? JSON.parse(molecule.get_json()).molecules[0].conformers?.[0] : undefined
    const inputCoordinates = incoming?.dim === 3 && incoming.coords.every((p: number[]) => p.length === 3 && p.every(Number.isFinite)) ? incoming.coords : undefined
    molecule.set_new_coords()
    const graph = parseGraph(molecule, options.mapped ?? false)
    const drawing = depict(molecule,graph)
    let expanded: Depiction | undefined
    if (!options.compact && graph.atoms.some(atom => atom.hydrogens)) {
      const withH = rd.get_mol(molecule.add_hs(), '{"removeHs":false}')
      if (withH) {
        try {
          withH.set_new_coords()
          expanded = depict(withH,parseGraph(withH,options.mapped ?? false),true)
        } finally { withH.delete() }
      }
    }
    const smiles = molecule.get_smiles()
    const descriptors = JSON.parse(molecule.get_descriptors()) as Record<string,number>
    const stereo = JSON.parse(molecule.get_stereo_tags()) as { CIP_bonds?: [number,number,string][] }
    return { molecule: {
      name: (options.mapped ? undefined : resolved.name) ?? indexCatalog(rd).find(entry => entry.canonical === smiles)?.name ?? 'Molecular structure',
      smiles, inchi: getInchi(molecule), formula: formula(graph), weight: descriptors.amw, totalAtoms: descriptors.NumAtoms,
      netCharge: graph.atoms.reduce((sum,atom) => sum + atom.charge,0), donors: descriptors.NumHBD, acceptors: descriptors.NumHBA,
      rings: descriptors.NumRings, stereoCenters: descriptors.NumAtomStereoCenters, unspecifiedStereoCenters: descriptors.NumUnspecifiedAtomStereoCenters, stereoBonds: stereo.CIP_bonds ?? [],
      inputCoordinates, coordinateSource:fromPubChem ? 'PubChem CID 246983' : undefined, graph, drawing, expanded, groups: options.compact ? [] : groupsFor(rd,molecule,graph),
    } }
  } finally { molecule.delete() }
}

export async function generateGeometry(molecule: Molecule): Promise<Geometry> {
  if (molecule.inputCoordinates) {
    const points = molecule.inputCoordinates
    const center = [0,1,2].map(axis => points.reduce((sum,p) => sum+p[axis],0)/points.length)
    return { coordinates:points.map(p => [p[0]-center[0],p[1]-center[1],p[2]-center[2]]), note:molecule.coordinateSource ? 'Reference conformer from ' + molecule.coordinateSource + '. Only atoms with supplied coordinates are displayed.' : 'Coordinates supplied by the input record. Only atoms with supplied coordinates are displayed.' }
  }
  const result = conformerCandidates(molecule)
  if ('error' in result) return result
  const targets = molecule.graph.atoms.filter(atom => atom.cip)
  const stereoBonds = molecule.stereoBonds
  const rd = targets.length || stereoBonds.length ? await loadRDKit() : undefined
  for (const points of result.candidates) {
    for (const mirror of [false,true]) {
      const coordinates = mirror ? points.map(([x,y,z]): [number,number,number] => [x,y,-z]) : points
      if (rd) {
        const model = rd.get_mol(spatialMolblock(result.graph,coordinates),'{"removeHs":false}')
        if (!model) continue
        try {
          const data = JSON.parse(model.get_stereo_tags()) as { CIP_atoms: [number,string][]; CIP_bonds: [number,number,string][] }
          const centers = new Map(data.CIP_atoms)
          if (targets.some(atom => centers.get(atom.id)?.replace(/[()]/g,'') !== atom.cip)) continue
          if (stereoBonds.some(([a,b,label]) => !data.CIP_bonds.some(([p,q,value]) => ((p === a && q === b) || (p === b && q === a)) && value === label))) continue
        } finally { model.delete() }
      }
      const note = molecule.unspecifiedStereoCenters ? 'Approximate conformer with one possible arrangement for unspecified stereocenters.' : 'Approximate conformer generated from bond lengths and local geometry.'
      return { coordinates, note:connectedComponents(result.graph).length > 1 ? 'Approximate component geometry. Fragments are separated schematically; their spacing does not represent crystal packing or coordination.' : note }
    }
  }
  return { error: 'A 3D conformer satisfying the supported geometry and assigned stereochemistry could not be generated. The 2D depiction remains available.' }
}
