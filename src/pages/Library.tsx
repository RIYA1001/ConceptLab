import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, BookOpen, LibraryBig, Search } from 'lucide-react'
import { functionalGroups } from '../chemistry/catalog'
import { PeriodicTable } from '../components/PeriodicTable'
import { geometryReference, glossary, lessons } from '../chemistry/lessons'
import { MoleculePreview } from '../components/MoleculePreview'
import { WorkspaceHeading } from '../components/WorkspaceHeading'

const categories = ['Periodic Table','Organic Functional Groups','Molecular Geometry','Chemical Bonding','Chemical Notation','IUPAC Nomenclature','Organic Chemistry Terminology'] as const
type Category = typeof categories[number]
const includes = (item: string,query: string) => item.toLowerCase().includes(query.trim().toLowerCase())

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
      <label className="search-form"><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder={category === 'Periodic Table' ? 'Search an element name, symbol, or number' : 'Search the chemistry reference'} aria-label="Search chemistry reference"/></label>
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
