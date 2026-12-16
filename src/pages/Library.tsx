import records from '../chemistry/elements.json'
import appearanceData from '../chemistry/appearances.json'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, BookOpen, LibraryBig, Search } from 'lucide-react'
import { functionalGroups } from '../chemistry/catalog'
import { elements } from '../chemistry/model'
import { geometryReference, glossary, lessons } from '../chemistry/lessons'
import { MoleculePreview } from '../components/MoleculePreview'
import { WorkspaceHeading } from '../components/WorkspaceHeading'

const categories = ['Periodic Table','Organic Functional Groups','Molecular Geometry','Chemical Bonding','Chemical Notation','IUPAC Nomenclature','Organic Chemistry Terminology'] as const
type Category = typeof categories[number]
const periods: { period: number; atoms: number[] }[] = [
  { period:1,atoms:[1,...Array<number>(16).fill(0),2] },
  { period:2,atoms:[3,4,...Array<number>(10).fill(0),5,6,7,8,9,10] },
  { period:3,atoms:[11,12,...Array<number>(10).fill(0),13,14,15,16,17,18] },
  { period:4,atoms:Array.from({ length:18 },(_,index) => 19+index) },
  { period:5,atoms:Array.from({ length:18 },(_,index) => 37+index) },
  { period:6,atoms:[55,56,57,...Array.from({ length:15 },(_,index) => 72+index)] },
  { period:7,atoms:[87,88,89,...Array.from({ length:15 },(_,index) => 104+index)] },
  { period:6,atoms:[0,0,0,...Array.from({ length:14 },(_,index) => 58+index)] },
  { period:7,atoms:[0,0,0,...Array.from({ length:14 },(_,index) => 90+index)] },
]
const elementNames = Object.fromEntries(records.map(item => [item.symbol,item.name]))
const appearance = new Map(appearanceData.map(item => [item.symbol,item.appearance]))
const elementNotes: Record<string,string> = {
  C:'Four valence electrons allow carbon to form varied covalent networks.',H:'Hydrogen contributes one valence electron to a typical covalent bond.',
  N:'Neutral amine nitrogen typically makes three bonds and has a lone pair.',O:'Neutral oxygen typically forms two bonds and has two lone pairs.',
  Cl:'Chlorine often forms one bond in organic molecules, and chloride can act as a leaving group.',Br:'Carbon–bromine bonds occur in haloalkanes and aryl bromides.',
  S:'Sulfur appears in thiols, sulfides, and oxidized groups such as sulfonates.',P:'Phosphorus is central to phosphates and many organophosphorus reagents.',
}
const knownExamples: Record<string,string> = { H:'Water',C:'Benzene',N:'Methylamine',O:'Ethanol',S:'CS',Cl:'CCCl',Br:'Bromoethane',I:'CI' }
const includes = (item: string,query: string) => item.toLowerCase().includes(query.trim().toLowerCase())

function PeriodicTable({ query }: { query: string }) {
  const [selected,setSelected] = useState(6)
  const match = (number: number) => includes(elements[number] + ' ' + (elementNames[elements[number]] ?? '') + ' ' + number,query)
  const hit = elements.slice(1).map((_,index) => index+1).filter(match)
  const number = query.trim() && hit.length && !hit.includes(selected) ? hit[0] : selected
  const entry = records[number-1]
  const symbol = entry.symbol
  const odor = ['H','He','N','O','Ne','Ar','Kr','Xe'].includes(symbol) ? 'Odorless gas' : symbol === 'Cl' || symbol === 'Br' ? 'Pungent' : 'Not documented in this reference'
  const properties = [
    ['Appearance and color',appearance.get(symbol)],['Odor',odor],['Standard atomic weight',entry.weight ? entry.weightLabel : 'No standard atomic weight'],['Classification',entry.category],
    ['Standard state',entry.state],['Density (g/cm³)',entry.density],['Melting point (K)',entry.melting],['Boiling point (K)',entry.boiling],
    ['Electron configuration',entry.configuration],['Oxidation states',entry.oxidation],['Electronegativity (Pauling)',entry.electronegativity],['First ionization energy (eV)',entry.ionization],
  ]
  const period = periods.find(row => row.atoms.includes(number))?.period
  const groups = periods.find(row => row.atoms.includes(number))?.atoms
  const group = groups && groups.length === 18 ? groups.indexOf(number)+1 : undefined
  const tableCell = (number: number) => <button key={number} className={'element-cell' + (!match(number) ? ' filtered' : '') + (elementNotes[elements[number]] ? ' organic-element' : '')} aria-label={elements[number] + ', atomic number ' + number} aria-pressed={number === selected} onClick={() => setSelected(number)}><small>{number}</small><strong>{elements[number]}</strong></button>
  return <div className="page-stack">
    <div className="periodic-table" aria-label="Periodic table">{periods.flatMap((row,position) => Array.from({ length:18 },(_,index) => row.atoms[index] ? tableCell(row.atoms[index]) : <span className="element-placeholder" key={'space-' + position + '-' + index}/>))}</div>
    <div className="periodic-mobile" aria-label="Elements">{hit.map(tableCell)}</div>
    {query.length > 0 && !hit.length && <p className="notice">No element matches this search. Try a symbol or atomic number.</p>}
    <div className="element-detail"><strong>{symbol}</strong><div><h3>{elementNames[symbol] ?? symbol}</h3><p>Atomic number {number} · Period {period}{group ? ' · Group ' + group : ''}</p>{elementNotes[symbol] && <p>{elementNotes[symbol]}</p>}{knownExamples[symbol] && <Link className="text-link small" to={'/molecular-lab?input=' + encodeURIComponent(knownExamples[symbol])}>Inspect an example molecule</Link>}</div></div>
    <dl className="property-grid">{properties.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Not reported'}</dd></div>)}</dl>
    <p className="small muted">Phase changes and densities depend on pressure, temperature, and allotrope. Carbon and arsenic sublime at atmospheric pressure. Values for short-lived elements may be predictions.</p>
    <div className="control-row small"><a className="text-link" href="https://pubchem.ncbi.nlm.nih.gov/periodic-table/">PubChem properties</a><a className="text-link" href="https://ciaaw.org/abridged-atomic-weights.htm">CIAAW weights</a><a className="text-link" href="https://github.com/Bowserinator/Periodic-Table-JSON">Appearance data and attribution</a></div>
  </div>
}

const topicRefs: Record<Exclude<Category,'Periodic Table'>, { title: string; detail: string; example?: string }[]> = {
  'Organic Functional Groups': functionalGroups.map(group => ({ title:group.name,detail:group.description })),
  'Molecular Geometry': geometryReference.map(([title,detail,example]) => ({ title,detail,example })),
  'Chemical Bonding': [
    { title:'Single bond',detail:'A σ bond formed through electron sharing along the internuclear axis.',example:'Ethane' },
    { title:'Double bond',detail:'One σ bond and one π bond. The π overlap restricts rotation.',example:'Ethene' },
    { title:'Triple bond',detail:'One σ bond and two π bonds. The neighboring carbon bond axes in ethyne are linear.',example:'Ethyne' },
    { title:'Aromatic bonding',detail:'π electrons are delocalized across a cyclic conjugated system.',example:'Benzene' },
    { title:'Hydrogen bonding',detail:'An attractive interaction involving a hydrogen bonded to a donor atom and an electron-rich acceptor.',example:'Water' },
  ],
  'Chemical Notation': [
    { title:'Molecular formula',detail:'Element symbols and atom counts, for example C₂H₆O. A molecular formula can match multiple structures.',example:'Ethanol' },
    { title:'Condensed structural formula',detail:'Groups are written in connectivity order where customary, for example CH₃COOH.',example:'Acetic acid' },
    { title:'SMILES',detail:'A line notation for atoms and bonds. Lowercase organic atom symbols indicate aromaticity. Brackets provide charges, isotopes, or hydrogen counts.',example:'CC(=O)O' },
    { title:'Isomeric SMILES',detail:'SMILES with stereochemical markers such as @ for local tetrahedral order and slash marks for double-bond geometry.',example:'L-Lactic acid' },
    { title:'InChI',detail:'A layered identifier for representing a chemical substance. Layers can describe formula, connectivity, charge, isotopes, and stereochemistry.',example:'Ethanol' },
  ],
  'IUPAC Nomenclature': [
    { title:'Parent structure',detail:'Choose a parent consistent with the principal characteristic group, unsaturation, and the applicable parent selection rules.' },
    { title:'Locants',detail:'Numbers locate substituents, groups, or unsaturation within the parent. The 2 in 2-methylpropane locates its methyl group.',example:'2-Methylpropane' },
    { title:'Suffixes',detail:'Suffixes such as -ol, -one, and -oic acid communicate the principal characteristic group.',example:'Acetic acid' },
    { title:'Stereodescriptors',detail:'Prefixes such as (R), (S), (E), and (Z) specify resolved stereochemistry under sequence rules.',example:'trans-2-Butene' },
  ],
  'Organic Chemistry Terminology': glossary.map(([title,detail]) => ({ title,detail })),
}

function Reference() {
  const [query,setQuery] = useState('')
  const [category,setCategory] = useState<Category>('Periodic Table')
  const filtered = (category === 'Periodic Table' ? [] : topicRefs[category]).filter(item => includes(item.title + ' ' + item.detail,query))
  const crossMatches = query.trim() ? categories.filter((item): item is Exclude<Category,'Periodic Table'> => item !== 'Periodic Table').flatMap(item => topicRefs[item].filter(entry => includes(entry.title + ' ' + entry.detail,query)).map(entry => ({ ...entry,category:item }))) : []
  return <div className="page-stack">
    <WorkspaceHeading section="Library" title="Chemistry Reference" description="Look up elements, functional groups, molecular geometry, bonding, notation, and terminology." icon={LibraryBig}/>
    <div className="panel panel-pad library-nav">
      <label className="search-form"><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search the chemistry reference" aria-label="Search chemistry reference"/></label>
      <div className="control-row" aria-label="Reference category">{categories.map(item => <button className="chip" key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}</div>
    </div>
    <section className="panel panel-pad reference-content"><h2>{category}</h2>
      {category === 'Periodic Table' ? <PeriodicTable query={query}/> : <div className="reference-grid">{filtered.map(item => <div className="reference-card" key={item.title}><h3>{item.title}</h3><p>{item.detail}</p>{item.example && <Link className="text-link small" to={'/molecular-lab?input=' + encodeURIComponent(item.example)}>Inspect {item.example}</Link>}</div>)}{!filtered.length && <p className="notice">No entries in this category match the search.</p>}</div>}
    </section>
    {!!crossMatches.length && <section className="panel panel-pad reference-content"><h2>Search results across the reference</h2><div className="reference-grid">{crossMatches.map(item => <div className="reference-card" key={item.category+item.title}><button className="text-link small" onClick={() => setCategory(item.category)}>{item.category}</button><h3>{item.title}</h3><p>{item.detail}</p></div>)}</div></section>}
  </div>
}

function Concepts() {
  const [query,setQuery] = useState('')
  const [group,setGroup] = useState('Fundamentals')
  const [choice,setChoice] = useState(lessons[0].title)
  const list = lessons.filter(item => query.trim() ? includes(item.title + ' ' + item.text,query) : item.group === group)
  const active = list.find(item => item.title === choice) ?? list[0]
  return <div className="page-stack">
    <WorkspaceHeading section="Library" title="Learn Concepts" description="Explore organic chemistry through short explanations and interactive molecular examples." icon={BookOpen}/>
    <div className="panel panel-pad library-nav"><label className="search-form"><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search concepts" aria-label="Search concepts"/></label><div className="control-row">{['Fundamentals','Intermediate','Advanced'].map(item => <button className="chip" key={item} aria-pressed={group === item && !query} onClick={() => { setGroup(item); setQuery('') }}>{item}</button>)}</div></div>
    <div className="library-layout">
      <nav className="panel lesson-list" aria-label="Concept topics">{list.map(item => <button key={item.title} aria-pressed={active?.title === item.title} onClick={() => setChoice(item.title)}>{item.title}<ArrowUpRight size={14}/></button>)}{!list.length && <p className="notice">No concepts match this search.</p>}</nav>
      {active && <article className="panel panel-pad concept-article"><div className="page-eyebrow">{active.group}</div><h2>{active.title}</h2><p className="prose">{active.text}</p><MoleculePreview key={active.example} input={active.example} interactive/><p className="prose">{active.detail}</p><div className="control-row"><Link className="button primary" to={'/molecular-lab?input=' + encodeURIComponent(active.example)}>Inspect in Molecular Lab <ArrowUpRight size={16}/></Link><Link className="button" to={'/molecular-lab?view=3d&input=' + encodeURIComponent(active.example)}>Open 3D view</Link></div></article>}
    </div>
  </div>
}

export default function Library({ reference = false }: { reference?: boolean }) {
  return reference ? <Reference/> : <Concepts/>
}
