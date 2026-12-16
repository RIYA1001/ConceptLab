import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, FlaskConical, Play, RotateCcw } from 'lucide-react'
import { navigation } from '../navigation'

const ring = [[116, 73], [199, 53], [265, 103], [248, 173], [165, 195], [99, 145]]
const hydrogens = [[83, 34], [223, 14], [322, 92], [275, 215], [143, 236], [43, 155]]

function BenzeneArtwork() {
  const [picked, setPicked] = useState<number | null>(null)
  return <div className="hero-artwork">
    <svg className="molecule-hero" viewBox="0 0 366 257" role="group" aria-label="Interactive benzene model">
      <defs>
        <radialGradient id="hero-carbon" cx="30%" cy="22%" r="76%"><stop stopColor="#def7da"/><stop offset=".34" stopColor="#9dddaf"/><stop offset=".74" stopColor="#3b9771"/><stop offset="1" stopColor="#206149"/></radialGradient>
        <radialGradient id="hero-hydrogen" cx="32%" cy="25%" r="78%"><stop stopColor="#f0fff0"/><stop offset=".45" stopColor="#b9d9ca"/><stop offset="1" stopColor="#638e7f"/></radialGradient>
        <linearGradient id="hero-bond" x2="0" y2="1"><stop stopColor="#a6d8bd"/><stop offset="1" stopColor="#4f917a"/></linearGradient>
      </defs>
      <g fill="none" stroke="#a5d3b4" opacity=".23"><ellipse cx="181" cy="125" rx="161" ry="111" strokeDasharray="2 6"/><path d="M181 5v242M12 125h338" strokeDasharray="3 6"/><ellipse cx="181" cy="125" rx="106" ry="79"/></g>
      <g stroke="url(#hero-bond)" strokeLinecap="round">
        {ring.map(([x,y], index) => <line key={'h' + index} x1={x} y1={y} x2={hydrogens[index][0]} y2={hydrogens[index][1]} strokeWidth="6"/>)}
        {ring.map(([x,y], index) => {
          const [nx,ny] = ring[(index + 1) % ring.length]
          return <g key={index}><line x1={x} y1={y} x2={nx} y2={ny} strokeWidth="12"/>{index % 2 === 0 && <line x1={x * .82 + 181 * .18} y1={y * .82 + 125 * .18} x2={nx * .82 + 181 * .18} y2={ny * .82 + 125 * .18} strokeWidth="5" opacity=".78"/>}</g>
        })}
      </g>
      {hydrogens.map(([x,y], index) => <circle key={index} cx={x} cy={y} r="10" fill="url(#hero-hydrogen)"/>)}
      {ring.map(([x,y], index) => <g key={index} role="button" tabIndex={0} aria-label={'Select carbon ' + (index + 1)} aria-pressed={picked === index} className="hero-atom" onClick={() => setPicked(picked === index ? null : index)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setPicked(picked === index ? null : index) } }}>
        <circle cx={x} cy={y} r="23" fill={picked === index ? '#f3e1ae' : 'transparent'} opacity=".7"/>
        <circle cx={x} cy={y} r="17" fill="url(#hero-carbon)" stroke={picked === index ? '#e8f4cd' : '#a6dfbb'} strokeOpacity=".55"/>
      </g>)}
    </svg>
    <div className="hero-art-label"><span className="molecule-dot"/><span>{picked === null ? 'Benzene' : 'Carbon ' + (picked + 1) + ' · aromatic sp²'}</span><span className="molecule-formula">C₆H₆</span>{picked !== null && <button onClick={() => setPicked(null)} aria-label="Reset atom selection"><RotateCcw size={14}/></button>}</div>
  </div>
}

const examples = [
  { name: 'Benzene', formula: 'C₆H₆', note: 'Aromatic rings', motif: 'ring' },
  { name: 'Ethanol', formula: 'C₂H₆O', note: 'Hydroxyl groups', motif: 'chain' },
  { name: 'Lactic acid', formula: 'C₃H₆O₃', note: 'Stereochemistry', motif: 'acid' },
] as const

function Motif({ type }: { type: typeof examples[number]['motif'] }) {
  return <svg className="mini-motif" viewBox="0 0 110 66" aria-hidden="true">
    {type === 'ring' && <><path d="m55 8 22 12.5v25L55 58 33 45.5v-25z"/><path d="m55 15 15 8.5M70 42 55 51M40 42V24"/></>}
    {type === 'chain' && <><path d="m24 42 24-15 19 11"/><text x="71" y="45">OH</text></>}
    {type === 'acid' && <><path d="m14 43 22-13 22 13 16-10m-38-3V15m20 24v15m5-14v14"/><text x="29" y="12">OH</text><text x="76" y="36">OH</text><text x="54" y="64">O</text></>}
  </svg>
}

export function Explore() {
  return <div className="explore-page">
    <section className="explore-hero">
      <div className="hero-copy">
        <div className="hero-kicker"><FlaskConical size={15}/> Organic chemistry workspace</div>
        <h1>Explore Chemistry.<br/><em>Understand Every Transformation.</em></h1>
        <p>Discover molecules, explore chemical bonds, and understand organic reactions through interactive 2D and 3D visualization.</p>
        <div className="hero-actions">
          <Link to="/molecular-lab" className="button hero-primary">Open Molecular Lab <ArrowRight size={17}/></Link>
          <Link to="/demo" className="button hero-secondary"><Play size={15}/> Try the demo</Link>
        </div>
      </div>
      <BenzeneArtwork/>
    </section>
    <section className="explore-section" aria-labelledby="tool-heading">
      <div className="section-title"><div><h2 id="tool-heading">Explore the workspace</h2><p>From molecular structure to reaction mechanisms.</p></div></div>
      <div className="tool-grid">
        {navigation.map(item => 'color' in item && <Link className="tool-card" key={item.path} to={item.path}>
          <div className="card-top"><span className={'tool-icon color-' + item.color}><item.icon size={22} strokeWidth={1.7}/></span><ArrowUpRight className="card-arrow" size={18}/></div>
          <h3>{'title' in item ? item.title : item.label}</h3><p>{item.description}</p>
        </Link>)}
      </div>
    </section>
    <section className="explore-section featured" aria-labelledby="featured-heading">
      <div className="section-title"><div><h2 id="featured-heading">Featured molecules</h2><p>Open a structure to inspect the concept in the Molecular Lab.</p></div></div>
      <div className="featured-grid">{examples.map(example => <Link className="featured-card" key={example.name} to={'/molecular-lab?input=' + encodeURIComponent(example.name)}><Motif type={example.motif}/><span><strong>{example.name}</strong><small>{example.formula} · {example.note}</small></span><ArrowUpRight size={17}/></Link>)}</div>
    </section>
  </div>
}
