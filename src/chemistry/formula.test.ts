import { describe, expect, it } from 'vitest'
import { analyzeFormula, largeFormulaExample } from './formula'

describe('composition analysis', () => {
  it('computes the supplied macromolecular formula without building an atom graph', () => {
    expect(analyzeFormula(largeFormulaExample)).toMatchObject({ atoms:'539022',mass:'3816038.875',charge:'0' })
  })
  it.each([
    ['CuSO4·5H2O','CuH10O9S','21','0'],
    ['[Fe(CN)6]4-','C6FeN6','13','-4'],
    ['SO₄²⁻','O4S','5','-2'],
    ['[13C]2H4','[13C]2H4','6','0'],
    ['(CH2)9007199254740993','C9007199254740993H18014398509481986','27021597764222979','0'],
  ])('interprets %s',(input,formula,atoms,charge) => {
    expect(analyzeFormula(input)).toMatchObject({ formula,atoms,charge })
  })
  it.each(['Ca(OH2','C0','C12,34','Xx2','Na..Cl'])('rejects %s', input => expect(() => analyzeFormula(input)).toThrow())
})
