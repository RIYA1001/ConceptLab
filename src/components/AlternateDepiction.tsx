import { useEffect, useRef, useState } from 'react'
import { useSession } from '../state/session'

export default function AlternateDepiction({ smiles,name }: { smiles: string; name: string }) {
  const target = useRef<HTMLCanvasElement>(null)
  const [failure,setFailure] = useState(false)
  const theme = useSession(state => state.theme)
  useEffect(() => {
    let mounted = true
    void import('smiles-drawer').then(({ default: SmilesDrawer }) => {
      const canvas = target.current
      if (!mounted || !canvas) return
      const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
      SmilesDrawer.parse(smiles, graph => {
        const drawer = new SmilesDrawer.Drawer({ width:600,height:300,padding:24 })
        drawer.draw(graph,canvas,dark ? 'dark' : 'light')
      },() => { if (mounted) setFailure(true) })
    }).catch(() => { if (mounted) setFailure(true) })
    return () => { mounted = false }
  },[smiles,theme])
  return failure ? <p className="notice warning">This structure is outside the alternate renderer’s supported notation. You can inspect it in the RDKit view above.</p> : <canvas ref={target} width={600} height={300} role="img" aria-label={'Alternate skeletal drawing of ' + name}/>
}
