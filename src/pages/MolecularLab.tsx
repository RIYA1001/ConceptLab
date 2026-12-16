import { FormulaReport } from '../components/FormulaReport'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown, FlaskConical } from 'lucide-react'
import { analyzeInput } from '../chemistry/client'
import { bondName, formatFormula } from '../chemistry/model'
import type { Graph, InputFormat, Molecule, InputResult, Selection } from '../chemistry/model'
import { ChemicalInput } from '../components/ChemicalInput'
import { Molecule2D } from '../components/Molecule2D'
import { WorkspaceHeading } from '../components/WorkspaceHeading'
import { useSession } from '../state/session'

const Molecule3D = lazy(() => import('../components/Molecule3D'))

function selectedDetails(graph: Graph, selection: Selection) {
  if (selection?.kind === 'atom') {
    const atom = graph.atoms[selection.id]
    if (!atom) return null
    const neighbors = graph.bonds.flatMap(bond => bond.a === atom.id ? [bond.b] : bond.b === atom.id ? [bond.a] : [])
    return <><h3>Atom {atom.id+1} · {atom.element}</h3><p>Atomic number {atom.atomicNumber}{atom.isotope ? ' · Isotope ' + atom.isotope : ''} · Formal charge {atom.charge > 0 ? '+' : ''}{atom.charge}</p><p>{atom.aromatic ? 'Aromatic atom. ' : ''}{atom.cip ? 'Assigned ' + atom.cip + ' configuration. ' : ''}{atom.hydrogens ? 'Hydrogens represented implicitly ' + atom.hydrogens + '.' : ''}</p><p>Connected to {neighbors.length ? neighbors.map(id => graph.atoms[id].element + (id+1)).join(', ') : 'no other displayed atoms'}.</p></>
  }
  if (selection?.kind === 'bond') {
    const bond = graph.bonds[selection.id]
    if (!bond) return null
    return <><h3>{bondName(bond.order)} bond {bond.id+1}</h3><p>{graph.atoms[bond.a].element}{bond.a+1} ↔ {graph.atoms[bond.b].element}{bond.b+1} · Bond order {bond.order}</p><p>{bond.aromatic ? 'These atoms share delocalized π electrons in an aromatic system.' : bond.order === 1 ? 'A single bond contains one σ bond.' : bond.order === 2 ? 'A double bond contains one σ bond and one π bond.' : bond.order === 3 ? 'A triple bond contains one σ bond and two π bonds.' : 'This bond has a nonstandard order.'}</p></>
  }
  return null
}

function MoleculeProperties({ molecule,graph,selection,group,setGroup }: { molecule: Molecule; graph: Graph; selection: Selection; group: string; setGroup: (group: string) => void }) {
  const stats = [
    ['Molecular weight',molecule.weight.toFixed(2) + ' g/mol'], ['Atoms incl. H',molecule.totalAtoms], ['Displayed bonds',graph.bonds.length],
    ['Rings',molecule.rings], ['Net charge',molecule.netCharge > 0 ? '+' + molecule.netCharge : molecule.netCharge],
    ['H-bond donors',molecule.donors], ['H-bond acceptors',molecule.acceptors], ['Stereocenters',molecule.stereoCenters],
  ]
  return <details className="panel properties" open><summary>Molecular information <ChevronDown size={17}/></summary>
    <div className="properties-body">
      <div className="selection-info" aria-live="polite">{selectedDetails(graph,selection) ?? <p>Select an atom or bond in the canvas to inspect its chemistry.</p>}</div>
      <dl className="property-grid">{stats.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <div className="property-section"><h3>Functional groups</h3><div className="control-row">{molecule.groups.length ? molecule.groups.map(item => <button className="chip" aria-pressed={group === item.name} key={item.name} onClick={() => setGroup(group === item.name ? '' : item.name)}>{item.name}</button>) : <p className="small muted">No cataloged functional groups detected.</p>}</div>{group && <p className="small muted">{molecule.groups.find(item => item.name === group)?.description}</p>}</div>
      {molecule.unspecifiedStereoCenters > 0 && <p className="notice warning">{molecule.unspecifiedStereoCenters} stereocenter(s) have unspecified configuration.</p>}
      {molecule.stereoBonds.length > 0 && <p className="small muted">Assigned bond stereochemistry {molecule.stereoBonds.map(([a,b,value]) => (a+1) + '–' + (b+1) + ' ' + value).join(', ')}.</p>}
      <div className="property-section"><h3>SMILES</h3><code>{molecule.smiles}</code><h3>InChI</h3><code>{molecule.inchi || 'Unavailable for this structure'}</code></div>
    </div>
  </details>
}

function Lab({ preferred, mode, requestedFormat }: { preferred: string; mode: '2d' | '3d'; requestedFormat: InputFormat }) {
  const key = 'molecular-lab'
  const previous = useSession(state => state.inputs[key])
  const storedFormat = useSession(state => state.inputs[key + '-format']) as InputFormat | undefined
  const setInput = useSession(state => state.setInput)
  const { hydrogens,setHydrogens,representation,setRepresentation } = useSession()
  const [initial] = useState<{ input: string; format: InputFormat }>(() => ({ input:preferred || previous || 'Benzene',format:preferred ? requestedFormat : storedFormat ?? 'auto' }))
  const [value,setValue] = useState(initial.input)
  const [format,setFormat] = useState(initial.format)
  const [view,setView] = useState(mode)
  const [response,setResponse] = useState<InputResult>()
  const [busy,setBusy] = useState(true)
  const [selection,setSelection] = useState<Selection>(null)
  const [group,setGroup] = useState('')
  const serial = useRef(0)

  useEffect(() => {
    let mounted = true
    const request = ++serial.current
    void analyzeInput(initial.input,initial.format).then(result => { if (mounted && request === serial.current) { setResponse(result); setBusy(false) } })
    return () => { mounted = false }
  },[initial])

  const process = (input: string, kind: InputFormat) => {
    const request = ++serial.current
    setBusy(true)
    setGroup('')
    setSelection(null)
    setInput(key,input)
    setInput(key + '-format',kind)
    void analyzeInput(input,kind).then(result => { if (request === serial.current) { setResponse(result); setBusy(false) } })
  }
  const molecule = response && 'molecule' in response ? response.molecule : null
  const drawing = molecule && (hydrogens ? molecule.expanded ?? molecule.drawing : molecule.drawing)
  const activeGroup = molecule?.groups.find(item => item.name === group)
  return <div className="page-stack">
    <WorkspaceHeading section="Workspace" title="Molecular Lab" description="Calculate formula composition or inspect a connected structure in 2D and 3D." icon={FlaskConical}/>
    <section className="panel panel-pad" aria-label="Molecular input"><ChemicalInput value={value} onChange={value => { setValue(value); setInput(key,value) }} format={format} onFormat={format => { setFormat(format); setInput(key + '-format',format) }} onProcess={process} busy={busy}/>
      {response && 'error' in response && <div className="input-feedback"><p className="notice error" role="alert">{response.error}</p>{!!response.choices?.length && <div className="control-row">{response.choices.map(choice => <button className="chip" key={choice.label} onClick={() => { setValue(choice.value); setFormat(choice.format); process(choice.value,choice.format) }}>{choice.label}</button>)}</div>}</div>}
    </section>
    {response && 'composition' in response && <FormulaReport result={response} choose={smiles => { setValue(smiles); setFormat('smiles'); process(smiles,'smiles') }}/>}
    {busy && !molecule && <div className="panel loading" role="status">Preparing the molecular canvas…</div>}
    {molecule && drawing && <div className="inspector-grid">
      <section className="panel molecular-panel" aria-label="Molecular canvas">
        <div className="molecule-head"><div><h2>{molecule.name}</h2><p>{formatFormula(molecule.formula)} · {molecule.smiles}</p></div><div className="segment" aria-label="Visualization mode"><button aria-pressed={view === '2d'} onClick={() => { setView('2d'); setSelection(null) }}>2D</button><button aria-pressed={view === '3d'} onClick={() => { setView('3d'); setSelection(null) }}>3D</button></div></div>
        <div className="molecule-options control-row"><label className="chip"><input type="checkbox" checked={hydrogens} onChange={event => { setHydrogens(event.target.checked); setSelection(null) }}/> Show hydrogens</label>{view === '3d' && <select aria-label="3D representation" value={representation} onChange={event => setRepresentation(event.target.value === 'space' ? 'space' : event.target.value === 'stick' ? 'stick' : 'ball')}><option value="ball">Ball and stick</option><option value="space">Space filling</option><option value="stick">Stick</option></select>}</div>
        {view === '2d' ? <Molecule2D key={molecule.smiles + hydrogens} drawing={drawing} title={molecule.name} selection={selection} onSelect={setSelection} highlights={activeGroup ? [...activeGroup.atoms.map(id => ({ kind:'atom' as const,id,tone:'formed' as const })),...activeGroup.bonds.map(id => ({ kind:'bond' as const,id,tone:'formed' as const }))] : []}/> :
          <Suspense fallback={<p className="loading" role="status">Opening the 3D viewer…</p>}><Molecule3D key={molecule.smiles} molecule={molecule} selection={selection} onSelect={setSelection} representation={representation} hydrogen={hydrogens}/></Suspense>}
      </section>
      <MoleculeProperties molecule={molecule} graph={drawing.graph} selection={selection} group={group} setGroup={setGroup}/>
    </div>}
  </div>
}

export default function MolecularLab() {
  const [params] = useSearchParams()
  const preferred = params.get('input') ?? ''
  const mode = params.get('view') === '3d' ? '3d' : '2d'
  return <Lab key={preferred + mode} preferred={preferred} requestedFormat={params.get('format') === 'smiles' ? 'smiles' : 'auto'} mode={mode}/>
}
