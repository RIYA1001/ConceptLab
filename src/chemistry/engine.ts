import type { Mol, RDKitModule } from '@rdkit/rdkit'
import rdkitWasm from '@rdkit/rdkit/RDKit_minimal.wasm?url'
import { catalog, functionalGroups, normalizeName } from './catalog'
import { elements } from './model'
import type { Atom, Depiction, FunctionalGroup, Graph, InputFormat, MoleculeResult, Point } from './model'
import { conformerCandidates, spatialMolblock } from './geometry'
import type { Geometry } from './geometry'
import type { Molecule } from './model'

type Init = (options: { locateFile: () => string }) => Promise<RDKitModule>
type RDAtom = { z: number; impHs: number; chg: number; isotope: number; stereo: string }
type RDBond = { bo?: number; stereo?: string; atoms: [number, number] }
type RDJSON = {
  defaults: { atom: RDAtom; bond: { bo: number; stereo: string } };
  molecules: { atoms: Partial<RDAtom>[]; bonds: RDBond[]; conformers?: { coords: Point[] }[];
    extensions: { name: string; aromaticAtoms?: number[]; aromaticBonds?: number[]; atomRings?: number[][]; cipCodes?: [number, string][] }[] }[];
}

let pending: Promise<RDKitModule> | undefined
function loadRDKit() {
  pending ??= import('@rdkit/rdkit').then(module => {
    const init = (module as unknown as { default: Init }).default
    return init({ locateFile: () => new URL(rdkitWasm, import.meta.url).href })
  }).catch((error: unknown) => {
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
  return {
    atoms: data.atoms.map((value, id): Atom => {
      const atom = { ...doc.defaults.atom, ...value }
      return { id, element: elements[atom.z] ?? '*', atomicNumber: atom.z, charge: atom.chg, hydrogens: atom.impHs, isotope: atom.isotope, stereo: atom.stereo, aromatic: extra?.aromaticAtoms?.includes(id) ?? false, cip: cip.get(id), map: maps?.[id] || undefined, point: coords[id] ? [coords[id][0],coords[id][1]] : [0,0] }
    }),
    bonds: data.bonds.map((value, id) => {
      const [a,b] = value.atoms
      const aromatic = extra?.aromaticBonds?.includes(id) ?? false
      return { id, a, b, order: aromatic ? 1.5 : value.bo ?? doc.defaults.bond.bo, aromatic, stereo: value.stereo ?? doc.defaults.bond.stereo }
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

type CatalogEntry = typeof catalog[number] & { formula: string; inchi: string; canonical: string }
let catalogEntries: CatalogEntry[] | undefined
function indexCatalog(rd: RDKitModule) {
  catalogEntries ??= catalog.flatMap(entry => {
    const molecule = rd.get_mol(entry.smiles, '{"removeHs":false}')
    if (!molecule) return []
    try {
      return [{ ...entry, canonical: molecule.get_smiles(), formula: formula(parseGraph(molecule,false)), inchi: getInchi(molecule) }]
    } finally { molecule.delete() }
  })
  return catalogEntries
}

function getInchi(mol: Mol) {
  try { return mol.get_inchi() } catch { return '' }
}

function matchFormula(value: string) {
  const matches = [...value.matchAll(/([A-Z][a-z]?)(\d*)/g)]
  if (matches.map(match => match[0]).join('') !== value || !matches.length) return null
  const counts = new Map<string, number>()
  for (const [, element, count] of matches) {
    if (!elements.includes(element) || counts.has(element) || count === '0') return null
    counts.set(element, Number(count || 1))
  }
  return [...counts.entries()].sort().map(([element,count]) => element + count).join(',')
}

type Resolved = { source: string; name?: string } | Exclude<MoleculeResult, { molecule: unknown }>
function resolve(rd: RDKitModule, input: string, format: InputFormat): Resolved {
  const entries = indexCatalog(rd)
  const normalized = normalizeName(input)
  if (format === 'auto' || format === 'name' || format === 'description') {
    const match = entries.find(entry => (format !== 'description' && [entry.name, ...(entry.aliases ?? [])].some(name => normalizeName(name) === normalized)) ||
      (format !== 'name' && entry.descriptions?.some(description => normalizeName(description) === normalized)))
    if (match) return { source: match.smiles, name: match.name }
  }
  if (format === 'inchi' || (format === 'auto' && /^InChI=/i.test(input))) {
    const match = entries.find(entry => entry.inchi === input)
    return match ? { source: match.smiles, name: match.name } : { error: 'No exact match for this InChI in the local catalog. Enter a SMILES string or a supported name for the same structure.' }
  }
  const normalizedFormula = input.normalize('NFKC')
  const signature = matchFormula(normalizedFormula)
  if (format === 'formula' || (format === 'auto' && signature && (/\d/.test(normalizedFormula) || normalizedFormula === 'CO'))) {
    const matches = signature ? entries.filter(entry => matchFormula(entry.formula) === signature) : []
    return {
      error: signature ? 'A molecular formula gives atom counts. Choose a catalog structure or enter its name or SMILES to specify connectivity.' : 'Enter a molecular formula with element symbols and atom counts, such as C₂H₆O.',
      choices: [...matches.map(entry => ({ label: entry.name, value: entry.smiles, format: 'smiles' as const })), ...(format === 'auto' && !/\d/.test(normalizedFormula) ? [{ label: 'Interpret as SMILES', value: input, format: 'smiles' as const }] : [])],
    }
  }
  if (format === 'name' || format === 'description') return { error: 'This name or description has no exact match in the local catalog. Enter a SMILES string to specify the structure.' }
  if (/(?:>>|→|\s->\s)/.test(input)) return { error: 'This looks like a reaction. Open the Chemical Transformation Lab to interpret it.' }
  if (/\s/.test(input) && format === 'auto') return { error: 'This description has no exact local match. Enter a supported molecule name or a SMILES string.' }
  return { source: input }
}

function groupsFor(rd: RDKitModule, mol: Mol, graph: Graph): FunctionalGroup[] {
  const matches = functionalGroups.flatMap(group => {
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

export type AnalyzeOptions = { internal?: boolean; structure?: boolean; mapped?: boolean; compact?: boolean }

export async function analyze(raw: string, format: InputFormat = 'auto', options: AnalyzeOptions = {}): Promise<MoleculeResult> {
  const input = raw.trim()
  if (!input) return { error: 'Enter a chemical name, formula, or SMILES string.' }
  if (input.length > (options.internal ? 48_000 : 1600)) return { error: 'This input exceeds the supported size for the molecular workspace.' }
  const rd = await loadRDKit()
  const resolved = options.internal ? { source: input } : resolve(rd,input,format)
  if ('error' in resolved) return resolved
  const molecule = rd.get_mol(resolved.source, '{"removeHs":false,"parseName":false}')
  if (!molecule) return { error: 'RDKit could not parse this structure. Check atom symbols, bond notation, ring closures, charges, and valence.' }
  try {
    if (!molecule.is_valid() || !molecule.get_num_atoms()) return { error: 'Enter a molecule containing at least one valid atom.' }
    if (molecule.get_num_atoms() > 160) return { error: 'The interactive canvas supports up to 160 explicit atoms per input.' }
    molecule.set_new_coords()
    const graph = parseGraph(molecule, options.mapped ?? false)
    const drawing = depict(molecule,graph)
    let expanded: Depiction | undefined
    if (!options.compact && graph.atoms.some(atom => atom.hydrogens)) {
      const withH = rd.get_mol(molecule.add_hs(), '{"removeHs":false}')
      if (withH) {
        try {
          if (withH.get_num_atoms() <= 330) {
            withH.set_new_coords()
            expanded = depict(withH,parseGraph(withH,options.mapped ?? false),true)
          }
        } finally { withH.delete() }
      }
    }
    const smiles = molecule.get_smiles()
    const descriptors = JSON.parse(molecule.get_descriptors()) as Record<string,number>
    const stereo = JSON.parse(molecule.get_stereo_tags()) as { CIP_bonds?: [number,number,string][] }
    return { molecule: {
      name: (options.mapped ? undefined : 'name' in resolved ? resolved.name : undefined) ?? indexCatalog(rd).find(entry => entry.canonical === smiles)?.name ?? 'Molecular structure',
      smiles, inchi: getInchi(molecule), formula: formula(graph), weight: descriptors.amw, totalAtoms: descriptors.NumAtoms,
      netCharge: graph.atoms.reduce((sum,atom) => sum + atom.charge,0), donors: descriptors.NumHBD, acceptors: descriptors.NumHBA,
      rings: descriptors.NumRings, stereoCenters: descriptors.NumAtomStereoCenters, unspecifiedStereoCenters: descriptors.NumUnspecifiedAtomStereoCenters, stereoBonds: stereo.CIP_bonds ?? [],
      graph, drawing, expanded, groups: options.compact ? [] : groupsFor(rd,molecule,graph),
    } }
  } finally { molecule.delete() }
}

export async function generateGeometry(molecule: Molecule): Promise<Geometry> {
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
      return { coordinates, note }
    }
  }
  return { error: 'A 3D conformer satisfying the supported geometry and assigned stereochemistry could not be generated. The 2D depiction remains available.' }
}
