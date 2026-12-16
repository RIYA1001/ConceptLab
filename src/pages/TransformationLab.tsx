import { useRef, useState } from 'react'
import { ArrowRight, GitBranch } from 'lucide-react'
import { findPathways, reactionTemplates } from '../chemistry/reactions'
import type { ReactionInput, ReactionResult } from '../chemistry/reactions'
import { ChemicalField } from '../components/ChemicalInput'
import { Pathway } from '../components/Pathway'
import { WorkspaceHeading } from '../components/WorkspaceHeading'
import { useSession } from '../state/session'

const empty: ReactionInput = { starting:'',target:'',description:'',conditions:'' }
const examples = [
  { starting:'Squalene',target:'Lanosterol' },
  { starting:'Benzene',target:'Allylbenzene' },
  { starting:'Ethanol',target:'Ethane' },
  { starting:'Ethene',target:'Ethanol' },
  { starting:'Acetic acid',target:'Ethyl acetate' },
]

export default function TransformationLab() {
  const stored = useSession(state => state.inputs.transformations)
  const setInput = useSession(state => state.setInput)
  const [fields,setFields] = useState<ReactionInput>(() => {
    try { return stored ? { ...empty,...JSON.parse(stored) } : empty } catch { return empty }
  })
  const [method,setMethod] = useState<'compounds'|'description'>(() => fields.description && !fields.starting && !fields.target ? 'description' : 'compounds')
  const [result,setResult] = useState<ReactionResult>()
  const [route,setRoute] = useState(0)
  const [busy,setBusy] = useState(false)
  const sequence = useRef(0)
  const update = (next: ReactionInput) => {
    setFields(next)
    setInput('transformations',JSON.stringify(next))
  }
  const process = (value: ReactionInput, mode = method) => {
    const request = ++sequence.current
    setBusy(true)
    setResult(undefined)
    setRoute(0)
    void findPathways(mode === 'compounds' ? { ...value,description:'' } : { ...value,starting:'',target:'' }).then(response => {
      if (request === sequence.current) { setResult(response); setBusy(false) }
    }).catch(() => { if (request === sequence.current) { setResult({ error:'The reaction workspace could not complete that request.' }); setBusy(false) } })
  }
  return <div className="page-stack">
    <WorkspaceHeading section="Workspace" title="Chemical Transformation Lab" description="Trace supported organic transformations from starting materials through intermediates to the target product." icon={GitBranch}/>
    <section className="panel panel-pad transformation-input">
      <div className="section-title"><div><h2>Describe your transformation</h2><p>Search the local reaction library by compound or equation.</p></div></div>
      <div className="segment" aria-label="Reaction input mode"><button aria-pressed={method === 'compounds'} onClick={() => setMethod('compounds')}>Starting material & target</button><button aria-pressed={method === 'description'} onClick={() => setMethod('description')}>Equation or description</button></div>
      <form className="page-stack" onSubmit={event => { event.preventDefault(); process(fields) }}>
        {method === 'compounds' ? <div className="transformation-fields"><ChemicalField label="Starting material" value={fields.starting} onChange={starting => update({ ...fields,starting })} placeholder="Benzene"/><ChemicalField label="Target compound" value={fields.target} onChange={target => update({ ...fields,target })} placeholder="Allylbenzene"/></div> : <ChemicalField label="Chemical equation or transformation" value={fields.description} onChange={description => update({ ...fields,description })} placeholder="Convert ethanol to ethane, or Ethene + Water → Ethanol" multiline/>}
        <ChemicalField label="Reagents or conditions (optional)" value={fields.conditions} onChange={conditions => update({ ...fields,conditions })} placeholder="For example, acid catalyst or hydrogenation"/>
        <div className="control-row"><button className="button primary" type="submit" disabled={busy}>{busy ? 'Finding pathways…' : 'Find pathways'}<ArrowRight size={16}/></button><span className="small muted">{reactionTemplates.length} curated reaction templates</span></div>
      </form>
      <div className="control-row"><span className="small muted">Try</span>{examples.map(example => <button className="chip" key={example.starting + example.target} disabled={busy} onClick={() => { const next = { ...empty,...example }; update(next); setMethod('compounds'); process(next,'compounds') }}>{example.starting} → {example.target}</button>)}</div>
    </section>
    {busy && <p className="panel loading" role="status">Resolving compounds and checking mapped reaction steps…</p>}
    {result && 'error' in result && <p className="notice error" role="alert">{result.error}</p>}
    {result && 'paths' in result && <>
      <div className="notice">A local template match identifies a documented transformation class or example. Experimental outcomes depend on the actual materials and conditions.</div>
      {result.paths.length > 1 && <div className="segment" aria-label="Available pathways">{result.paths.map((path,index) => <button key={index} aria-pressed={route === index} onClick={() => setRoute(index)}>Pathway {index+1} · {path.steps.length} {path.steps.length === 1 ? 'step' : 'steps'}</button>)}</div>}
      <Pathway key={result.paths[route].steps.map(step => step.template.id).join('/')} path={result.paths[route]}/>
    </>}
  </div>
}
