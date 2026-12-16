import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Atom, ExternalLink, RotateCcw } from 'lucide-react'
import { analyzeMolecule } from '../chemistry/client'
import { mechanisms } from '../chemistry/mechanism-data'
import type { MapAnchor, Mechanism } from '../chemistry/mechanism-data'
import type { Graph, MoleculeResult, Selection } from '../chemistry/model'
import { Molecule2D } from '../components/Molecule2D'
import type { ElectronArrow } from '../components/Molecule2D'
import { WorkspaceHeading } from '../components/WorkspaceHeading'

const calculated = new Map<string,Promise<MoleculeResult>>()
const loadStage = (structure: string) => {
  let pending = calculated.get(structure)
  if (!pending) {
    pending = analyzeMolecule(structure,'smiles',{ internal:true,mapped:true,compact:true })
    calculated.set(structure,pending)
  }
  return pending
}

function anchor(graph: Graph,value: MapAnchor): Selection {
  if (typeof value === 'number') {
    const atom = graph.atoms.find(atom => atom.map === value)
    return atom ? { kind:'atom',id:atom.id } : null
  }
  const [a,b] = value.map(map => graph.atoms.find(atom => atom.map === map)?.id)
  const bond = graph.bonds.find(bond => (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a))
  return bond ? { kind:'bond',id:bond.id } : null
}

function MechanismStages({ item }: { item: Mechanism }) {
  const [index,setIndex] = useState(0)
  const [focus,setFocus] = useState<number>()
  const [explain,setExplain] = useState(true)
  const [selection,setSelection] = useState<Selection>(null)
  const [loaded,setLoaded] = useState<{ structure: string; result: MoleculeResult }>()
  const stage = item.stages[index]
  useEffect(() => {
    let current = true
    void loadStage(stage.structure).then(result => { if (current) setLoaded({ structure:stage.structure,result }) })
    return () => { current = false }
  },[stage.structure])
  const go = (next: number) => {
    setIndex(next)
    setFocus(undefined)
    setSelection(null)
  }
  const result = loaded?.structure === stage.structure ? loaded.result : undefined
  const molecule = result && 'molecule' in result ? result.molecule : undefined
  const arrows: ElectronArrow[] = molecule ? stage.movements.flatMap(movement => {
    const from = anchor(molecule.graph,movement.from)
    const to = anchor(molecule.graph,movement.to)
    return from && to ? [{ from,to,label:movement.label,bend:movement.bend }] : []
  }) : []
  const atom = selection?.kind === 'atom' ? molecule?.graph.atoms[selection.id] : undefined
  const bond = selection?.kind === 'bond' ? molecule?.graph.bonds[selection.id] : undefined
  return <div className="page-stack">
    <div className="panel panel-pad mechanism-overview"><div className="section-title"><div><h2>{item.example}</h2><p>{item.conditions}</p></div><a className="chip" href={item.source} target="_blank" rel="noreferrer">Source <ExternalLink size={13}/></a></div>
      <div className="stage-strip" aria-label="Mechanism stages">{item.stages.map((entry,position) => <button className="chip" key={entry.title} aria-pressed={position === index} onClick={() => go(position)}>{position+1}. {entry.title}</button>)}</div>
    </div>
    <div className="inspector-grid">
      <section className="panel molecular-panel" aria-label="Mechanism diagram"><div className="molecule-head"><div><h2>{stage.title}</h2><p>Stage {index+1} of {item.stages.length}</p></div></div>
        {!result && <p className="loading" role="status">Preparing this mechanism stage…</p>}
        {result && 'error' in result && <p className="notice error" role="alert">{result.error}</p>}
        {molecule && <Molecule2D key={stage.structure} title={stage.title} drawing={molecule.drawing} arrows={arrows} activeArrow={focus} selection={selection} onSelect={setSelection}/>}
        <div className="canvas-toolbar"><div className="control-row"><button className="button" disabled={!index} onClick={() => go(index-1)}><ArrowLeft size={16}/> Previous</button><button className="button primary" disabled={index === item.stages.length-1} onClick={() => go(index+1)}>Next <ArrowRight size={16}/></button></div><button className="chip" onClick={() => go(0)}><RotateCcw size={14}/> Replay</button></div>
      </section>
      <aside className="panel panel-pad movement-panel">
        <h2>Electron movement</h2>
        <label className="chip"><input type="checkbox" checked={explain} onChange={event => setExplain(event.target.checked)}/> Show explanation</label>
        {explain && <p className="prose">{stage.explanation}</p>}
        {arrows.map((movement,position) => <button key={movement.label} className="movement-button" aria-pressed={focus === position} onClick={() => setFocus(focus === position ? undefined : position)}><span>{position+1}</span>{movement.label}</button>)}
        {molecule && arrows.length < stage.movements.length && <p className="notice warning">One or more arrow anchors could not be located in this depiction.</p>}
        {!stage.movements.length && <p className="small muted">Product stage. No outgoing electron movement.</p>}
        {atom && <p className="notice" role="status">Atom {atom.id+1} · {atom.element} · formal charge {atom.charge}</p>}
        {bond && <p className="notice" role="status">Bond {bond.id+1} · order {bond.order}</p>}
      </aside>
    </div>
  </div>
}

export default function Mechanisms() {
  const [family,setFamily] = useState(mechanisms[0].id)
  const selected = mechanisms.find(item => item.id === family) ?? mechanisms[0]
  return <div className="page-stack">
    <WorkspaceHeading section="Workspace" title="Reaction Mechanisms" description="Follow electron pairs through bond formation, bond cleavage, and reaction intermediates." icon={Atom}/>
    <div className="panel panel-pad mechanism-families"><span className="small muted">Reaction family</span><div className="control-row">{mechanisms.map(item => <button className="chip" key={item.id} aria-pressed={item.id === selected.id} onClick={() => setFamily(item.id)}>{item.family}</button>)}</div></div>
    <MechanismStages key={selected.id} item={selected}/>
  </div>
}
