import { Atom, BookOpen, Compass, FlaskConical, GitBranch, LibraryBig, Orbit, PenTool, PlayCircle } from 'lucide-react'

export const navigation = [
  { path: '/', label: 'Explore', icon: Compass, group: 'Explore', description: 'Discover ConceptLab.' },
  { path: '/molecular-lab', label: 'Molecular Lab', icon: FlaskConical, group: 'Workspaces', description: 'Decode chemical notation and inspect atoms, bonds, and molecular properties.', color: 'teal' },
  { path: '/transformations', label: 'Chemical Transformation Lab', title: 'Transformation Lab', icon: GitBranch, group: 'Workspaces', description: 'Trace organic reactions and see which bonds change along the way.', color: 'amber' },
  { path: '/mechanisms', label: 'Reaction Mechanisms', icon: Atom, group: 'Workspaces', description: 'Follow electron pairs through each stage of an organic reaction.', color: 'violet' },
  { path: '/visualizer', label: '2D & 3D Visualizer', icon: Orbit, group: 'Workspaces', description: 'Rotate, zoom, and compare skeletal and spatial molecular representations.', color: 'blue' },
  { path: '/structure-builder', label: 'Structure Builder', icon: PenTool, group: 'Workspaces', description: 'Draw molecular structures, edit their bonds, and check their valence.', color: 'rose' },
  { path: '/learn', label: 'Learn Concepts', icon: BookOpen, group: 'Library', description: 'Explore organic chemistry from covalent bonds to stereochemistry and synthesis.', color: 'teal' },
  { path: '/reference', label: 'Chemistry Reference', icon: LibraryBig, group: 'Library', description: 'Look up functional groups, elements, geometry, and chemical terminology.', color: 'amber' },
  { path: '/demo', label: 'Interactive Demo', icon: PlayCircle, group: 'Library', description: 'Follow a guided example from molecule to pathway.' },
] as const
