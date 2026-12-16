export type PubChemCompound = { CID: number; SMILES: string; IUPACName?: string }

export async function lookupCompounds(input: string, signal: AbortSignal): Promise<PubChemCompound[]> {
  const name = input.trim()
  const identifier = /^InChI=/i.test(name) ? 'inchi' : /^\d+$/.test(name) ? 'cid' : 'name'
  const url = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/' + identifier + '/' +
    encodeURIComponent(name) + '/property/SMILES,IUPACName/JSON'
  const response = await fetch(url,{ signal,credentials:'omit',referrerPolicy:'no-referrer' })
  if (response.status === 404) return []
  if (!response.ok) throw new Error('PubChem lookup is temporarily unavailable.')
  const data: { PropertyTable?: { Properties?: PubChemCompound[] } } = await response.json()
  return (data.PropertyTable?.Properties ?? []).filter(item => Number.isSafeInteger(item.CID) && typeof item.SMILES === 'string')
}
