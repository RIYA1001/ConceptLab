import { ArrowRight } from 'lucide-react'
import type { InputFormat } from '../chemistry/model'

const formats: { value: InputFormat; label: string }[] = [
  { value: 'auto', label: 'Auto-detect' }, { value: 'name', label: 'Chemical name' }, { value: 'formula', label: 'Formula' },
  { value: 'smiles', label: 'SMILES' }, { value: 'inchi', label: 'InChI' }, { value: 'description', label: 'Description' },
]

export function ChemicalField({ label, value, onChange, placeholder, multiline = false }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; multiline?: boolean }) {
  return <label className="field"><span>{label}</span>{multiline ? <textarea rows={2} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder}/> : <input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} spellCheck={false} autoComplete="off"/>}</label>
}

type Props = {
  value: string; onChange: (value: string) => void; format: InputFormat; onFormat: (format: InputFormat) => void;
  onProcess: (value: string, format: InputFormat) => void; busy?: boolean; action?: string; label?: string; examples?: string[];
}

export function ChemicalInput({ value,onChange,format,onFormat,onProcess,busy,action = 'Inspect molecule',label = 'Chemical input',examples = ['Ethanol','Benzene','2-Methylpropane','CC(=O)O'] }: Props) {
  return <form className="chemical-input" onSubmit={event => { event.preventDefault(); onProcess(value,format) }}>
    <div className="input-layout">
      <ChemicalField label={label} value={value} onChange={onChange} placeholder="Enter a name, formula, SMILES, or InChI"/>
      <label className="field"><span>Format</span><select value={format} onChange={event => onFormat(event.target.value as InputFormat)}>{formats.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
      <button className="button primary" disabled={busy} type="submit">{busy ? 'Processing…' : action}<ArrowRight size={16}/></button>
    </div>
    {!!examples.length && <div className="control-row"><span className="small muted">Try</span>{examples.map(example => <button key={example} className="chip" disabled={busy} type="button" onClick={() => { onChange(example); onFormat('auto'); onProcess(example,'auto') }}>{example}</button>)}</div>}
  </form>
}
