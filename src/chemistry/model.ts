export type Point = [number, number]
export type SpatialPoint = [number, number, number]
export type BondOrder = 1 | 1.5 | 2 | 3
export type Atom = { id: number; element: string; atomicNumber: number; charge: number; hydrogens: number; isotope: number; aromatic: boolean; stereo: string; cip?: string; map?: number; point: Point }
export type Bond = { id: number; a: number; b: number; order: BondOrder | number; aromatic: boolean; stereo: string }
export type Graph = { atoms: Atom[]; bonds: Bond[]; rings: number[][] }
export type Depiction = { svg: string; points: Point[]; width: number; height: number; graph: Graph }
export type FunctionalGroup = { name: string; description: string; atoms: number[]; bonds: number[] }
export type Molecule = {
  name: string; smiles: string; inchi: string; formula: string; weight: number;
  totalAtoms: number; netCharge: number; donors: number; acceptors: number; rings: number;
  stereoCenters: number; unspecifiedStereoCenters: number; stereoBonds: [number, number, string][];
  groups: FunctionalGroup[]; graph: Graph; drawing: Depiction; expanded?: Depiction;
}
export type InputFormat = 'auto' | 'name' | 'formula' | 'smiles' | 'inchi' | 'description'
export type Selection = { kind: 'atom' | 'bond'; id: number } | null
export type MoleculeResult = { molecule: Molecule } | { error: string; choices?: { label: string; value: string; format: InputFormat }[] }

export const elements = '* H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ')
export const elementColors: Record<string, string> = { H: '#e2e9ed', B: '#e3a88d', C: '#546772', N: '#376de0', O: '#de5256', F: '#79bc39', P: '#d98b31', S: '#e3bb35', Cl: '#48a458', Br: '#9d453d', I: '#8650ae', Si: '#bc9470' }
export const formatFormula = (formula: string) => formula.replace(/\d/g, digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)])
export const bondName = (order: number) => ({ 1: 'Single', 1.5: 'Aromatic', 2: 'Double', 3: 'Triple' })[order] ?? 'Other'
