import { mappedEpoxide, mappedLanosterol } from './advanced-structures'

export type MapAnchor = number | [number,number]
export type Movement = { from: MapAnchor; to: MapAnchor; label: string; bend?: number }
export type Stage = { title: string; structure: string; explanation: string; movements: Movement[] }
export type Mechanism = { id: string; family: string; example: string; conditions: string; source: string; stages: Stage[] }

const book = 'https://openstax.org/books/organic-chemistry/pages/'
const e = (from: MapAnchor,to: MapAnchor,label: string,bend = 1): Movement => ({ from,to,label,bend })
const s = (title: string,structure: string,explanation: string,...movements: Movement[]): Stage => ({ title,structure,explanation,movements })
const sn = book + '11-12-a-summary-of-reactivity-sn1-sn2-e1-e1cb-and-e2'
const alcohol = book + '17-6-reactions-of-alcohols'
const acyl = book + '21-2-nucleophilic-acyl-substitution-reactions'

export const mechanisms: Mechanism[] = [
  { id:'sn2',family:'Sₙ2',example:'Bromoethane → ethanol',conditions:'Hydroxide attacks a primary alkyl bromide',source:sn,stages:[
    s('Concerted backside attack','[CH3:1][CH2:2][Br:3].[OH-:4]','The incoming oxygen attacks the carbon from the side opposite bromine. Bond formation and cleavage occur in one elementary step.',
      e(4,2,'The hydroxide lone pair forms the carbon–oxygen bond.',-1),e([2,3],3,'The carbon–bromine bond pair transfers to bromine.')),
    s('Substitution products','[CH3:1][CH2:2][OH:4].[Br-:3]','The products are ethanol and bromide. A stereogenic reaction carbon would undergo inversion. This carbon bears two hydrogens.'),
  ] },
  { id:'sn1',family:'Sₙ1',example:'tert-Butyl bromide → tert-butanol',conditions:'Water, a polar protic solvent and weak nucleophile',source:sn,stages:[
    s('Leaving-group departure','[CH3:1][C:2]([CH3:3])([CH3:4])[Br:5]','The tertiary substrate can ionize to give a relatively stabilized carbocation.',
      e([2,5],5,'The C–Br electron pair stays with departing bromide.')),
    s('Capture by water','[CH3:1][C+:2]([CH3:3])[CH3:4].[OH2:6].[Br-:5]','Water attacks the planar carbocation and gives an oxonium ion.',
      e(6,2,'A water oxygen lone pair forms a bond to the carbocation.')),
    s('Oxonium deprotonation','[CH3:1][C:2]([CH3:3])([CH3:4])[O+:6]([H:7])[H:8].[OH2:9]','A second water molecule accepts a proton. Bromide is omitted from this view.',
      e(9,7,'Water donates a lone pair toward the oxonium proton.',-1),e([6,7],6,'The oxonium O–H electron pair returns to oxygen.')),
    s('Alcohol product','[CH3:1][C:2]([CH3:3])([CH3:4])[OH:6].[OH3+:9].[Br-:5]','The oxygen in the neutral alcohol came from water. Elimination can compete from the carbocation.'),
  ] },
  { id:'e1',family:'E1',example:'tert-Butanol → 2-methylpropene',conditions:'Acid-catalyzed dehydration',source:alcohol,stages:[
    s('Activate the hydroxyl group','[CH3:1][C:2]([CH3:3])([CH3:4])[OH:5].[O+:6]([H:7])([H:8])[H:9]','Protonation turns the hydroxyl group into a water leaving group.',
      e(5,7,'The alcohol oxygen bonds to a proton.'),e([6,7],6,'The hydronium O–H pair returns to its oxygen.',-1)),
    s('Ionization','[CH3:1][C:2]([CH3:3])([CH3:4])[OH2+:5]','Loss of water leaves a tertiary carbocation.',
      e([2,5],5,'The C–O bond pair goes to oxygen as water departs.')),
    s('Remove a β proton','[CH2:1]([H:10])[C+:2]([CH3:3])[CH3:4].[OH2:5]','Water can remove a proton from any of the three equivalent methyl groups.',
      e(5,10,'A water lone pair accepts a β proton.',-1),e([1,10],[1,2],'The C–H bond electrons form the alkene π bond.')),
    s('Alkene product','[CH2:1]=[C:2]([CH3:3])[CH3:4].[OH3+:5]','The methyl groups are equivalent, so removal at any site gives 2-methylpropene. The acid is regenerated.'),
  ] },
  { id:'e2',family:'E2',example:'2-Bromopropane → propene',conditions:'Ethoxide in ethanol; anti-periplanar C–H and C–Br bonds',source:book+'11-8-the-e2-reaction-and-the-deuterium-isotope-effect',stages:[
    s('Concerted elimination','[CH2:1]([H:5])[CH:2]([CH3:3])[Br:4].[O-:6][CH2:7][CH3:8]','In a reactive conformation the β hydrogen and bromine are anti-periplanar. The depiction is a connectivity diagram.',
      e(6,5,'Ethoxide accepts the β proton.',-1),e([1,5],[1,2],'The C–H pair forms the C=C π bond.'),e([2,4],4,'The C–Br pair moves to bromine.')),
    s('Alkene and leaving group','[CH2:1]=[CH:2][CH3:3].[Br-:4].[OH:6][CH2:7][CH3:8]','Propene, bromide, and ethanol form in the same step. There is no carbocation intermediate.'),
  ] },
  { id:'addition',family:'Electrophilic addition',example:'Ethene → 1,2-dibromoethane',conditions:'Bromine in a non-nucleophilic medium',source:book+'8-summary',stages:[
    s('Form a bromonium ion','[CH2:1]=[CH2:2].[Br:3][Br:4]','The polarized bromine molecule accepts π electron density. The electrophilic bromine forms a bridge across the alkene.',
      e([1,2],3,'The alkene π pair bonds to the electrophilic bromine.'),e([3,4],4,'The Br–Br pair goes to the departing bromine.',-1),e(3,2,'A lone pair on the electrophilic bromine closes the bridge.',-1)),
    s('Open the bromonium ring','[CH2:1]1[CH2:2][Br+:3]1.[Br-:4]','Bromide attacks from the side opposite the bridge, opening the three-membered ring.',
      e(4,2,'A bromide lone pair makes a new C–Br bond.',-1),e([2,3],3,'The bridging C–Br bond pair returns to the bridging bromine.')),
    s('Vicinal dibromide','[Br:3][CH2:1][CH2:2][Br:4]','Bromine has added to both alkene carbons. Anti addition would matter stereochemically for suitably substituted alkenes.'),
  ] },
  { id:'nucleophilic',family:'Nucleophilic addition',example:'Acetaldehyde → acetaldehyde hydrate',conditions:'Water under acid catalysis',source:book+'19-5-nucleophilic-addition-of-water-hydration',stages:[
    s('Protonate the carbonyl','[CH3:1][CH:2]=[O:3].[O+:9]([H:7])([H:10])[H:11]','Carbonyl protonation makes the carbonyl carbon more electrophilic.',
      e(3,7,'Carbonyl oxygen accepts a proton.'),e([9,7],9,'The hydronium O–H pair goes back to water.',-1)),
    s('Add water','[CH3:1][CH:2]=[OH+:3].[OH2:4]','Water adds to the carbonyl carbon, converting it from trigonal planar to tetrahedral.',
      e(4,2,'Water donates its lone pair to carbon.',-1),e([2,3],3,'The π pair shifts to the original carbonyl oxygen.')),
    s('Deprotonate the adduct','[CH3:1][CH:2]([OH:3])[O+:4]([H:5])[H:6].[OH2:9]','A water molecule removes a proton from the newly attached oxygen.',
      e(9,5,'Water accepts the oxonium proton.',-1),e([4,5],4,'The O–H pair stays with the hydrate oxygen.')),
    s('Geminal diol','[CH3:1][CH:2]([OH:3])[OH:4]','Both hydroxyl groups are attached to the same carbon. Hydration is reversible and the equilibrium depends on the carbonyl compound.'),
  ] },
  { id:'aromatic',family:'Electrophilic aromatic substitution',example:'Benzene → nitrobenzene',conditions:'Nitronium ion generated from nitric and sulfuric acids',source:book+'16-2-other-aromatic-substitutions',stages:[
    s('Attack nitronium','[CH:1]1=[CH:2][CH:3]=[CH:4][CH:5]=[CH:6]1.[O:8]=[N+:7]=[O:9]','A benzene π pair forms the C–N bond. Aromaticity is temporarily lost in the σ complex.',
      e([1,2],7,'A benzene π pair bonds to nitronium nitrogen.',-1),e([7,9],9,'One nitronium π pair shifts to oxygen.')),
    s('Restore aromaticity','[C:1]1([H:10])([N+:7](=[O:8])[O-:9])[CH+:2][CH:3]=[CH:4][CH:5]=[CH:6]1.[OH2:11]','A base removes the proton at the substituted carbon. One resonance contributor of the σ complex is drawn.',
      e(11,10,'Water acts as a base toward the ring proton.',-1),e([1,10],[1,2],'The C–H pair restores the ring π bond.')),
    s('Nitrobenzene','[c:1]1([N+:7](=[O:8])[O-:9])[cH:2][cH:3][cH:4][cH:5][cH:6]1','The product again has an aromatic six-membered ring. All initial positions of benzene were equivalent.'),
  ] },
  { id:'acyl',family:'Nucleophilic acyl substitution',example:'Acetyl chloride → methyl acetate',conditions:'Methanol acts as the nucleophile and proton acceptor',source:acyl,stages:[
    s('Add methanol','[CH3:1][C:2](=[O:3])[Cl:4].[CH3:5][OH:6]','The carbonyl carbon of the acid chloride is electrophilic.',
      e(6,2,'Methanol oxygen attacks the acyl carbon.',-1),e([2,3],3,'The carbonyl π pair moves to oxygen.')),
    s('Collapse the tetrahedral intermediate','[CH3:1][C:2]([O-:3])([Cl:4])[O+:6]([H:7])[CH3:5]','The carbonyl reforms as chloride leaves.',
      e(3,[2,3],'An oxygen lone pair re-forms the carbonyl π bond.'),e([2,4],4,'The C–Cl pair ends up on chloride.',-1)),
    s('Deprotonate the ester','[CH3:1][C:2](=[O:3])[O+:6]([H:7])[CH3:5].[CH3:8][OH:9]','A solvent methanol molecule accepts the proton.',
      e(9,7,'Methanol accepts a proton from the protonated ester.',-1),e([6,7],6,'The O–H pair returns to the ester oxygen.')),
    s('Methyl acetate','[CH3:1][C:2](=[O:3])[O:6][CH3:5].[Cl-:4]','The net reaction replaces chloride by methoxy at the carbonyl carbon.'),
  ] },
  { id:'oxidation',family:'Oxidation',example:'Propan-2-ol → acetone',conditions:'NAD⁺-dependent dehydrogenation, with the nicotinamide site represented by a simplified model',source:book+'17-7-oxidation-of-alcohols',stages:[
    s('Prepare the alcohol oxygen','[CH3:1][C:2]([O:3][H:7])([H:5])[CH3:4].[OH-:6]','The base is shown as hydroxide to illustrate proton transfer. An enzyme provides the catalytic environment in the biological example.',
      e(6,7,'A base accepts the hydroxyl proton.',-1),e([3,7],3,'The O–H bond pair returns to the alcohol oxygen.')),
    s('Transfer a hydride equivalent','[CH3:1][C:2]([O-:3])([H:5])[CH3:4].[N+:13]1([CH3:14])=[CH:12][C:11]([C:20](=[O:21])[NH2:22])=[CH:10][CH:16]=[CH:15]1','The alkoxide forms a carbonyl while the adjacent C–H pair is transferred to the nicotinamide C4. The methyl substituent stands in for the rest of the cofactor.',
      e(3,[2,3],'An oxygen lone pair forms the carbonyl π bond.'),e([2,5],10,'The C–H pair transfers with hydrogen to nicotinamide C4.',-1),
      e([10,11],[11,12],'One nicotinamide π pair shifts within the ring.'),e([12,13],13,'The π pair next to the ring nitrogen returns to nitrogen.',-1)),
    s('Ketone and reduced cofactor site','[CH3:1][C:2](=[O:3])[CH3:4].[N:13]1([CH3:14])[CH:12]=[C:11]([C:20](=[O:21])[NH2:22])[CH2:10][CH:16]=[CH:15]1','The alcohol loses hydrogen equivalents and is oxidized to acetone. The nicotinamide site gains the hydride equivalent.'),
  ] },
  { id:'reduction',family:'Reduction',example:'Acetone → propan-2-ol',conditions:'Sodium borohydride followed by protonation',source:book+'19-7-nucleophilic-addition-of-hydride-and-grignard-reagents-alcohol-formation',stages:[
    s('Hydride addition','[CH3:1][C:2](=[O:3])[CH3:4].[BH3-:5][H:6]','Hydride adds to the polarized carbonyl carbon. The boron reagent supplies the B–H electron pair.',
      e([5,6],2,'The B–H pair forms the new C–H bond.',-1),e([2,3],3,'The carbonyl π pair moves onto oxygen.')),
    s('Protonate alkoxide','[CH3:1][C:2]([H:6])([O-:3])[CH3:4].[OH:7][H:8]','A proton source converts the alkoxide into the alcohol.',
      e(3,8,'The alkoxide oxygen accepts a proton.',-1),e([7,8],7,'The water O–H pair returns to oxygen.')),
    s('Secondary alcohol','[CH3:1][CH:2]([OH:3])[CH3:4]','Acetone becomes propan-2-ol. The two methyl substituents are identical, so the product is achiral.'),
  ] },
  { id:'esterification',family:'Esterification',example:'Acetic acid + methanol → methyl acetate',conditions:'Fischer esterification under acid catalysis',source:book+'21-3-reactions-of-carboxylic-acids',stages:[
    s('Activate the carbonyl','[CH3:1][C:2](=[O:3])[OH:4].[O+:9]([H:7])([H:10])[H:11]','Carbonyl protonation increases the electrophilicity of the acyl carbon.',
      e(3,7,'Carbonyl oxygen accepts a proton.'),e([9,7],9,'The hydronium bond electrons return to oxygen.',-1)),
    s('Add methanol','[CH3:1][C:2](=[OH+:3])[OH:4].[CH3:5][OH:6]','Methanol attacks the activated carbonyl to form a tetrahedral species.',
      e(6,2,'Methanol oxygen bonds to the carbonyl carbon.',-1),e([2,3],3,'The carbonyl π pair shifts to oxygen.')),
    s('Remove the added proton','[CH3:1][C:2]([OH:3])([OH:4])[O+:6]([H:8])[CH3:5].[OH2:9]','A water molecule deprotonates the attached methanol oxygen.',
      e(9,8,'Water accepts an oxonium proton.',-1),e([6,8],6,'The O–H pair returns to the methoxy oxygen.')),
    s('Create a water leaving group','[CH3:1][C:2]([OH:3])([OH:4])[O:6][CH3:5].[O+:9]([H:8])([H:10])[H:11]','Proton transfer converts one hydroxyl group into a water leaving group.',
      e(4,8,'The leaving hydroxyl oxygen accepts a proton.',-1),e([9,8],9,'The hydronium O–H pair returns to oxygen.')),
    s('Restore the carbonyl','[CH3:1][C:2]([OH:3])([OH2+:4])[O:6][CH3:5]','The tetrahedral intermediate collapses and releases water.',
      e(3,[2,3],'An oxygen lone pair forms the carbonyl π bond.'),e([2,4],4,'The C–O pair goes to departing water.',-1)),
    s('Regenerate acid','[CH3:1][C:2](=[O+:3][H:12])[O:6][CH3:5].[OH2:4]','Deprotonation gives neutral methyl acetate and regenerates the acid catalyst.',
      e(4,12,'Water accepts the ester proton.',-1),e([3,12],3,'The ester O–H pair returns to carbonyl oxygen.')),
    s('Ester product','[CH3:1][C:2](=[O:3])[O:6][CH3:5]','The methanol oxygen remains in the ester. The overall equilibrium can be shifted by removing water.'),
  ] },
  { id:'hydrolysis',family:'Hydrolysis',example:'Methyl acetate → acetic acid + methanol',conditions:'Water-rich acid-catalyzed ester hydrolysis',source:book+'21-6-chemistry-of-esters',stages:[
    s('Activate the ester carbonyl','[CH3:1][C:2](=[O:3])[O:6][CH3:5].[O+:9]([H:7])([H:10])[H:11]','Protonation activates methyl acetate toward attack by water.',
      e(3,7,'Carbonyl oxygen accepts a proton.'),e([9,7],9,'The hydronium O–H pair goes back to water.',-1)),
    s('Add water','[CH3:1][C:2](=[OH+:3])[O:6][CH3:5].[OH2:4]','Water adds to the protonated carbonyl.',
      e(4,2,'Water oxygen attacks the acyl carbon.',-1),e([2,3],3,'The carbonyl π pair shifts to oxygen.')),
    s('Deprotonate the added water','[CH3:1][C:2]([OH:3])([O+:4]([H:8])[H:12])[O:6][CH3:5].[OH2:9]','Proton transfer gives a neutral tetrahedral intermediate.',
      e(9,8,'Water accepts a proton from the adduct.',-1),e([4,8],4,'The adduct O–H pair returns to oxygen.')),
    s('Protonate methoxy','[CH3:1][C:2]([OH:3])([OH:4])[O:6][CH3:5].[O+:9]([H:8])([H:10])[H:11]','Protonation makes methanol a possible leaving group.',
      e(6,8,'Methoxy oxygen accepts a proton.',-1),e([9,8],9,'The hydronium bond pair returns to oxygen.')),
    s('Release methanol','[CH3:1][C:2]([OH:3])([OH:4])[OH+:6][CH3:5]','The tetrahedral intermediate collapses to a protonated acid.',
      e(3,[2,3],'An oxygen lone pair re-forms the carbonyl.'),e([2,6],6,'The C–O pair stays with departing methanol.',-1)),
    s('Regenerate acid catalyst','[CH3:1][C:2](=[O+:3][H:13])[OH:4].[OH2:9]','A final proton transfer gives neutral acetic acid.',
      e(9,13,'Water accepts the carbonyl oxygen proton.',-1),e([3,13],3,'The O–H pair returns to the carbonyl oxygen.')),
    s('Acid and alcohol','[CH3:1][C:2](=[O:3])[OH:4].[OH:6][CH3:5]','The products are acetic acid and methanol. This route is the reverse of Fischer esterification.'),
  ] },
  { id:'aldol',family:'Aldol addition',example:'Two acetaldehydes → 3-hydroxybutanal',conditions:'Catalytic hydroxide in protic medium',source:book+'23-1-carbonyl-condensations-the-aldol-reaction',stages:[
    s('Generate the enolate','[CH2:1]([H:4])[CH:2]=[O:3].[OH-:8]','Hydroxide can remove an α proton. The resulting enolate delocalizes negative charge onto oxygen.',
      e(8,4,'Hydroxide accepts an α proton.',-1),e([1,4],[1,2],'The C–H pair forms an enolate π bond.'),e([2,3],3,'The carbonyl π pair moves to oxygen.',-1)),
    s('Form the new C–C bond','[CH2:1]=[CH:2][O-:3].[CH3:5][CH:6]=[O:7]','The enolate attacks a second acetaldehyde through its α carbon.',
      e(3,[2,3],'The enolate oxygen pair restores its carbonyl.'),e([1,2],6,'The enolate π pair forms a bond between the two molecules.',-1),e([6,7],7,'The accepting carbonyl π pair moves to its oxygen.')),
    s('Protonate the alkoxide','[CH3:5][CH:6]([O-:7])[CH2:1][CH:2]=[O:3].[OH:8][H:9]','Water protonates the alkoxide, regenerating hydroxide.',
      e(7,9,'The alkoxide accepts a proton.',-1),e([8,9],8,'The water O–H pair returns to oxygen.')),
    s('β-Hydroxy aldehyde','[CH3:5][CH:6]([OH:7])[CH2:1][CH:2]=[O:3]','The new hydroxyl group is β to the aldehyde. Dehydration is a separate reaction that can follow aldol addition.'),
  ] },
  {
    id:'lanosterol-cyclization',family:'Sterol polycyclization',example:'(S)-2,3-Oxidosqualene → Lanosterol',
    conditions:'Lanosterol synthase (EC 5.4.99.7)',source:'https://www.rhea-db.org/rhea/14624',
    stages:[
      s('Epoxide substrate',mappedEpoxide,'An acidic residue in the active site protonates the epoxide oxygen. The diagram shows the substrate before proton transfer.'),
      s('Initiate the cyclization',mappedEpoxide.replace('[O:28]','[OH+:28]'),
        'The protonated epoxide opens. The nearest alkene can supply electron density to form the first carbon ring. The diagram shows only the initiating electron movements.',
        e([28,29],28,'The epoxide C–O bond pair returns to oxygen.'),e([22,23],29,'The neighboring alkene directs electron density toward the opening ring.',-1)),
      s('Lanosterol product',mappedLanosterol,
        'Further ring closures build the tetracyclic skeleton. Hydride shifts, methyl shifts, and deprotonation yield lanosterol. Transient carbocations and individual rearrangements are omitted from this overview.'),
    ],
  },
]
