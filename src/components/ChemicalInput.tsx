import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { largeFormulaExample } from '../chemistry/formula'
import type { InputFormat } from '../chemistry/model'
import { lookupCompounds } from '../chemistry/pubchem'
import type { PubChemCompound } from '../chemistry/pubchem'

const formats: { value: InputFormat; label: string }[] = [
  { value: 'auto', label: 'Auto-detect' }, { value: 'name', label: 'Chemical name' }, { value: 'formula', label: 'Formula' },
  { value: 'smiles', label: 'SMILES' }, { value: 'inchi', label: 'InChI' }, { value: 'description', label: 'Description' },
  { value: 'molfile', label: 'Molfile / SD record' },
]

export function ChemicalField({ label, value, onChange, placeholder, multiline = false }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; multiline?: boolean }) {
  return <label className="field"><span>{label}</span>{multiline ? <textarea rows={2} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder}/> : <input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} spellCheck={false} autoComplete="off"/>}</label>
}

type Props = {
  value: string; onChange: (value: string) => void; format: InputFormat; onFormat: (format: InputFormat) => void;
  onProcess: (value: string, format: InputFormat) => void; busy?: boolean; action?: string; label?: string; examples?: string[];
}

export function ChemicalInput({ value,onChange,format,onFormat,onProcess,busy,action = 'Inspect molecule',label = 'Chemical input',examples = ['Ethanol','Benzene','CuSO4·5H2O',largeFormulaExample] }: Props) {
  const [records,setRecords] = useState<string[]>([])
  const [fileError,setFileError] = useState('')
  const lookupRequest = useRef<AbortController | null>(null)
  const [lookup,setLookup] = useState<{ query: string; results?: PubChemCompound[]; error?: string }>()
  const currentLookup = lookup?.query === value ? lookup : undefined
  useEffect(() => () => lookupRequest.current?.abort(),[])
  const lookUp = async () => {
    lookupRequest.current?.abort()
    const request = new AbortController()
    lookupRequest.current = request
    setLookup({ query:value })
    try {
      const results = await lookupCompounds(value,request.signal)
      if (!request.signal.aborted) setLookup({ query:value,results })
    } catch {
      if (!request.signal.aborted) setLookup({ query:value,error:'PubChem is unavailable. Check your connection and try again, or enter a structure as SMILES or a molfile.' })
    }
  }
  const loadRecord = (record: string) => { onChange(record); onFormat('molfile'); onProcess(record,'molfile') }
  return <form className="chemical-input" onSubmit={event => { event.preventDefault(); onProcess(value,format) }}>
    <div className="input-layout">
      <ChemicalField multiline={format === 'molfile' || value.includes('\n')} label={label} value={value} onChange={onChange} placeholder="Enter a name, formula, SMILES, or InChI"/>
      <label className="field"><span>Format</span><select value={format} onChange={event => onFormat(event.target.value as InputFormat)}>{formats.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
      <button className="button primary" disabled={busy} type="submit">{busy ? 'Processing…' : action}<ArrowRight size={16}/></button>
    </div>
    <div className="control-row"><label className="chip file-import">Open chemical file<input aria-label="Open chemical file" type="file" accept=".mol,.sdf,.smi,.smiles,.txt" disabled={busy} onChange={async event => {
      const file = event.target.files?.[0]
      if (!file) return
      setFileError('')
      try {
        const text = await file.text()
        if (/\.(mol|sdf)$/i.test(file.name)) {
          const parts = text.split(/^\$\$\$\$[ \t]*\r?$\n?/m).filter(part => part.trim())
          setRecords(parts)
          if (parts.length) loadRecord(parts[0])
          else setFileError('The file contains no structure records.')
        } else {
          setRecords([])
          const kind = /\.(smi|smiles)$/i.test(file.name) ? 'smiles' : 'auto'
          onChange(text.trim()); onFormat(kind); onProcess(text.trim(),kind)
        }
      } catch { setFileError('This file could not be read.') }
    }}/></label>{records.length > 1 && <select aria-label="SD file record" onChange={event => loadRecord(records[Number(event.target.value)])}>{records.map((record,index) => <option key={index} value={index}>Record {index+1} · {record.split(/\r?\n/)[0]}</option>)}</select>}</div>
    {(format === 'auto' || format === 'name' || format === 'inchi') && <div className="control-row">
      <button className="chip" disabled={busy || !value.trim() || Boolean(currentLookup && !currentLookup.results && !currentLookup.error)} type="button" onClick={() => void lookUp()}>Look up in PubChem</button>
      <span className="small muted">Online lookup sends this input to PubChem.</span>
    </div>}
    {currentLookup && <div className="input-feedback">
      {'error' in currentLookup ? <p className="notice error" role="alert">{currentLookup.error}</p> :
        !currentLookup.results ? <p className="small muted" role="status">Looking up compound records…</p> :
        !currentLookup.results.length ? <p className="notice" role="status">No PubChem compound matched. Try a different name, CID, or InChI.</p> :
        <div className="control-row">{currentLookup.results.map(item => <button className="chip" disabled={busy} type="button" key={item.CID} onClick={() => {
          onChange(item.SMILES); onFormat('smiles'); onProcess(item.SMILES,'smiles')
        }}>{item.IUPACName || 'PubChem compound'} · CID {item.CID}</button>)}</div>}
    </div>}
    {!!fileError && <p className="notice error" role="alert">{fileError}</p>}
    {!!examples.length && <div className="control-row"><span className="small muted">Try</span>{examples.map(example => <button key={example} className="chip" disabled={busy} type="button" onClick={() => { onChange(example); onFormat('auto'); onProcess(example,'auto') }}>{example}</button>)}</div>}
  </form>
}
