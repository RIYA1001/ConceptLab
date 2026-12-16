import type { LucideIcon } from 'lucide-react'

export function WorkspaceHeading({ section,title,description,icon: Icon }: { section: string; title: string; description: string; icon: LucideIcon }) {
  return <header className="page-heading"><span className="page-eyebrow"><Icon size={15}/>{section}</span><h1>{title}</h1><p>{description}</p></header>
}
