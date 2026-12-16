import { ArrowRight, ExternalLink, GitBranch } from 'lucide-react'
import { useState } from 'react'
import type { Molecule, Selection } from '../chemistry/model'
import { bondName, formatFormula } from '../chemistry/model'
import type { ReactionPath, ReactionStep } from '../chemistry/reactions'
import { Molecule2D } from './Molecule2D'
import type { Highlight } from './Molecule2D'

function changesOn(step: ReactionStep,side: 'before'|'after',preserve: boolean): Highlight[] {
  const highlights: Highlight[] = []
  const atoms = new Set<number>()
  for (const change of step.changes) {
    const id = change[side]
    if (id !== undefined && (change.tone !== 'shared' || preserve)) highlights.push({ kind:'bond',id,tone:change.tone })
    if (change.tone !== 'shared') change.atoms.forEach(atom => atoms.add(atom))
  }
  const graph = step[side].graph
  for (const atom of graph.atoms) if (atom.map && atoms.has(atom.map)) highlights.push({ kind:'atom',id:atom.id,tone:'changed' })
  return highlights
}

function SelectionNote({ molecule,selection }: { molecule: Molecule; selection: Selection }) {
  if (!selection) return null
  const graph = molecule.graph
  if (selection.kind === 'atom') {
    const atom = graph.atoms[selection.id]
    return <p className="small muted" role="status">{atom.element} atom {atom.id+1}{atom.map ? ' · map ' + atom.map : ''} · formal charge {atom.charge}</p>
  }
  const bond = graph.bonds[selection.id]
  return <p className="small muted" role="status">{bondName(bond.order)} bond between {graph.atoms[bond.a].element}{bond.a+1} and {graph.atoms[bond.b].element}{bond.b+1}</p>
}

export function ReactionStepView({ step,explain = true }: { step: ReactionStep; explain?: boolean }) {
  const [unchanged,setUnchanged] = useState(false)
  const [beforeSelected,setBeforeSelected] = useState<Selection>(null)
  const [afterSelected,setAfterSelected] = useState<Selection>(null)
  const { template } = step
  const changes = step.changes.filter(change => change.tone !== 'shared')
  const hydrogenChanges = step.before.graph.atoms.flatMap(atom => {
    const after = atom.map ? step.after.graph.atoms.find(other => other.map === atom.map) : undefined
    return after && after.hydrogens !== atom.hydrogens ? [atom.element + atom.map + ' ' + atom.hydrogens + ' → ' + after.hydrogens] : []
  })
  const selectedMaps = (map: number) => {
    const atom = step.before.graph.atoms.find(item => item.map === map) ?? step.after.graph.atoms.find(item => item.map === map)
    return (atom?.element ?? 'Atom ') + map
  }
  return <article className="panel panel-pad reaction-detail">
    <div className="section-title"><div><h2>{template.family}</h2><p>{template.from} → {template.to}</p></div><span className="chip"><GitBranch size={14}/> Local template</span></div>
    <dl className="reaction-conditions"><div><dt>Reagents</dt><dd>{template.reagents}</dd></div><div><dt>Conditions</dt><dd>{template.conditions}</dd></div></dl>
    <div className="reaction-compare">
      <div className="reaction-drawing"><h3>Reactant side</h3><Molecule2D drawing={step.before.drawing} title={template.from + ' reactant side'} compact controls={false} selection={beforeSelected} onSelect={setBeforeSelected} highlights={changesOn(step,'before',unchanged)}/><SelectionNote molecule={step.before} selection={beforeSelected}/></div>
      <ArrowRight size={24} className="reaction-arrow"/>
      <div className="reaction-drawing"><h3>Product side</h3><Molecule2D drawing={step.after.drawing} title={template.to + ' product side'} compact controls={false} selection={afterSelected} onSelect={setAfterSelected} highlights={changesOn(step,'after',unchanged)}/><SelectionNote molecule={step.after} selection={afterSelected}/></div>
    </div>
    <div className="reaction-legend">
      <span><i className="legend-formed"/>Formed</span><span><i className="legend-broken"/>Broken</span><span><i className="legend-changed"/>Order changed / involved atom</span>
      <label><input type="checkbox" checked={unchanged} onChange={event => setUnchanged(event.target.checked)}/> <i className="legend-shared"/>Unchanged mapped bonds</label>
    </div>
    <div className="bond-change-list">{changes.map(change => <span className="chip" key={change.atoms.join(':')}>{selectedMaps(change.atoms[0])}–{selectedMaps(change.atoms[1])} · {change.tone === 'changed' ? change.previousOrder + ' → ' + change.nextOrder : change.tone}</span>)}</div>
    {!!hydrogenChanges.length && <p className="small muted">Implicit hydrogen counts by atom map · {hydrogenChanges.join(', ')}</p>}
    {explain && <div className="prose reaction-explanation"><p>{template.explanation}</p><p><strong>Selectivity.</strong> {template.selectivity}</p>{template.partial && <p><strong>Mapping scope.</strong> This is a substrate-focused diagram. Spectators, oxidant or reductant products, and proton transfers may be omitted.</p>}<p><a href={template.source} target="_blank" rel="noreferrer">Read the reaction source <ExternalLink size={13}/></a></p></div>}
  </article>
}

export function Pathway({ path,defaultStep = 0, explanations = true }: { path: ReactionPath; defaultStep?: number; explanations?: boolean }) {
  const [index,setIndex] = useState(defaultStep)
  const current = path.steps[index] ?? path.steps[0]
  return <div className="page-stack">
    <section className="panel panel-pad" aria-label="Reaction pathway"><div className="section-title"><div><h2>Reaction pathway</h2><p>{path.steps.length} {path.steps.length === 1 ? 'step' : 'steps'} in the local reaction library</p></div></div>
      <div className="route-compounds">{path.compounds.map((molecule,position) => <div className="route-node" key={position}>
        {position > 0 && <button className="route-edge" aria-label={'Show step ' + position + ', ' + path.steps[position-1].template.family} aria-pressed={index === position-1} onClick={() => setIndex(position-1)}><span>{position}</span><ArrowRight size={18}/></button>}
        <div className="route-compound"><span>{position === 0 ? 'Starting material' : position === path.compounds.length-1 ? 'Target product' : 'Intermediate'}</span><Molecule2D drawing={molecule.drawing} title={molecule.name} compact controls={false}/><strong>{molecule.name}</strong><small>{formatFormula(molecule.formula)}</small></div>
      </div>)}</div>
    </section>
    <ReactionStepView key={current.template.id} step={current} explain={explanations}/>
  </div>
}
