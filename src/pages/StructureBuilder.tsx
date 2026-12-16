import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { Atom as AtomIcon, Check, Download, Hexagon, MousePointer2, PenTool, Redo2, Trash2, Undo2 } from 'lucide-react'
import { analyzeMolecule } from '../chemistry/client'
import { blankGraph, editorAtom, editorElements, editorMolblock, nextId, placeRing, toEditorGraph, upsertBond, valenceWarnings } from '../chemistry/editor'
import type { EditorGraph } from '../chemistry/editor'
import { bondName, elementColors, elements } from '../chemistry/model'
import type { BondOrder, InputFormat, MoleculeResult, Point, Selection } from '../chemistry/model'
import { ChemicalInput } from '../components/ChemicalInput'
import { exportDrawing } from '../components/exportDrawing'
import { WorkspaceHeading } from '../components/WorkspaceHeading'
import { useSession } from '../state/session'

type Drawing = { graph: EditorGraph; original?: string }
type History = { past: Drawing[]; current: Drawing; future: Drawing[] }
type Tool = 'select' | 'atom' | 'bond' | 'benzene' | 'hexagon' | 'pentagon'

function restore(value?: string): Drawing {
  if (!value) return { graph:blankGraph }
  try {
    const drawing = JSON.parse(value) as Drawing
    if (Array.isArray(drawing.graph?.atoms) && Array.isArray(drawing.graph?.bonds)) return drawing
  } catch { /* Session may contain an older format. */ }
  return { graph:blankGraph }
}

const bondOrders = [1,2,3,1.5] as const

export default function StructureBuilder() {
  const stored = useSession(state => state.inputs.builder)
  const setInput = useSession(state => state.setInput)
  const [history,setHistory] = useState<History>(() => ({ past:[],current:restore(stored),future:[] }))
  const [tool,setTool] = useState<Tool>('atom')
  const [element,setElement] = useState<string>('C')
  const [order,setOrder] = useState<BondOrder>(1)
  const [selection,setSelection] = useState<Selection>(null)
  const [move,setMove] = useState<{ id: number; point: Point }>()
  const [input,setChemicalInput] = useState(() => useSession.getState().inputs['builder-input'] ?? '')
  const [format,setFormat] = useState<InputFormat>('auto')
  const [result,setResult] = useState<{ drawing: Drawing; result: MoleculeResult }>()
  const [importResult,setImportResult] = useState<Exclude<MoleculeResult,{ molecule: unknown }>>()
  const [busy,setBusy] = useState(false)
  const [exportError,setExportError] = useState('')
  const svg = useRef<SVGSVGElement>(null)
  const liveDrawing = useRef(history.current)
  const dragging = useRef<{ id: number; start: Point; moved: boolean; next: Point } | null>(null)
  const graph = history.current.graph
  const invalid = valenceWarnings(graph)
  const currentResult = result?.drawing === history.current ? result.result : undefined
  const selectedAtom = selection?.kind === 'atom' ? graph.atoms.find(atom => atom.id === selection.id) : undefined

  const save = (next: History) => {
    liveDrawing.current = next.current
    setHistory(next)
    setInput('builder',JSON.stringify(next.current))
  }
  const commit = (next: EditorGraph, original?: string) => {
    if (next === graph) return
    save({ past:[...history.past.slice(-49),history.current],current:{ graph:next,original },future:[] })
  }
  const undo = () => {
    if (!history.past.length) return
    save({ past:history.past.slice(0,-1),current:history.past[history.past.length-1],future:[history.current,...history.future] })
    setSelection(null)
  }
  const redo = () => {
    if (!history.future.length) return
    save({ past:[...history.past,history.current],current:history.future[0],future:history.future.slice(1) })
    setSelection(null)
  }

  const toPoint = (x: number,y: number): Point => {
    const matrix = svg.current?.getScreenCTM()
    if (!matrix) return [390,220]
    const point = new DOMPoint(x,y).matrixTransform(matrix.inverse())
    return [Math.max(17,Math.min(763,point.x)),Math.max(17,Math.min(423,point.y))]
  }
  const place = (position: Point) => {
    if (tool === 'select') { setSelection(null); return }
    if (tool === 'bond') {
      const atom = editorAtom(element,nextId(graph.atoms),position)
      const draft = { ...graph, atoms:[...graph.atoms,atom] }
      commit(selectedAtom ? upsertBond(draft,selectedAtom.id,atom.id,order) : draft)
      setSelection({ kind:'atom',id:atom.id })
      return
    }
    if (tool === 'atom') {
      const atom = editorAtom(element,nextId(graph.atoms),position)
      commit({ ...graph,atoms:[...graph.atoms,atom] })
      setSelection({ kind:'atom',id:atom.id })
    } else {
      const center: Point = [Math.max(75,Math.min(705,position[0])),Math.max(75,Math.min(365,position[1]))]
      commit(placeRing(graph,tool === 'pentagon' ? 5 : 6,tool === 'benzene',center))
      setSelection(null)
    }
  }
  const selectAtom = (id: number) => {
    if (dragging.current?.moved) return
    if (tool === 'bond' && selection?.kind === 'atom' && selection.id !== id) {
      commit(upsertBond(graph,selection.id,id,order))
      setSelection(null)
    } else {
      if (tool === 'atom' && graph.atoms.some(atom => atom.id === id && atom.element !== element)) {
        commit({ ...graph,atoms:graph.atoms.map(atom => atom.id === id ? editorAtom(element,id,atom.point) : atom) })
      }
      setSelection({ kind:'atom',id })
    }
  }
  const selectBond = (id: number) => {
    const bond = graph.bonds.find(item => item.id === id)
    if (tool === 'bond' && bond) commit(upsertBond(graph,bond.a,bond.b,order))
    setSelection({ kind:'bond',id })
  }
  const startMove = (event: PointerEvent<SVGCircleElement>,id: number) => {
    if (tool !== 'select' || event.button !== 0) return
    const point = toPoint(event.clientX,event.clientY)
    dragging.current = { id,start:point,moved:false,next:point }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const moveAtom = (event: PointerEvent<SVGSVGElement>) => {
    const active = dragging.current
    if (!active) return
    const point = toPoint(event.clientX,event.clientY)
    if (!active.moved && Math.hypot(point[0]-active.start[0],point[1]-active.start[1]) < 7) return
    active.moved = true
    active.next = point
    setMove({ id:active.id,point })
  }
  const endMove = (cancel = false) => {
    const active = dragging.current
    if (active?.moved && !cancel) {
      commit({ ...graph,atoms:graph.atoms.map(atom => atom.id === active.id ? { ...atom,point:active.next } : atom) },history.current.original)
      setSelection({ kind:'atom',id:active.id })
    }
    setMove(undefined)
    if (active) window.setTimeout(() => { if (dragging.current === active) dragging.current = null },0)
  }
  const remove = () => {
    if (!selection) return
    commit(selection.kind === 'atom' ? { atoms:graph.atoms.filter(atom => atom.id !== selection.id),bonds:graph.bonds.filter(bond => bond.a !== selection.id && bond.b !== selection.id) } : { ...graph,bonds:graph.bonds.filter(bond => bond.id !== selection.id) })
    setSelection(null)
  }
  const charge = (delta: number) => {
    if (!selectedAtom) return
    commit({ ...graph,atoms:graph.atoms.map(atom => atom.id === selectedAtom.id ? { ...atom,charge:Math.max(-3,Math.min(3,atom.charge+delta)) } : atom) })
  }
  const importStructure = async (value: string, kind: InputFormat) => {
    const startingDrawing = liveDrawing.current
    setBusy(true)
    setImportResult(undefined)
    const parsed = await analyzeMolecule(value,kind)
    setBusy(false)
    if ('error' in parsed) { setImportResult(parsed); return }
    if (startingDrawing !== liveDrawing.current) {
      setImportResult({ error:'The drawing changed during import. Run the import again to replace the updated canvas.' })
      return
    }
    commit(toEditorGraph(parsed.molecule.graph),parsed.molecule.smiles)
    setSelection(null)
    setTool('select')
  }
  const validate = async () => {
    if (!graph.atoms.length) return
    if (invalid.length) {
      setResult({ drawing:history.current,result:{ error:'The highlighted atoms exceed their supported neutral valence. Adjust their bonds, element, or formal charge.' } })
      return
    }
    setBusy(true)
    const parsed = await analyzeMolecule(history.current.original ?? editorMolblock(graph),'smiles',{ internal:!history.current.original })
    setBusy(false)
    setResult({ drawing:history.current,result:parsed })
  }
  const positions = new Map(graph.atoms.map(atom => [atom.id,move?.id === atom.id ? move.point : atom.point]))
  const atomSpacing = new Map<number,number>()
  for (const bond of graph.bonds) {
    const a = positions.get(bond.a)!
    const b = positions.get(bond.b)!
    const length = Math.hypot(b[0]-a[0],b[1]-a[1])
    for (const id of [bond.a,bond.b]) atomSpacing.set(id,Math.min(atomSpacing.get(id) ?? Infinity,length))
  }
  const selectedBond = selection?.kind === 'bond' ? graph.bonds.find(bond => bond.id === selection.id) : undefined
  return <div className="page-stack">
    <WorkspaceHeading section="Workspace" title="Structure Builder" description="Sketch a molecule, edit its connectivity, and validate the structure in RDKit." icon={PenTool}/>
    <details className="panel panel-pad"><summary>Import from chemical notation</summary><div className="input-feedback"><ChemicalInput value={input} onChange={value => { setChemicalInput(value); setInput('builder-input',value) }} format={format} onFormat={setFormat} onProcess={(value,kind) => { void importStructure(value,kind) }} busy={busy} action="Import structure" examples={['Ethanol','Benzene','CC(=O)O']}/>{importResult && <><p className="notice error" role="alert">{importResult.error}</p>{importResult.choices?.map(choice => <button className="chip" key={choice.label} onClick={() => void importStructure(choice.value,choice.format)}>{choice.label}</button>)}</>}</div></details>
    <section className="panel builder-panel" aria-label="Structure editor">
      <div className="builder-tools">
        <div className="control-row"><button className="chip" aria-pressed={tool === 'select'} onClick={() => { setTool('select'); setSelection(null) }}><MousePointer2 size={16}/> Select / move</button><span className="small muted">Atoms</span>{editorElements.map(item => <button className="chip" key={item} aria-pressed={tool === 'atom' && element === item} onClick={() => { setTool('atom'); setElement(item) }}>{item}</button>)}</div>
        <div className="control-row"><label className="field"><span>Element</span><select value={element} onChange={event => { setElement(event.target.value); setTool('atom') }}>{elements.slice(1).map(symbol => <option key={symbol}>{symbol}</option>)}</select></label><span className="small muted">Bonds</span>{bondOrders.map(item => <button className="chip" key={item} aria-pressed={tool === 'bond' && item === order} onClick={() => { setTool('bond'); setOrder(item); setSelection(null) }}>{bondName(item)}</button>)}<span className="small muted">Rings</span>{(['benzene','hexagon','pentagon'] as const).map((item,index) => <button className="chip" key={item} aria-pressed={tool === item} onClick={() => setTool(item)}><Hexagon size={14}/>{['Benzene','Cyclohexane','Cyclopentane'][index]}</button>)}</div>
        <div className="control-row"><button className="chip" disabled={!history.past.length} onClick={undo}><Undo2 size={15}/> Undo</button><button className="chip" disabled={!history.future.length} onClick={redo}><Redo2 size={15}/> Redo</button><button className="chip" disabled={!selection} onClick={remove}><Trash2 size={15}/> Delete selection</button><button className="chip" disabled={!graph.atoms.length} onClick={() => { commit(blankGraph); setSelection(null) }}>Clear canvas</button><button className="chip" disabled={!selectedAtom} onClick={() => charge(1)}>Charge +</button><button className="chip" disabled={!selectedAtom} onClick={() => charge(-1)}>Charge −</button></div>
      </div>
      <div className="builder-canvas">
        {!graph.atoms.length && <span className="builder-hint" data-interface="">Tap the canvas to place an atom or ring.</span>}
        <svg ref={svg} viewBox="0 0 780 440" role="group" aria-label="Draw molecular structure" tabIndex={0} onClick={event => { if (event.target === event.currentTarget) place(toPoint(event.clientX,event.clientY)) }} onPointerMove={moveAtom} onPointerUp={event => { moveAtom(event); endMove() }} onPointerCancel={() => endMove(true)} onKeyDown={event => {
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) redo(); else undo() }
          if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); remove() }
          if (event.key === 'Enter' && event.target === event.currentTarget) place([390,220])
        }}>
          {graph.bonds.map(bond => {
            const a = positions.get(bond.a)!
            const b = positions.get(bond.b)!
            const d = Math.hypot(b[0]-a[0],b[1]-a[1]) || 1
            const normal = [-(b[1]-a[1])/d,(b[0]-a[0])/d]
            const tip = bond.wedgeFrom === bond.b ? b : a
            const end = bond.wedgeFrom === bond.b ? a : b
            const offsets = bond.order === 3 ? [-5,0,5] : bond.order === 2 || bond.order === 1.5 ? [-3,3] : [0]
            return <g key={bond.id}>
              {bond.wedge === 1 ? <polygon points={[tip,[end[0]+normal[0]*5,end[1]+normal[1]*5],[end[0]-normal[0]*5,end[1]-normal[1]*5]].map(p => p.join(',')).join(' ')} fill="currentColor"/> : bond.wedge === 3 ? Array.from({ length:9 },(_,i) => {
                const t = (i+1)/10
                const x = tip[0]+(end[0]-tip[0])*t, y = tip[1]+(end[1]-tip[1])*t
                return <line key={i} x1={x-normal[0]*5*t} y1={y-normal[1]*5*t} x2={x+normal[0]*5*t} y2={y+normal[1]*5*t} stroke="currentColor" strokeWidth="2"/>
              }) : offsets.map((offset,index) => <line key={offset} x1={a[0]+normal[0]*offset} y1={a[1]+normal[1]*offset} x2={b[0]+normal[0]*offset} y2={b[1]+normal[1]*offset} stroke={selection?.kind === 'bond' && selection.id === bond.id ? 'light-dark(#414a85,#c6b2ff)' : 'currentColor'} strokeWidth="2.7" strokeDasharray={bond.aromatic && index === 1 ? '4 4' : undefined}/>)}
              <line data-interface="" className="bond-hit" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="transparent" strokeWidth="17" tabIndex={0} role="button" aria-label={bondName(bond.order) + ' bond ' + (bond.id+1)} onClick={() => selectBond(bond.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectBond(bond.id) } }}/>
            </g>
          })}
          {graph.atoms.map(atom => {
            const point = positions.get(atom.id)!
            const picked = selection?.kind === 'atom' && selection.id === atom.id
            const spacing = atomSpacing.get(atom.id) ?? 60
            const radius = Math.max(5,Math.min(15,spacing*.32))
            const color = ['C','H'].includes(atom.element) ? 'currentColor' : elementColors[atom.element] ?? 'currentColor'
            return <g key={atom.id}><circle cx={point[0]} cy={point[1]} r={radius} fill="light-dark(#f2f3f8,#232838)" fillOpacity=".91" stroke={invalid.includes(atom.id) ? '#d94659' : picked ? 'light-dark(#414a85,#c6b2ff)' : 'light-dark(#bdbfcc,#6b7292)'} strokeWidth={picked || invalid.includes(atom.id) ? 2.5 : 1}/>
              <text x={point[0]} y={point[1]} dy=".35em" textAnchor="middle" fontSize={Math.max(8,radius)} fontWeight="700" fill={color === 'currentColor' ? 'currentColor' : 'light-dark(' + color + ',#ece4fa)'} pointerEvents="none">{atom.element}</text>
              {atom.charge !== 0 && <text x={point[0]+radius} y={point[1]-radius*.8} fontSize={Math.max(8,radius*.8)} fontWeight="700" fill="currentColor">{atom.charge > 0 ? '+' : '−'}{Math.abs(atom.charge) === 1 ? '' : Math.abs(atom.charge)}</text>}
              <circle data-interface="" cx={point[0]} cy={point[1]} r={Math.max(7,Math.min(20,spacing*.43))} fill="transparent" className="atom-hit" tabIndex={0} role="button" aria-label={'Atom ' + (atom.id+1) + ', ' + atom.element} aria-pressed={picked} onPointerDown={event => startMove(event,atom.id)} onClick={() => selectAtom(atom.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectAtom(atom.id) } }}/>
            </g>
          })}
        </svg>
      </div>
      <div className="canvas-toolbar">
        <div className="control-row"><button className="button primary" disabled={busy || !graph.atoms.length} onClick={() => void validate()}><Check size={16}/> Validate structure</button>{currentResult && 'molecule' in currentResult && <Link className="button" to={'/molecular-lab?view=3d&format=smiles&input=' + encodeURIComponent(currentResult.molecule.smiles)}><AtomIcon size={16}/> Open in 3D</Link>}</div>
        <div className="control-row">{(['svg','png'] as const).map(kind => <button className="chip" key={kind} disabled={!graph.atoms.length} onClick={() => { setExportError(''); void exportDrawing(svg,'ConceptLab structure',kind).catch(() => setExportError('The browser could not export this drawing.')) }}><Download size={14}/> {kind.toUpperCase()}</button>)}</div>
      </div>
    </section>
    {invalid.length > 0 && <p className="notice error" role="alert">Check valence at {invalid.map(id => 'atom ' + (id+1)).join(', ')}.</p>}
    {currentResult && ('error' in currentResult ? <p className="notice error" role="alert">{currentResult.error}</p> : <p className="notice" role="status">Valid structure · {currentResult.molecule.formula} · {currentResult.molecule.smiles}</p>)}
    {exportError && <p className="notice error" role="alert">{exportError}</p>}
    {selectedAtom && <p className="notice" role="status">Atom {selectedAtom.id+1} · {selectedAtom.element} · formal charge {selectedAtom.charge} · {graph.bonds.filter(bond => bond.a === selectedAtom.id || bond.b === selectedAtom.id).length} connections</p>}
    {selectedBond && <p className="notice" role="status">{bondName(selectedBond.order)} bond · atoms {selectedBond.a+1} and {selectedBond.b+1} · order {selectedBond.order}</p>}
    <p className="small muted">{tool === 'bond' ? 'Select two atoms to connect them, tap empty space to extend a chain, or select a bond to change its order.' : tool === 'select' ? 'Select an atom or bond to inspect it. Drag an atom to move it.' : 'Select the canvas to place your chosen atom or ring.'}{history.current.original ? ' The imported stereochemistry is retained while you move atoms. Editing connectivity rebuilds the structure.' : ''}</p>
  </div>
}
