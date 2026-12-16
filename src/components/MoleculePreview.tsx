import { lazy, Suspense, useEffect, useState } from 'react'
import { analyzeMolecule } from '../chemistry/client'
import type { MoleculeResult, Selection } from '../chemistry/model'
import { formatFormula } from '../chemistry/model'
import { Molecule2D } from './Molecule2D'

const cache = new Map<string,Promise<MoleculeResult>>()
const AlternateDepiction = lazy(() => import('./AlternateDepiction'))

export function MoleculePreview({ input,interactive = false }: { input: string; interactive?: boolean }) {
  const [loaded,setLoaded] = useState<{ input: string; value: MoleculeResult }>()
  const [selection,setSelection] = useState<Selection>(null)
  const [alternate,setAlternate] = useState(false)
  useEffect(() => {
    let current = true
    let pending = cache.get(input)
    if (!pending) {
      pending = analyzeMolecule(input,'auto',{ compact:true })
      cache.set(input,pending)
    }
    void pending.then(value => { if (current) setLoaded({ input,value }) })
    return () => { current = false }
  },[input])
  const result = loaded?.input === input ? loaded.value : undefined
  if (!result) return <p className="loading" role="status">Drawing molecular example…</p>
  if ('error' in result) return <p className="notice warning">{result.error}</p>
  const { molecule } = result
  const atom = selection?.kind === 'atom' ? molecule.graph.atoms[selection.id] : undefined
  const bond = selection?.kind === 'bond' ? molecule.graph.bonds[selection.id] : undefined
  return <div className="molecule-example">
    <Molecule2D drawing={molecule.drawing} title={molecule.name} compact controls={false} selection={selection} onSelect={interactive ? setSelection : undefined}/>
    <p>{molecule.name} · {formatFormula(molecule.formula)}</p>
    {atom && <p role="status">Atom {atom.id+1} · {atom.element} · formal charge {atom.charge}</p>}
    {bond && <p role="status">Bond {bond.id+1} · order {bond.order}</p>}
    {interactive && <details className="alternate-depiction" onToggle={event => setAlternate(event.currentTarget.open)}><summary>Alternate skeletal depiction</summary>{alternate && <Suspense fallback={<p className="loading" role="status">Opening the alternate renderer…</p>}><AlternateDepiction smiles={molecule.smiles} name={molecule.name}/></Suspense>}</details>}
  </div>
}
