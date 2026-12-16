import lanosterolConformer from './lanosterol-3d.mol?raw'
import { mappedLanosterol } from './advanced-structures'
import initRDKit from '@rdkit/rdkit'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mechanisms } from './mechanism-data'
import { reactionTemplates } from './reactions'
import { blankGraph, editorMolblock, placeRing } from './editor'

vi.mock('./client',() => ({}))
let rd: Awaited<ReturnType<typeof initRDKit>>
beforeAll(async () => { rd = await initRDKit() })
describe('bundled reaction structures', () => {
  it.each(reactionTemplates)('validates mapped structures in $id', template => {
    for (const input of [template.reactants,template.products]) {
      const molecule = rd.get_mol(input,'{"removeHs":false}')
      try { expect(molecule?.is_valid(),input).toBe(true) } finally { molecule?.delete() }
    }
  })
  it.each(mechanisms)('locates every electron-pair anchor in $family', mechanism => {
    for (const stage of mechanism.stages) {
      const molecule = rd.get_mol(stage.structure,'{"removeHs":false}')
      try {
        expect(molecule?.is_valid(),stage.title).toBe(true)
        const block = molecule!.get_v3Kmolblock()
        const atoms = [...block.split('BEGIN ATOM')[1].split('END ATOM')[0].matchAll(/M {2}V30 (\d+) \S+ \S+ \S+ \S+ (\d+)/g)]
        const ids = new Map(atoms.map(match => [Number(match[2]),Number(match[1])]))
        const bonds = [...block.split('BEGIN BOND')[1].split('END BOND')[0].matchAll(/M {2}V30 \d+ \d+ (\d+) (\d+)/g)]
        for (const move of stage.movements) for (const anchor of [move.from,move.to]) {
          if (typeof anchor === 'number') expect(ids.has(anchor)).toBe(true)
          else {
            const [a,b] = anchor.map(map => ids.get(map))
            expect(bonds.some(([,p,q]) => (+p===a && +q===b) || (+p===b && +q===a)),stage.title).toBe(true)
          }
        }
      } finally { molecule?.delete() }
    }
  })
  it('matches the reference 3D lanosterol stereochemistry to the mapped route', () => {
    const conformer = rd.get_mol(lanosterolConformer)
    const mapped = rd.get_mol(mappedLanosterol)
    try {
      expect(conformer).toBeTruthy()
      expect(mapped).toBeTruthy()
      expect(conformer?.get_inchi()).toBe(mapped?.get_inchi())
    } finally {
      conformer?.delete()
      mapped?.delete()
    }
  })
  it('round trips the aromatic builder template through RDKit', () => {
    const ring = placeRing(blankGraph,6,true,[300,200])
    const molecule = rd.get_mol(editorMolblock(ring))
    try { expect(molecule?.get_smiles()).toBe('c1ccccc1') } finally { molecule?.delete() }
  })
})
