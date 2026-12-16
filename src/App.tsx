import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronRight, CircleHelp, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Settings2, Sun, X } from 'lucide-react'
import { navigation } from './navigation'
import { Explore } from './pages/Explore'
import { useSession } from './state/session'
import './App.css'

const MolecularLab = lazy(() => import('./pages/MolecularLab'))
const TransformationLab = lazy(() => import('./pages/TransformationLab'))
const Mechanisms = lazy(() => import('./pages/Mechanisms'))
const StructureBuilder = lazy(() => import('./pages/StructureBuilder'))
const Library = lazy(() => import('./pages/Library'))
const Demo = lazy(() => import('./pages/Demo'))

const darkQuery = '(prefers-color-scheme: dark)'
function subscribeTheme(change: () => void) {
  const media = window.matchMedia(darkQuery)
  media.addEventListener('change',change)
  return () => media.removeEventListener('change',change)
}
const systemDark = () => window.matchMedia(darkQuery).matches

function LegacyVisualizer() {
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  if (!params.has('view')) params.set('view','3d')
  return <Navigate replace to={'/molecular-lab?' + params}/>
}

function Workspace() {
  const location = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const [dialog, setDialog] = useState<'search' | 'settings' | 'about' | null>(null)
  const [query, setQuery] = useState('')
  const modal = useRef<HTMLDialogElement>(null)
  const { theme, setTheme, hydrogens, setHydrogens, representation, setRepresentation } = useSession()
  const prefersDark = useSyncExternalStore(subscribeTheme,systemDark)
  const isDark = theme === 'dark' || (theme === 'system' && prefersDark)
  const menuOpen = menuPath === location.pathname
  const active = navigation.find(item => item.path === location.pathname)
  const matches = navigation.filter(item => (item.label + ' ' + item.description).toLowerCase().includes(query.trim().toLowerCase()))

  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => { window.scrollTo(0,0) }, [location.pathname])
  useEffect(() => {
    const openSearch = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setQuery('')
        setDialog('search')
      }
      if (event.key === 'Escape') setMenuPath(null)
    }
    window.addEventListener('keydown', openSearch)
    return () => window.removeEventListener('keydown', openSearch)
  }, [])
  useEffect(() => {
    const node = modal.current
    if (dialog && node && !node.open) node.showModal()
    if (!dialog && node?.open) node.close()
  }, [dialog])

  const closeMenu = () => setMenuPath(null)
  const openDialog = (next: typeof dialog) => {
    closeMenu()
    setQuery('')
    setDialog(next)
  }

  return <div className={'workspace' + (collapsed ? ' rail-collapsed' : '')}>
    <a className="skip-link" href="#main-content">Skip to workspace</a>
    {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={closeMenu}/>}
    <aside id="workspace-navigation" className={'sidebar' + (menuOpen ? ' mobile-open' : '')}>
      <div className="sidebar-head">
        <Link to="/" className="brand" aria-label="ConceptLab home" onClick={closeMenu}><img src={import.meta.env.BASE_URL + 'conceptlab.svg'} alt=""/><span className="brand-name">Concept<span>Lab</span><small>ORGANIC CHEMISTRY</small></span></Link>
        <button className="icon-button mobile-close" aria-label="Close navigation" onClick={closeMenu}><X size={19}/></button>
      </div>
      <nav className="sidebar-content" aria-label="Workspace">
        {(['Explore', 'Workspaces', 'Library'] as const).map(group => <div className="navigation-group" key={group}>
          <p>{group}</p>
          {navigation.filter(item => item.group === group).map(({ path, label, icon: Icon }) => <NavLink end to={path} key={path} title={label} onClick={closeMenu}><Icon size={18} strokeWidth={1.75}/><span>{label}</span></NavLink>)}
        </div>)}
      </nav>
      <div className="sidebar-footer">
        <button title="Visualization preferences" onClick={() => openDialog('settings')}><Settings2 size={18}/><span>Preferences</span></button>
        <button title="About ConceptLab" onClick={() => openDialog('about')}><CircleHelp size={18}/><span>About ConceptLab</span></button>
        <button className="rail-toggle" title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(value => !value)}>{collapsed ? <PanelLeftOpen size={18}/> : <PanelLeftClose size={18}/>}<span>Collapse sidebar</span></button>
      </div>
    </aside>
    <div className="workspace-body">
      <header className="topbar">
        <button className="icon-button mobile-menu" aria-controls="workspace-navigation" aria-expanded={menuOpen} aria-label="Open navigation" onClick={() => setMenuPath(menuOpen ? null : location.pathname)}><Menu size={21}/></button>
        <div className="breadcrumb"><Link to="/">ConceptLab</Link><ChevronRight size={14}/><span>{active?.label ?? 'Workspace'}</span></div>
        <div className="top-actions">
          <button className="search-trigger" onClick={() => openDialog('search')} aria-label="Search ConceptLab"><Search size={16}/><span>Find a tool or molecule</span><kbd>Ctrl K</kbd></button>
          <button className="icon-button theme-button" title={isDark ? 'Use light theme' : 'Use dark theme'} aria-label={isDark ? 'Use light theme' : 'Use dark theme'} onClick={() => setTheme(isDark ? 'light' : 'dark')}>{isDark ? <Sun size={19}/> : <Moon size={18}/>}</button>
        </div>
      </header>
      <main id="main-content" className="main-content" tabIndex={-1}>
        <Suspense fallback={<p className="loading" role="status">Opening workspace…</p>}>
          <Routes>
            <Route path="/" element={<Explore/>}/>
            <Route path="/molecular-lab" element={<MolecularLab key="lab"/>}/>
            <Route path="/transformations" element={<TransformationLab/>}/>
            <Route path="/mechanisms" element={<Mechanisms/>}/>
            <Route path="/visualizer" element={<LegacyVisualizer/>}/>
            <Route path="/structure-builder" element={<StructureBuilder/>}/>
            <Route path="/learn" element={<Library key="learn"/>}/>
            <Route path="/reference" element={<Library key="reference" reference/>}/>
            <Route path="/demo" element={<Demo/>}/>
            <Route path="*" element={<section className="panel empty-state"><h1>Workspace not found</h1><Link className="button primary" to="/">Return to Explore <ArrowRight size={16}/></Link></section>}/>
          </Routes>
        </Suspense>
      </main>
      <footer className="workspace-footer"><span>ConceptLab</span><span>Interactive organic chemistry workspace</span></footer>
    </div>
    <dialog ref={modal} className="app-dialog" onClose={() => setDialog(null)} onClick={event => { if (event.target === event.currentTarget) setDialog(null) }}>
      {dialog && <div className="dialog-inner">
        <div className="section-title"><h2>{dialog === 'search' ? 'Search ConceptLab' : dialog === 'settings' ? 'Visualization preferences' : 'About ConceptLab'}</h2><button className="icon-button" aria-label="Close dialog" onClick={() => setDialog(null)}><X size={20}/></button></div>
        {dialog === 'search' && <><form className="search-form" onSubmit={event => { event.preventDefault(); if (query.trim()) { navigate('/molecular-lab?input=' + encodeURIComponent(query.trim())); setDialog(null) } }}><Search size={18}/><input autoFocus aria-label="Search for a tool or molecule" placeholder="Try ethanol or molecular lab" value={query} onChange={event => setQuery(event.target.value)}/></form><div className="search-results">{matches.map(({ path, label, icon: Icon }) => <Link key={path} to={path} onClick={() => setDialog(null)}><Icon size={18}/>{label}<ArrowRight size={16}/></Link>)}{query.trim() && <Link to={'/molecular-lab?input=' + encodeURIComponent(query.trim())} onClick={() => setDialog(null)}>Inspect “{query.trim()}” as a molecule <ArrowRight size={16}/></Link>}</div></>}
        {dialog === 'settings' && <div className="settings-list">
          <label>Interface theme <select value={theme} onChange={event => setTheme(event.target.value === 'dark' ? 'dark' : event.target.value === 'light' ? 'light' : 'system')}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
          <label>Show explicit hydrogens <input type="checkbox" checked={hydrogens} onChange={event => setHydrogens(event.target.checked)}/></label>
          <label>3D display style <select value={representation} onChange={event => setRepresentation(event.target.value === 'space' ? 'space' : event.target.value === 'stick' ? 'stick' : 'ball')}><option value="ball">Ball and stick</option><option value="space">Space filling</option><option value="stick">Stick</option></select></label>
        </div>}
        {dialog === 'about' && <div className="prose"><p>ConceptLab is an interactive organic chemistry workspace for exploring molecules, inspecting bonds, and tracing chemical transformations.</p><p>Molecule processing runs on your device with RDKit. Workspace inputs and preferences are stored for the current browser tab.</p></div>}
      </div>}
    </dialog>
  </div>
}

export default function App() {
  return <BrowserRouter basename={import.meta.env.BASE_URL}><Workspace/></BrowserRouter>
}
