import { mappedEpoxide, mappedLanosterol, mappedSqualene } from './advanced-structures'
import { analyzeMolecule } from './client'
import type { Graph, Molecule } from './model'

const book = 'https://openstax.org/books/organic-chemistry/pages/'
export type Template = {
  id: string; from: string; to: string; family: string; reagents: string; conditions: string;
  reactants: string; products: string; explanation: string; selectivity: string; source: string;
  sideInputs?: string[]; sideOutputs?: string[]; conditionTerms?: string[]; partial?: boolean;
}

export const reactionTemplates: Template[] = [
  {
    id:'epoxidize-squalene',from:'Squalene',to:'(S)-2,3-Oxidosqualene',family:'Enzymatic epoxidation',
    reagents:'O₂, squalene monooxygenase, reduced NADPH–hemoprotein reductase',conditions:'Squalene monooxygenase (EC 1.14.14.17)',
    reactants:mappedSqualene + '.[O:28]=[O:32]',products:mappedEpoxide + '.[OH2:32]',partial:true,
    conditionTerms:['squalene monooxygenase','squalene epoxidase','oxygen','o2','nadph'],
    explanation:'Squalene monooxygenase oxidizes a terminal double bond, forming the two C–O bonds of the epoxide. The substrate-focused view omits the reductase.',
    selectivity:'The enzyme produces the (S)-epoxide used in sterol biosynthesis.',source:'https://iubmb.qmul.ac.uk/enzyme/EC1/14/14/17.html',
  },
  {
    id:'cyclize-oxidosqualene',from:'(S)-2,3-Oxidosqualene',to:'Lanosterol',family:'Enzymatic polycyclization',
    reagents:'Lanosterol synthase',conditions:'Lanosterol synthase (EC 5.4.99.7)',
    reactants:mappedEpoxide,products:mappedLanosterol,conditionTerms:['lanosterol synthase','oxidosqualene cyclase'],
    explanation:'Protonation and opening of the epoxide initiate a carbocation cascade that closes four rings. Hydride and methyl shifts followed by deprotonation give lanosterol.',
    selectivity:'The enzyme folds the (S)-substrate and directs ring formation and rearrangement to the lanosterol stereochemistry.',
    source:'https://www.rhea-db.org/rhea/14624',
  },
  { id:'dehydrate-ethanol',from:'Ethanol',to:'Ethene',family:'Alcohol dehydration',reagents:'Acid catalyst',conditions:'Heating under acidic conditions',
    reactants:'[CH3:1][CH2:2][OH:3]',products:'[CH2:1]=[CH2:2].[OH2:3]',sideOutputs:['Water'],conditionTerms:['acid','heat','h2so4'],
    explanation:'The acid activates the hydroxyl group so it can leave as water. Loss of a β hydrogen and the activated oxygen group gives the carbon–carbon double bond.',selectivity:'Ethanol has only one distinct β carbon. Ether formation can compete under other conditions.',source:book+'17-6-reactions-of-alcohols' },
  { id:'hydrogenate-ethene',from:'Ethene',to:'Ethane',family:'Catalytic hydrogenation',reagents:'Hydrogen, Pd or Pt catalyst',conditions:'Hydrogenation over a metal surface',
    reactants:'[CH2:1]=[CH2:2].[H:3][H:4]',products:'[CH2:1]([H:3])[CH2:2][H:4]',sideInputs:['Hydrogen'],conditionTerms:['h2','hydrogen','hydrogenation','pd','pt','palladium','platinum'],
    explanation:'Adsorption on the catalyst enables two hydrogen atoms to add across the alkene. The carbon–carbon π bond is replaced by two C–H bonds.',selectivity:'Hydrogen adds from the same face of the adsorbed alkene. Ethene is symmetric and gives ethane.',source:book+'8-6-reduction-of-alkenes-hydrogenation' },
  { id:'hydrate-ethene',from:'Ethene',to:'Ethanol',family:'Acid-catalyzed hydration',reagents:'Water, acid catalyst',conditions:'Acid-catalyzed addition of water',
    reactants:'[CH2:1]=[CH2:2].[OH2:3]',products:'[CH3:1][CH2:2][OH:3]',sideInputs:['Water'],conditionTerms:['water','h2o','acid','h3po4','h2so4'],
    explanation:'The alkene gains hydrogen and hydroxyl across its double bond. The alkene π bond is consumed while a C–O σ bond forms.',selectivity:'The two carbons of ethene are equivalent, so there is only one constitutional alcohol product.',source:book+'8-4-hydration-of-alkenes-addition-of-h2o-by-oxymercuration' },
  { id:'ethene-hbr',from:'Ethene',to:'Bromoethane',family:'Electrophilic addition',reagents:'Hydrogen bromide',conditions:'Polar addition of HBr',
    reactants:'[CH2:1]=[CH2:2].[Br:3][H:4]',products:'[CH2:1]([H:4])[CH2:2][Br:3]',sideInputs:['Hydrogen bromide'],conditionTerms:['hbr','hydrogen bromide'],
    explanation:'The alkene supplies its π electrons to bond a proton. Bromide traps the resulting cation to give a C–Br bond.',selectivity:'Ethene is symmetric, so both orientations lead to the same product.',source:book+'7-7-electrophilic-addition-reactions-of-alkenes' },
  { id:'hydrolyze-bromoethane',from:'Bromoethane',to:'Ethanol',family:'Sₙ2 substitution',reagents:'Hydroxide',conditions:'Aqueous substitution conditions',
    reactants:'[CH3:1][CH2:2][Br:3].[OH-:4]',products:'[CH3:1][CH2:2][OH:4].[Br-:3]',sideInputs:['[OH-]'],sideOutputs:['[Br-]'],conditionTerms:['hydroxide','naoh','koh','aqueous'],
    explanation:'Hydroxide attacks the primary carbon as bromide leaves. The C–O bond forms as the C–Br bond breaks in one concerted step.',selectivity:'A primary carbon is accessible to backside attack. Strongly elimination-favoring conditions can change the product distribution.',source:book+'11-12-a-summary-of-reactivity-sn1-sn2-e1-e1cb-and-e2' },
  { id:'brominate-ethene',from:'Ethene',to:'1,2-Dibromoethane',family:'Halogen addition',reagents:'Bromine',conditions:'Non-nucleophilic medium',
    reactants:'[CH2:1]=[CH2:2].[Br:3][Br:4]',products:'[Br:3][CH2:1][CH2:2][Br:4]',sideInputs:['Bromine'],conditionTerms:['br2','bromine'],
    explanation:'A bromonium ion forms before bromide opens the three-membered ring. The product has a new C–Br bond at each alkene carbon.',selectivity:'Bromide attacks opposite the bridging bromine. Ethene gives an achiral product.',source:book+'8-summary' },
  { id:'hydrate-propene',from:'Propene',to:'Propan-2-ol',family:'Acid-catalyzed hydration',reagents:'Water, acid catalyst',conditions:'Acid-catalyzed addition of water',
    reactants:'[CH3:1][CH:2]=[CH2:3].[OH2:4]',products:'[CH3:1][CH:2]([OH:4])[CH3:3]',sideInputs:['Water'],conditionTerms:['water','h2o','acid','h3po4','h2so4'],
    explanation:'Protonation that leads toward the secondary carbocation is favored. Water bonds to that carbon, giving the secondary alcohol after deprotonation.',selectivity:'The major connectivity follows Markovnikov addition, placing OH at the more substituted carbon.',source:book+'8-summary-of-reactions' },
  { id:'oxidize-ethanol',from:'Ethanol',to:'Acetaldehyde',family:'Primary alcohol oxidation',reagents:'Dess–Martin periodinane',conditions:'Controlled oxidation of a primary alcohol',
    reactants:'[CH3:1][CH2:2][OH:3]',products:'[CH3:1][CH:2]=[O:3]',conditionTerms:['dess martin','dmp','periodinane','oxidation'],
    explanation:'Oxidation removes the equivalent of two hydrogens from the alcohol group and its adjacent carbon. The C–O single bond becomes a carbonyl double bond.',selectivity:'A controlled oxidation stops at the aldehyde. Strong, aqueous oxidizing conditions can lead to the carboxylic acid.',source:book+'17-7-oxidation-of-alcohols',partial:true },
  { id:'reduce-acetaldehyde',from:'Acetaldehyde',to:'Ethanol',family:'Carbonyl reduction',reagents:'Sodium borohydride, then protonation',conditions:'Hydride addition followed by protonation',
    reactants:'[CH3:1][CH:2]=[O:3]',products:'[CH3:1][CH2:2][OH:3]',conditionTerms:['nabh4','borohydride','hydride','reduction'],
    explanation:'Hydride adds to the carbonyl carbon and the π electrons move to oxygen. Protonation of the resulting alkoxide gives ethanol.',selectivity:'The aldehyde becomes a primary alcohol. Its carbon skeleton stays intact.',source:book+'19-7-nucleophilic-addition-of-hydride-and-grignard-reagents-alcohol-formation',partial:true },
  { id:'oxidize-acetaldehyde',from:'Acetaldehyde',to:'Acetic acid',family:'Aldehyde oxidation',reagents:'Aqueous potassium permanganate',conditions:'Aqueous oxidation followed by protonation',
    reactants:'[CH3:1][CH:2]=[O:3].[OH2:4]',products:'[CH3:1][C:2](=[O:3])[OH:4]',sideInputs:['Water'],conditionTerms:['permanganate','kmno4','oxidation'],
    explanation:'The aldehyde is in equilibrium with its geminal diol in water. Oxidation converts the aldehyde functional group into a carboxylic acid after protonation.',selectivity:'Carbonyl oxygen atoms can exchange with water. The map shows one accounting of the oxygen atoms.',source:book+'19-3-oxidation-of-aldehydes-and-ketones',partial:true },
  { id:'ethyl-ester',from:'Acetic acid',to:'Ethyl acetate',family:'Fischer esterification',reagents:'Ethanol, acid catalyst',conditions:'Acid-catalyzed equilibrium',
    reactants:'[CH3:1][C:2](=[O:3])[OH:4].[CH3:5][CH2:6][OH:7]',products:'[CH3:1][C:2](=[O:3])[O:7][CH2:6][CH3:5].[OH2:4]',sideInputs:['Ethanol'],sideOutputs:['Water'],conditionTerms:['ethanol','acid','h2so4'],
    explanation:'Ethanol attacks the protonated carbonyl to give a tetrahedral intermediate. Proton transfers and water loss restore the carbonyl and yield the ester.',selectivity:'The reaction is reversible. Excess alcohol or removal of water favors ester formation.',source:book+'21-3-reactions-of-carboxylic-acids' },
  { id:'hydrolyze-ethyl-ester',from:'Ethyl acetate',to:'Acetic acid',family:'Acid-catalyzed ester hydrolysis',reagents:'Water, acid catalyst',conditions:'Water-rich acidic equilibrium',
    reactants:'[CH3:1][C:2](=[O:3])[O:7][CH2:6][CH3:5].[OH2:4]',products:'[CH3:1][C:2](=[O:3])[OH:4].[CH3:5][CH2:6][OH:7]',sideInputs:['Water'],sideOutputs:['Ethanol'],conditionTerms:['water','h2o','acid','h3o+'],
    explanation:'Water adds to the activated ester carbonyl. The tetrahedral intermediate collapses with loss of ethanol to give the acid.',selectivity:'Water favors hydrolysis of this ester. Aqueous base instead gives the carboxylate until the mixture is acidified.',source:book+'21-6-chemistry-of-esters' },
  { id:'brominate-benzene',from:'Benzene',to:'Bromobenzene',family:'Electrophilic aromatic substitution',reagents:'Br₂, FeBr₃',conditions:'Lewis acid activation of bromine',
    reactants:'[cH:1]1[cH:2][cH:3][cH:4][cH:5][cH:6]1.[Br:7][Br:8]',products:'[c:1]1([Br:7])[cH:2][cH:3][cH:4][cH:5][cH:6]1.[BrH:8]',sideInputs:['Bromine'],sideOutputs:['Hydrogen bromide'],conditionTerms:['br2','bromine','febr3'],
    explanation:'The aromatic ring attacks activated bromine, then loses a proton to recover aromaticity. A ring C–H bond is replaced by C–Br.',selectivity:'The six benzene positions are equivalent. The diagram compares aromatic reactant and product and omits the transient σ complex.',source:book+'16-1-electrophilic-aromatic-substitution-reactions-bromination' },
  { id:'nitrate-benzene',from:'Benzene',to:'Nitrobenzene',family:'Electrophilic aromatic substitution',reagents:'Nitric acid, sulfuric acid',conditions:'Generation of the nitronium electrophile',
    reactants:'[cH:1]1[cH:2][cH:3][cH:4][cH:5][cH:6]1.[O:8]=[N+:7]=[O:9]',products:'[c:1]1([N+:7](=[O:8])[O-:9])[cH:2][cH:3][cH:4][cH:5][cH:6]1',conditionTerms:['hno3','h2so4','nitric acid','sulfuric acid','nitration'],
    explanation:'Aromatic π electrons bond to nitronium nitrogen. Deprotonation of the σ complex restores the aromatic ring.',selectivity:'Unsubstituted benzene gives one constitutional mononitration product.',source:book+'16-2-other-aromatic-substitutions',partial:true },
  { id:'allyl-coupling',from:'Bromobenzene',to:'Allylbenzene',family:'Stille cross-coupling',reagents:'Allyltributyltin, Pd(PPh₃)₄',conditions:'Thermal palladium-catalyzed coupling',
    reactants:'[c:1]1([Br:7])[cH:2][cH:3][cH:4][cH:5][cH:6]1.[CH2:8]=[CH:9][CH2:10][Sn:11](CCCC)(CCCC)CCCC',products:'[c:1]1([CH2:10][CH:9]=[CH2:8])[cH:2][cH:3][cH:4][cH:5][cH:6]1.[Br:7][Sn:11](CCCC)(CCCC)CCCC',
    conditionTerms:['pd','palladium','allyltributyltin','stille'],explanation:'The palladium cycle transfers the allyl partner and connects its terminal methylene to the aromatic carbon that held bromine.',selectivity:'The product retains a terminal alkene separated from the aromatic ring by a methylene group. The palladium cycle is summarized.',source:'https://doi.org/10.1246/cl.1977.301',partial:true },
]

export type Change = { tone:'shared'|'broken'|'formed'|'changed'; before?: number; after?: number; atoms: [number,number]; previousOrder?: number; nextOrder?: number }
export type ReactionStep = { template: Template; before: Molecule; after: Molecule; changes: Change[] }
export type ReactionPath = { steps: ReactionStep[]; compounds: Molecule[] }
export type ReactionInput = { starting: string; target: string; description: string; conditions: string }
export type ReactionResult = { paths: ReactionPath[] } | { error: string }

export function compareMapped(before: Graph,after: Graph): Change[] {
  const toMap = (graph: Graph) => new Map(graph.bonds.flatMap(bond => {
    const a = graph.atoms[bond.a].map
    const b = graph.atoms[bond.b].map
    if (!a || !b) return []
    const atoms: [number,number] = a < b ? [a,b] : [b,a]
    return [[atoms.join(':'),{ atoms,bond }] as const]
  }))
  const left = toMap(before)
  const right = toMap(after)
  return [...new Set([...left.keys(),...right.keys()])].map(key => {
    const a = left.get(key)
    const b = right.get(key)
    return {
      tone: a && b ? a.bond.order === b.bond.order ? 'shared' : 'changed' : a ? 'broken' : 'formed',
      before:a?.bond.id,after:b?.bond.id,atoms:(a ?? b)!.atoms,previousOrder:a?.bond.order,nextOrder:b?.bond.order,
    }
  })
}

const compounds = new Map<string,Promise<Molecule | undefined>>()
function compound(input: string) {
  const key = input.trim()
  let result = compounds.get(key)
  if (!result) {
    result = analyzeMolecule(key,'auto',{ compact:true }).then(value => 'molecule' in value ? value.molecule : undefined)
    if (compounds.size >= 80) compounds.delete(compounds.keys().next().value ?? '')
    compounds.set(key,result)
  }
  return result
}

const prepared = new Map<string,Promise<ReactionStep | undefined>>()
function prepare(template: Template) {
  let step = prepared.get(template.id)
  if (!step) {
    step = Promise.all([analyzeMolecule(template.reactants,'smiles',{ internal:true,mapped:true,compact:true }),analyzeMolecule(template.products,'smiles',{ internal:true,mapped:true,compact:true })]).then(([before,after]) => {
      if (!('molecule' in before && 'molecule' in after)) return
      const left = before.molecule.graph.atoms
      const right = after.molecule.graph.atoms
      const maps = [...left,...right].filter(atom => atom.map)
      if (!maps.length || [left,right].some(side => {
        const ids = side.flatMap(atom => atom.map ? [atom.map] : [])
        return new Set(ids).size !== ids.length
      })) return
      if (left.some(atom => atom.map && right.find(other => other.map === atom.map)?.element !== atom.element)) return
      if (!template.partial) {
        if (before.molecule.formula !== after.molecule.formula || before.molecule.netCharge !== after.molecule.netCharge) return
      }
      const changes = compareMapped(before.molecule.graph,after.molecule.graph)
      if (!changes.some(change => change.tone !== 'shared')) return
      return { template,before:before.molecule,after:after.molecule,changes }
    })
    prepared.set(template.id,step)
  }
  return step
}

const normalized = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[–—-]/g,' ').replace(/\s+/g,' ').trim()
const species = (text: string) => text.trim().split(/\s+\+\s+|\s*;\s*/).map(value => value.trim().replace(/^\d+\s+/,'' )).filter(Boolean)

export function parseReactionInput(input: ReactionInput) {
  if (input.starting.trim() || input.target.trim()) return { start:species(input.starting),target:species(input.target),conditions:input.conditions.trim() }
  const text = input.description.trim().replace(/[.!?]$/,'')
  const reactionSmiles = text.match(/^([^>]+)>([^>]*)>([^>]+)$/)
  if (reactionSmiles && !/\s/.test(reactionSmiles[1] + reactionSmiles[3])) {
    return { start:reactionSmiles[1].split('.'),target:reactionSmiles[3].split('.'),conditions:[...reactionSmiles[2].split('.'),input.conditions].filter(Boolean).join(', ') }
  }
  const arrow = text.match(/^(.+?)\s*(?:>>|→|⇌|->|=>)\s*(.+)$/)
  if (arrow) return { start:species(arrow[1]),target:species(arrow[2]),conditions:input.conditions.trim() }
  const request = text.match(/^(?:(?:how (?:do i|can i) )?(?:convert|transform|turn|change|make|prepare|synthesize) )?(.+?)\s+(to|into|from)\s+(.+?)(?:\s+(?:using|with)\s+(.+))?$/i)
  if (request) return { start:species(request[2].toLowerCase() === 'from' ? request[3] : request[1]),target:species(request[2].toLowerCase() === 'from' ? request[1] : request[3]),conditions:[request[4],input.conditions].filter(Boolean).join(', ') }
  return { start:[],target:[],conditions:input.conditions.trim() }
}

type SearchEdge = { template: Template; from: Molecule; to: Molecule }
let catalogRoutes: Promise<SearchEdge[]> | undefined
function edges() {
  catalogRoutes ??= Promise.all(reactionTemplates.map(async template => {
    const [from,to] = await Promise.all([compound(template.from),compound(template.to)])
    return from && to ? [{ template,from,to }] : []
  })).then(values => values.flat())
  return catalogRoutes
}

function search(edges: SearchEdge[],start: string,target: string) {
  const routes: SearchEdge[][] = []
  const walk = (current: string, path: SearchEdge[], visited: Set<string>) => {
    if (current === target) { routes.push(path); return }
    if (path.length === 3) return
    for (const edge of edges) if (edge.from.smiles === current && !visited.has(edge.to.smiles)) walk(edge.to.smiles,[...path,edge],new Set([...visited,edge.to.smiles]))
  }
  walk(start,[],new Set([start]))
  return routes.sort((a,b) => a.length-b.length).slice(0,8)
}

export async function findPathways(input: ReactionInput): Promise<ReactionResult> {
  const parts = parseReactionInput(input)
  if (!parts.start.length || !parts.target.length) return { error:'Specify both the starting compound and the target compound, or use an equation such as Ethanol → Ethane.' }
  if (parts.start.length > 5 || parts.target.length > 5) return { error:'Enter up to five species on either side of a reaction.' }
  const [left,right,templates] = await Promise.all([Promise.all(parts.start.map(compound)),Promise.all(parts.target.map(compound)),edges()])
  const unknown = [...parts.start.filter((_,index) => !left[index]),...parts.target.filter((_,index) => !right[index])]
  if (unknown.length) return { error:'Specify an unambiguous name or SMILES for ' + unknown.join(', ') + '. Put catalysts and conditions in the separate field.' }
  const starts = left.filter((item): item is Molecule => Boolean(item))
  const targets = right.filter((item): item is Molecule => Boolean(item))
  const routes: SearchEdge[][] = []
  for (const start of starts) for (const target of targets) {
    if (start.smiles !== target.smiles) routes.push(...search(templates,start.smiles,target.smiles))
  }
  if (!routes.length) {
    return { error:starts.length === 1 && targets.length === 1 && starts[0].smiles === targets[0].smiles
      ? 'The starting material and target resolve to the same structure. Enter a different target.'
      : 'No supported pathway connects these compounds in the local reaction library.' }
  }
  const reference = (text: string, template: Template) => {
    const details = normalized(text)
    const terms = [...(template.conditionTerms ?? []),template.reagents,template.conditions].map(normalized)
    return terms.some(term => new RegExp('(^|[^a-z0-9])' + term.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&') + '($|[^a-z0-9])').test(details))
  }
  const paths: ReactionPath[] = []
  const conditionTerms = parts.conditions.split(/[,;]/).filter(term => term.trim())
  const conditionMolecules = await Promise.all(conditionTerms.map(term => compound(term)))
  for (const route of routes) {
    const first = route[0]
    const last = route[route.length-1]
    const routeInputs = await Promise.all(route.flatMap(edge => (edge.template.sideInputs ?? []).map(compound)))
    if (!conditionTerms.every((term,index) => route.some(edge => reference(term,edge.template)) || routeInputs.some(item => item && item.smiles === conditionMolecules[index]?.smiles))) continue
    const [allowedInputs,allowedOutputs] = await Promise.all([
      Promise.all((first.template.sideInputs ?? []).map(compound)),Promise.all((last.template.sideOutputs ?? []).map(compound)),
    ])
    if (starts.some(start => start.smiles !== first.from.smiles && !allowedInputs.some(item => item?.smiles === start.smiles))) continue
    if (targets.some(target => target.smiles !== last.to.smiles && !allowedOutputs.some(item => item?.smiles === target.smiles))) continue
    const steps = await Promise.all(route.map(edge => prepare(edge.template)))
    if (steps.every((step): step is ReactionStep => Boolean(step))) paths.push({ steps,compounds:[first.from,...route.map(edge => edge.to)] })
  }
  return paths.length ? { paths } : { error:'The local templates could not validate a pathway against the supplied species or conditions. Confirm the reaction details or choose a supported example.' }
}
