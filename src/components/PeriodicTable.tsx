import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, FlaskConical } from 'lucide-react'
import records from '../chemistry/elements.json'
import appearanceData from '../chemistry/appearances.json'
import { MoleculePreview } from './MoleculePreview'
import './PeriodicTable.css'

const families = {
  'Alkali metal': 'orchid',
  'Alkaline earth metal': 'apricot',
  'Transition metal': 'cornflower',
  'Post-transition metal': 'indigo',
  Metalloid: 'jade',
  Nonmetal: 'iris',
  Halogen: 'violet',
  'Noble gas': 'cyan',
  Lanthanide: 'mauve',
  Actinide: 'copper',
} as const

const positions = [
  [1,...Array<number>(16).fill(0),2],
  [3,4,...Array<number>(10).fill(0),5,6,7,8,9,10],
  [11,12,...Array<number>(10).fill(0),13,14,15,16,17,18],
  Array.from({ length:18 },(_,index) => 19+index),
  Array.from({ length:18 },(_,index) => 37+index),
  [55,56,57,...Array.from({ length:15 },(_,index) => 72+index)],
  [87,88,89,...Array.from({ length:15 },(_,index) => 104+index)],
  [0,0,0,...Array.from({ length:14 },(_,index) => 58+index)],
  [0,0,0,...Array.from({ length:14 },(_,index) => 90+index)],
]
const elements = positions.flatMap((row,y) => row.flatMap((number,x) => {
  if (!number) return []
  const entry = records[number-1]
  const family = entry.category as keyof typeof families
  return [{ ...entry, family, column:x+1, row:y+2, period:y < 7 ? y+1 : y-1, group:y < 7 ? x+1 : null }]
}))

const appearance = new Map(appearanceData.map(item => [item.symbol,item.appearance]))
const ionizationMax = Math.max(...records.map(item => Number(item.ionization) || 0))
const examples: Record<string,string> = { H:'Water',C:'Benzene',N:'Methylamine',O:'Ethanol',S:'CS',Cl:'CCCl',Br:'Bromoethane',I:'CI' }
const notes: Record<string,string> = {
  C:'Four valence electrons allow carbon to form varied covalent networks.',
  H:'Hydrogen contributes one valence electron to a typical covalent bond.',
  N:'Neutral amine nitrogen typically makes three bonds and has a lone pair.',
  O:'Neutral oxygen typically forms two bonds and has two lone pairs.',
  Cl:'Chlorine often forms one bond in organic molecules, and chloride can act as a leaving group.',
  Br:'Carbon–bromine bonds occur in haloalkanes and aryl bromides.',
  S:'Sulfur appears in thiols, sulfides, and oxidized groups such as sulfonates.',
  P:'Phosphorus is central to phosphates and many organophosphorus reagents.',
}

type Element = typeof elements[number]

function ElementDetails({ entry }: { entry: Element }) {
  const { symbol, number } = entry
  const odor = ['H','He','N','O','Ne','Ar','Kr','Xe'].includes(symbol) ? 'Odorless gas' : symbol === 'Cl' || symbol === 'Br' ? 'Pungent' : 'Not documented in this reference'
  const properties = [
    ['Standard atomic weight',entry.weight ? entry.weightLabel : 'No standard atomic weight'],
    ['Electron configuration',entry.configuration],['Oxidation states',entry.oxidation],
    ['Electronegativity (Pauling)',entry.electronegativity],['Standard state',entry.state],
    ['Density (g/cm³)',entry.density],['Melting point (K)',entry.melting],['Boiling point (K)',entry.boiling],
    ['Appearance and color',appearance.get(symbol)],['Odor',odor],
  ]
  const example = examples[symbol]
  return <section className="element-profile" data-family={families[entry.family]} id="element-details" tabIndex={-1} aria-labelledby="element-name">
    <div className="element-profile-header">
      <div className="element-emblem" aria-hidden="true"><small>{number}</small><strong>{symbol}</strong></div>
      <div>
        <p className="element-family-label">{entry.family}</p>
        <h3 id="element-name">{entry.name}</h3>
        <p>Atomic number {number} · Period {entry.period}{entry.group && ' · Group ' + entry.group}</p>
      </div>
    </div>
    {notes[symbol] && <p>{notes[symbol]}</p>}
    <div className="element-profile-body">
      <div className="element-data">
        <h4>Atomic and physical properties</h4>
        <dl className="property-grid">{properties.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not reported'}</dd></div>)}</dl>
        <div className="ionization">
          <div><strong>First ionization energy</strong><span>{entry.ionization ? entry.ionization + ' eV' : 'Not reported'}</span></div>
          {Number(entry.ionization) > 0 && <><meter aria-label="First ionization energy relative to the highest tabulated value" min={0} max={ionizationMax} value={Number(entry.ionization)}/><div className="ionization-scale" aria-hidden="true"><span>0 eV</span><span>{ionizationMax} eV · table maximum</span></div></>}
        </div>
      </div>
      {example && <div className="element-example">
        <h4>Molecular example</h4>
        <MoleculePreview input={example}/>
        <Link className="text-link" to={'/molecular-lab?input=' + encodeURIComponent(example)}>Inspect in Molecular Lab <ArrowUpRight size={14}/></Link>
      </div>}
    </div>
  </section>
}

export function PeriodicTable({ query }: { query: string }) {
  const [family,setFamily] = useState<keyof typeof families | ''>('')
  const [selected,setSelected] = useState(6)
  const search = query.trim().toLowerCase()
  const matches = elements.filter(entry => (!family || entry.family === family) &&
    (!search || entry.name.toLowerCase().includes(search) || entry.symbol.toLowerCase() === search || String(entry.number) === search))
  const visible = new Set(matches.map(entry => entry.number))
  const entry = matches.find(item => item.number === selected) ?? matches[0]

  return <div className="periodic-explorer">
    <div className="element-filters" aria-label="Element family filters" role="group">
      <button className="chip" aria-pressed={!family} onClick={() => setFamily('')}>All families</button>
      {(Object.keys(families) as (keyof typeof families)[]).map(item => <button className="chip family-chip" key={item} data-family={families[item]} aria-pressed={family === item} onClick={() => setFamily(family === item ? '' : item)}><span aria-hidden="true"/>{item}</button>)}
    </div>
    <div className="periodic-toolbar">
      <span className="small muted" role="status">{matches.length} of {elements.length} elements</span>
      {entry && <a className="text-link small" href="#element-details">{entry.name} details <ArrowDown size={14}/></a>}
    </div>
    {entry ? <>
      <div className={search ? "element-grid element-grid-search" : "element-grid"} aria-label="Periodic table elements">
        {Array.from({ length:18 },(_,index) => <span key={index} className="group-number" aria-hidden="true" style={{ gridColumn:index+1 }}>{index+1}</span>)}
        {elements.map(item => visible.has(item.number) && <button
          key={item.number} className="element-tile" data-family={families[item.family]} data-tooltip-end={item.column >= 15 || undefined}
          style={{ gridColumn:item.column,gridRow:item.row }}
          aria-label={item.symbol + ', atomic number ' + item.number} aria-pressed={entry.number === item.number}
          aria-describedby={'element-tip-' + item.number} onClick={() => setSelected(item.number)}>
          <small>{item.number}</small><strong>{item.symbol}</strong><span className="tile-name">{item.name}</span>
          <span className="element-tooltip" id={'element-tip-' + item.number} role="tooltip">{item.name} · {item.family}<br/>{item.weight ? 'Atomic weight ' + item.weightLabel : 'No standard atomic weight'}{item.state && ' · ' + item.state}</span>
        </button>)}
      </div>
      <ElementDetails key={entry.number} entry={entry}/>
    </> : <div className="element-empty"><FlaskConical size={26} aria-hidden="true"/><strong>No matching elements</strong><p>Try an element name, symbol, or atomic number, or choose another family.</p></div>}
    <p className="small muted">Phase changes and densities depend on pressure, temperature, and allotrope. Carbon and arsenic sublime at atmospheric pressure. Values for short-lived elements may be predictions.</p>
    <div className="control-row small"><a className="text-link" href="https://pubchem.ncbi.nlm.nih.gov/periodic-table/">PubChem properties</a><a className="text-link" href="https://ciaaw.org/abridged-atomic-weights.htm">CIAAW weights</a><a className="text-link" href="https://github.com/Bowserinator/Periodic-Table-JSON">Appearance data and attribution</a></div>
  </div>
}
