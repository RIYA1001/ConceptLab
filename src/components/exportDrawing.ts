import type { RefObject } from 'react'

export async function exportDrawing(svg: RefObject<SVGSVGElement | null>, title: string, format: 'svg' | 'png') {
  if (!svg.current) throw new Error('Drawing unavailable')
  const clone = svg.current.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns','http://www.w3.org/2000/svg')
  const box = svg.current.viewBox.baseVal
  clone.setAttribute('width',String(box.width))
  clone.setAttribute('height',String(box.height))
  clone.style.colorScheme = 'light'
  clone.style.color = '#171929'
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
