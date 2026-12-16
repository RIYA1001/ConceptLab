import { Download, Maximize2, Minus, Plus } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import type { PointerEvent, RefObject } from 'react'
import { bondName } from '../chemistry/model'
import type { Depiction, Point, Selection } from '../chemistry/model'

export type Highlight = { kind: 'atom' | 'bond'; id: number; tone: 'formed' | 'broken' | 'changed' | 'shared' }
export type ElectronArrow = { from: Selection; to: Selection; bend?: number; label: string }
const allowed = new Set(['svg','path','rect','ellipse','circle','line','polyline','polygon','text','tspan','g'])
const attributes = new Set(['d','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','class','fill','stroke','points','transform','width','height','font-size','font-family','font-weight','text-anchor','opacity','stroke-width','fill-opacity','stroke-opacity'])
const styleKeys = new Set(['fill','fill-rule','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-linecap','stroke-linejoin','stroke-dasharray','font-size','font-family','font-weight','text-anchor'])
const styleValue = /^[#\w.,% -]+$/

function sanitize(svg: string) {
  const root = new DOMParser().parseFromString(svg,'image/svg+xml').documentElement
  if (root.localName !== 'svg') return ''
  function clean(element: Element) {
    for (const child of Array.from(element.children)) {
      if (child.namespaceURI !== 'http://www.w3.org/2000/svg' || !allowed.has(child.localName)) child.remove()
      else clean(child)
    }
    for (const attr of Array.from(element.attributes)) {
      if (attr.name === 'style') {
        const safe = attr.value.split(';').flatMap(declaration => {
          const [key,value] = declaration.split(':').map(part => part.trim())
          if (!value || !styleKeys.has(key) || !styleValue.test(value)) return []
          return [key + ':' + ((key === 'fill' || key === 'stroke') && value.toUpperCase() === '#000000' ? 'currentColor' : value)]
        })
        element.setAttribute('style',safe.join(';'))
      } else if (!attributes.has(attr.name) || /url\s*\(/i.test(attr.value)) element.removeAttribute(attr.name)
    }
  }
  clean(root)
  return root.innerHTML
}

const paint = { formed: '#2c995f', broken: '#dd5b62', changed: '#d49c28', shared: '#61a9c4' }
const centerOf = (drawing: Depiction, selection: Selection): Point | undefined => {
  if (!selection) return
  if (selection.kind === 'atom') return drawing.points[selection.id]
  const bond = drawing.graph.bonds[selection.id]
  if (!bond) return
  const [a,b] = [drawing.points[bond.a],drawing.points[bond.b]]
  return [(a[0]+b[0])/2,(a[1]+b[1])/2]
}

function curvedArrow(drawing: Depiction, arrow: ElectronArrow) {
  const from = centerOf(drawing,arrow.from)
  const to = centerOf(drawing,arrow.to)
  if (!from || !to) return null
  const dx = to[0]-from[0], dy = to[1]-from[1]
  const distance = Math.hypot(dx,dy)
  if (distance < 10) return null
  const bend = Math.min(83,distance*.44)*(arrow.bend ?? 1)
  const ux = dx/distance, uy = dy/distance
  const start: Point = [from[0]+ux*13,from[1]+uy*13]
  const end: Point = [to[0]-ux*12,to[1]-uy*12]
  const control: Point = [(from[0]+to[0])/2-uy*bend,(from[1]+to[1])/2+ux*bend]
  return { d: 'M ' + start.join(' ') + ' Q ' + control.join(' ') + ' ' + end.join(' '), start }
}

type Props = {
  drawing: Depiction; title: string; selection?: Selection; onSelect?: (selection: Selection) => void;
  highlights?: Highlight[]; arrows?: ElectronArrow[]; activeArrow?: number; controls?: boolean; compact?: boolean;
}

export function Molecule2D({ drawing,title,selection,onSelect,highlights = [],arrows = [],activeArrow,controls = true,compact = false }: Props) {
  const svg = useRef<SVGSVGElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const drag = useRef(false)
  const [view,setView] = useState({ x: 0,y: 0,zoom: 1 })
  const [exportError,setExportError] = useState('')
  const marker = useId().replace(/[^a-z0-9-]/gi,'')
  const markup = useMemo(() => sanitize(drawing.svg),[drawing.svg])
  const graph = drawing.graph
  const zoom = (scale: number) => setView(old => ({ ...old,zoom: Math.max(.42,Math.min(4.5,old.zoom*scale)) }))
  const handleDown = (event: PointerEvent<SVGSVGElement>) => {
    if (!controls || event.button !== 0) return
    if (!pointers.current.size) drag.current = false
    pointers.current.set(event.pointerId,[event.clientX,event.clientY])
  }
  const handleMove = (event: PointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(event.pointerId)
    if (!prev) return
    const move: Point = [event.clientX-prev[0],event.clientY-prev[1]]
    const matrix = svg.current?.getScreenCTM()
    if (!matrix || (!drag.current && Math.hypot(...move) < 4)) return
    drag.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1]
    pointers.current.set(event.pointerId,[event.clientX,event.clientY])
    if (other) {
      const initial = Math.hypot(prev[0]-other[0],prev[1]-other[1])
      const next = Math.hypot(event.clientX-other[0],event.clientY-other[1])
      if (initial > 8) zoom(next/initial)
      return
    }
    setView(old => ({ ...old,x: old.x + move[0]/matrix.a,y: old.y + move[1]/matrix.d }))
  }
  const handleUp = (event: PointerEvent<SVGSVGElement>) => { pointers.current.delete(event.pointerId) }
  const select = (value: Selection) => { if (!controls || !drag.current) onSelect?.(value) }
  const doExport = (format: 'svg' | 'png') => {
    setExportError('')
    void exportDrawing(svg,title,format).catch(() => setExportError('The browser could not export this drawing.'))
  }
  return <div className={'molecule-view' + (compact ? ' compact' : '')}>
    <svg ref={svg} className={'structure-svg' + (controls ? ' interactive' : '')} viewBox={'0 0 ' + drawing.width + ' ' + drawing.height} role="group" aria-label={title + ' molecular structure'} onPointerDown={handleDown} onPointerMove={handleMove} onPointerUp={handleUp} onPointerCancel={handleUp} onPointerLeave={handleUp}>
      <defs><marker id={marker} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10L2.4 5z" fill="#8962ba"/></marker></defs>
      <g transform={'translate(' + (drawing.width/2+view.x) + ' ' + (drawing.height/2+view.y) + ') scale(' + view.zoom + ') translate(' + (-drawing.width/2) + ' ' + (-drawing.height/2) + ')'}>
        {highlights.map(({ kind,id,tone },index) => {
          const color = paint[tone]
          if (kind === 'atom') {
            const point = drawing.points[id]
            return point && <circle key={index} cx={point[0]} cy={point[1]} r="14" fill={color} fillOpacity=".24" stroke={color} strokeWidth="2"/>
          }
          const bond = graph.bonds[id]
          if (!bond) return null
          const [a,b] = [drawing.points[bond.a],drawing.points[bond.b]]
          return <line key={index} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={tone === 'shared' ? 8 : 13} opacity={tone === 'shared' ? '.29' : '.66'} strokeLinecap="round"/>
        })}
        {selection?.kind === 'bond' && graph.bonds[selection.id] && (() => {
          const bond = graph.bonds[selection.id]
          const [a,b] = [drawing.points[bond.a],drawing.points[bond.b]]
          return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#52b58f" strokeWidth="13" opacity=".55" strokeLinecap="round"/>
        })()}
        <g className="svg-chemistry" dangerouslySetInnerHTML={{ __html: markup }}/>
        {onSelect && graph.bonds.map(bond => {
          const [a,b] = [drawing.points[bond.a],drawing.points[bond.b]]
          return <line className="bond-hit" data-interface="" key={bond.id} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="transparent" strokeWidth="19" role="button" tabIndex={0} aria-label={bondName(bond.order) + ' bond ' + (bond.id+1)} aria-pressed={selection?.kind === 'bond' && selection.id === bond.id} onClick={() => select({ kind:'bond',id:bond.id })} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect({ kind:'bond',id:bond.id }) } }}/>
        })}
        {onSelect && graph.atoms.map(atom => {
          const [x,y] = drawing.points[atom.id]
          const picked = selection?.kind === 'atom' && selection.id === atom.id
          return <circle className="atom-hit" data-interface={picked ? undefined : ''} key={atom.id} cx={x} cy={y} r="13" fill={picked ? '#52b58f38' : 'transparent'} stroke={picked ? '#26815f' : 'transparent'} strokeWidth="2" role="button" tabIndex={0} aria-label={'Atom ' + (atom.id+1) + ', ' + atom.element} aria-pressed={picked} onClick={() => select({ kind:'atom',id:atom.id })} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect({ kind:'atom',id:atom.id }) } }}/>
        })}
        {arrows.map((arrow,index) => {
          const shape = curvedArrow(drawing,arrow)
          if (!shape) return null
          return <g key={index} opacity={activeArrow === undefined || activeArrow === index ? 1 : .24} pointerEvents="none"><title>{arrow.label}</title><path d={shape.d} fill="none" stroke="#8962ba" strokeWidth="3.5" markerEnd={'url(#' + marker + ')'}/>{arrow.from?.kind === 'atom' && <circle cx={shape.start[0]} cy={shape.start[1]} r="3" fill="#8962ba"/>}</g>
        })}
      </g>
    </svg>
    {controls && <div className="canvas-toolbar"><div className="control-row"><button className="icon-button" title="Zoom in" aria-label="Zoom in" onClick={() => zoom(1.23)}><Plus size={17}/></button><button className="icon-button" title="Zoom out" aria-label="Zoom out" onClick={() => zoom(1/1.23)}><Minus size={17}/></button><button className="icon-button" title="Reset view" aria-label="Reset view" onClick={() => setView({ x:0,y:0,zoom:1 })}><Maximize2 size={16}/></button></div><div className="control-row"><button className="chip" onClick={() => doExport('svg')}><Download size={14}/> SVG</button><button className="chip" onClick={() => doExport('png')}><Download size={14}/> PNG</button></div></div>}
    {exportError && <p className="notice error" role="alert">{exportError}</p>}
  </div>
}

export async function exportDrawing(svg: RefObject<SVGSVGElement | null>, title: string, format: 'svg' | 'png') {
  if (!svg.current) throw new Error('Drawing unavailable')
  const clone = svg.current.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns','http://www.w3.org/2000/svg')
  const box = svg.current.viewBox.baseVal
  clone.setAttribute('width',String(box.width))
  clone.setAttribute('height',String(box.height))
  clone.style.color = '#172921'
  clone.querySelectorAll('[data-interface]').forEach(node => node.remove())
  const file = new Blob([new XMLSerializer().serializeToString(clone)],{ type:'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(file)
  const save = (href: string) => {
    const link = document.createElement('a')
    link.href = href
    link.download = (title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'conceptlab-structure') + '.' + format
    link.click()
  }
  if (format === 'svg') {
    save(url)
    window.setTimeout(() => URL.revokeObjectURL(url),1500)
    return
  }
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = box.width*2
    canvas.height = box.height*2
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas unavailable')
    context.fillStyle = '#fff'
    context.fillRect(0,0,canvas.width,canvas.height)
    context.drawImage(image,0,0,canvas.width,canvas.height)
    save(canvas.toDataURL('image/png'))
  } finally { URL.revokeObjectURL(url) }
}
