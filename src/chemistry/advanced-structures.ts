// Structure records: PubChem 638072, 246983, 24463, 5997, 444679 and Rhea 14624.
const chain = String.raw`[CH3:1][C:2]([CH3:3])=[CH:4][CH2:5][CH2:6]\[C:7]([CH3:8])=[CH:9]\[CH2:10][CH2:11]\[C:12]([CH3:13])=[CH:14]\[CH2:15][CH2:16]\[CH:17]=[C:18](/[CH3:19])[CH2:20][CH2:21]\[CH:22]=[C:23](/[CH3:24])[CH2:25][CH2:26]`
export const mappedSqualene = chain + '[CH:27]=[C:29]([CH3:30])[CH3:31]'
export const mappedEpoxide = chain + '[C@@H:27]1[O:28][C:29]1([CH3:30])[CH3:31]'
export const mappedLanosterol = '[CH3:8][C@H:7]([CH2:6][CH2:5][CH:4]=[C:2]([CH3:1])[CH3:3])[C@H:9]1[CH2:10][CH2:11][C@@:12]2([C@@:14]1([CH2:15][CH2:16][C:17]3=[C:18]2[CH2:20][CH2:21][C@@H:22]4[C@@:23]3([CH2:25][CH2:26][C@@H:27]([C:29]4([CH3:30])[CH3:31])[OH:28])[CH3:24])[CH3:13])[CH3:19]'
const unmap = (structure: string) => structure.replace(/:\d+(?=\])/g,'')

export const advancedStructures = [
  { name:'Squalene',smiles:unmap(mappedSqualene),aliases:['all-trans-squalene'] },
  { name:'(S)-2,3-Oxidosqualene',smiles:unmap(mappedEpoxide),aliases:['2,3-Oxidosqualene','(S)-2,3-epoxysqualene','2,3-epoxysqualene','Squalene 2,3-epoxide','Oxidosqualene'] },
  { name:'Lanosterol',smiles:unmap(mappedLanosterol),aliases:['Lanosta-8,24-dien-3beta-ol'] },
  { name:'Cholesterol',smiles:'C[C@H](CCCC(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3[C@H]2CC=C4[C@@]3(CC[C@@H](C4)O)C)C' },
  { name:'Ergosterol',smiles:'C[C@H](/C=C/[C@H](C)C(C)C)[C@H]1CC[C@@H]2[C@@]1(CC[C@H]3C2=CC=C4[C@@]3(CC[C@@H](C4)O)C)C' },
  { name:'Copper(II) sulfate pentahydrate',smiles:'O.O.O.O.O.[Cu+2].[O-]S(=O)(=O)[O-]',aliases:['Copper sulfate pentahydrate','Cupric sulfate pentahydrate'],formulaAliases:['CuSO4.5H2O'] },
]
