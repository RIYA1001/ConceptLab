import type { FormulaResult } from '../chemistry/model'

export function FormulaReport({ result,choose }: { result: FormulaResult; choose: (value: string) => void }) {
  const data = result.composition
  return <section className="panel panel-pad formula-report" aria-label="Formula analysis">
    <div className="section-title"><div><h2>Formula analysis</h2><p>Elemental composition per formula unit</p></div></div>
    <dl className="property-grid">
      <div><dt>Hill formula</dt><dd>{data.formula}</dd></div>
      <div><dt>Empirical composition</dt><dd>{data.empirical}</dd></div>
      <div><dt>Total atoms</dt><dd>{BigInt(data.atoms).toLocaleString('en-US')}</dd></div>
      <div><dt>Net charge</dt><dd>{data.charge}</dd></div>
      <div><dt>Molar mass estimate</dt><dd>{data.mass ? data.mass + ' g/mol' : 'Unavailable'}</dd></div>
    </dl>
    <table><caption>Composition by element or isotope</caption><thead><tr><th>Species</th><th>Atom count</th><th>Mass %</th></tr></thead><tbody>{data.rows.map(row => <tr key={row.label}><th>{row.label} · {row.name}</th><td>{BigInt(row.count).toLocaleString('en-US')}</td><td><div className="composition-share">{row.percent ?? '—'}{row.percent !== null && row.percent !== undefined && <span aria-hidden="true"><i style={{ width: row.percent + '%' }}/></span>}</div></td></tr>)}</tbody></table>
    <p className="small muted">Mass estimates use CIAAW abridged standard atomic weights and tabulated neutral isotope masses. Natural abundances vary. Ion masses use the neutral-atom sum without an electron-mass correction.</p>
    {!!data.missing.length && <p className="notice">A tabulated isotope mass or standard atomic weight is unavailable for {data.missing.join(', ')}. Counts are still available.</p>}
    <p className="small muted">For bond, stereochemistry, or 3D inspection, supply a connected structure using SMILES or a molfile.</p>
    {!!result.choices.length && <div className="control-row"><span className="small muted">Possible structures</span>{result.choices.map(choice => <button key={choice.label} className="chip" onClick={() => choose(choice.value)}>{choice.label}</button>)}</div>}
    <div className="control-row small"><a className="text-link" href="https://ciaaw.org/abridged-atomic-weights.htm" target="_blank" rel="noreferrer">CIAAW atomic weights</a><a className="text-link" href="https://physics.nist.gov/PhysRefData/Compositions/index.html" target="_blank" rel="noreferrer">NIST isotope masses</a></div>
  </section>
}
