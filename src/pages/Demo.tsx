import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, PlayCircle, RotateCcw } from 'lucide-react'
import { findPathways } from '../chemistry/reactions'
import type { ReactionResult } from '../chemistry/reactions'
import { MoleculePreview } from '../components/MoleculePreview'
import { Pathway, ReactionStepView } from '../components/Pathway'
import { WorkspaceHeading } from '../components/WorkspaceHeading'

const walkthrough = [
  { title:'Compare starting material and target',body:'Ethanol and ethane have the same two-carbon framework. Inspect the oxygen in ethanol and compare its connectivity with the target structure.' },
  { title:'Trace the route through ethene',body:'The first reaction dehydrates ethanol to ethene. The second hydrogenates the double bond to give ethane. Ethene is the intermediate between the two operations.' },
  { title:'Inspect the dehydration',body:'A carbon–oxygen bond is lost while the C–C bond order rises from single to double. The oxygen leaves on the water molecule.' },
  { title:'Inspect the hydrogenation',body:'The C–C bond order returns to one. The mapped hydrogens move from H₂ to the two carbons.' },
  { title:'Keep exploring',body:'Open ethene in Molecular Lab to inspect its double bond and switch between skeletal and 3D views. Then try another published route in the Transformation Lab.' },
]

let demoResult: Promise<ReactionResult> | undefined

export default function Demo() {
  const [index,setIndex] = useState(0)
  const [showExplanation,setShowExplanation] = useState(true)
  const [result,setResult] = useState<ReactionResult>()
  useEffect(() => {
    let mounted = true
    demoResult ??= findPathways({ starting:'Ethanol',target:'Ethane',conditions:'',description:'' })
    void demoResult.then(value => { if (mounted) setResult(value) }).catch(() => { if (mounted) setResult({ error:'The guided pathway could not be loaded.' }) })
    return () => { mounted = false }
  },[])
  const current = walkthrough[index]
  const path = result && 'paths' in result ? result.paths.find(route => route.steps.map(step => step.template.id).join(',') === 'dehydrate-ethanol,hydrogenate-ethene') : undefined
  return <div className="page-stack">
    <WorkspaceHeading section="Guided exploration" title="Interactive Demo" description="Follow ethanol through a documented two-step pathway to ethane." icon={PlayCircle}/>
    <section className="panel panel-pad demo-controls">
      <div className="section-title"><div><h2>{current.title}</h2><p>Stage {index+1} of {walkthrough.length}</p></div><label className="chip"><input type="checkbox" checked={showExplanation} onChange={event => setShowExplanation(event.target.checked)}/> Explanation</label></div>
      {showExplanation && <p className="prose">{current.body}</p>}
      <div className="control-row spread"><div className="control-row"><button className="button" disabled={!index} onClick={() => setIndex(index-1)}><ArrowLeft size={16}/> Previous</button><button className="button primary" disabled={index === walkthrough.length-1} onClick={() => setIndex(index+1)}>Next <ArrowRight size={16}/></button></div><button className="chip" onClick={() => { setIndex(0); setShowExplanation(true) }}><RotateCcw size={15}/> Replay</button></div>
    </section>
    {index === 0 && <div className="demo-molecules"><section className="panel panel-pad"><h2>Starting material</h2><MoleculePreview input="Ethanol" interactive/></section><section className="panel panel-pad"><h2>Target product</h2><MoleculePreview input="Ethane" interactive/></section></div>}
    {index >= 1 && index <= 3 && !result && <p className="panel loading" role="status">Checking the guided reaction pathway…</p>}
    {index >= 1 && index <= 3 && result && !path && <p className="notice error" role="alert">{'error' in result ? result.error : 'The guided pathway did not pass the local validation checks.'}</p>}
    {path && index === 1 && <Pathway path={path} explanations={showExplanation}/>}
    {path && (index === 2 || index === 3) && <ReactionStepView key={index} step={path.steps[index-2]} explain={showExplanation}/>}
    {index === 4 && <section className="panel panel-pad demo-controls"><MoleculePreview input="Ethene" interactive/><div className="control-row"><Link className="button primary" to="/molecular-lab?input=Ethene">Open ethene in Molecular Lab <ArrowRight size={16}/></Link><Link className="button" to="/transformations">Explore more pathways</Link></div></section>}
  </div>
}
