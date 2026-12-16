import records from './elements.json'

export const elementBySymbol = new Map(records.map(record => [record.symbol, record]))
export const largeFormulaExample = 'C169,719-H270,466-N45,688-O52,238-S911'

// Neutral isotope masses in u from NIST Atomic Weights and Isotopic Compositions.
const isotopeMasses: Record<string, string> = {
  '1H':'1.00782503223','2H':'2.01410177812','3H':'3.0160492779',
  '12C':'12','13C':'13.00335483507','14C':'14.0032419884',
  '14N':'14.00307400443','15N':'15.00010889888',
  '16O':'15.99491461957','17O':'16.99913175650','18O':'17.99915961286',
  '19F':'18.99840316273','23Na':'22.9897692820','31P':'30.97376199842',
  '32S':'31.9720711744','34S':'33.967867004','35Cl':'34.968852682','37Cl':'36.965902602',
  '79Br':'78.9183376','81Br':'80.9162897','127I':'126.9044719',
}

const scale = 10n ** 12n
type Counts = Map<string,bigint>
export type FormulaAnalysis = ReturnType<typeof analyzeFormula>
const decimal = (mass: string) => {
  const [whole,fraction = ''] = mass.split('.')
  return BigInt(whole) * scale + BigInt(fraction.padEnd(12,'0'))
}
const fixed = (value: bigint,places: number) => {
  const divisor = 10n ** BigInt(places)
  return (value/divisor).toString() + '.' + (value%divisor).toString().padStart(places,'0')
}
const add = (target: Counts, key: string, value: bigint) => target.set(key,(target.get(key) ?? 0n)+value)
const gcd = (a: bigint,b: bigint) => { while (b) [a,b] = [b,a%b]; return a }

function separateCharge(raw: string) {
  const value = raw.trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻]$/u, text => '^' + text.normalize('NFKC')).normalize('NFKC').replace(/−/g,'-').replace(/\s+/g,'')
  const explicit = value.match(/\^(\d*)([+-])$/)
  const ion = value.match(/^(?:[A-Z][a-z]?|\[.+\])(\d+)([+-])$/)
  const suffix = explicit ?? ion
  if (suffix) {
    const digits = suffix[1] || '1'
    if (/^0/.test(digits)) throw new Error('Charge magnitude must be a positive integer.')
    const end = explicit ? explicit.index! : value.length - digits.length - 1
    return { body:value.slice(0,end),charge:(suffix[2] === '-' ? -1n : 1n)*BigInt(digits) }
  }
  if (/[+-]$/.test(value)) return { body:value.slice(0,-1),charge:value.endsWith('-') ? -1n : 1n }
  return { body:value,charge:0n }
}

// Stack frames represent nested groups; atom counts never expand into atom objects.
function composition(body: string) {
  const counts: Counts = new Map()
  const frames: { close: string; counts: Counts }[] = [{ close:'',counts:new Map() }]
  let index = 0
  let factor = 1n
  let atStart = true
  const tokens = /\[(\d+)([A-Z][a-z]?)\]|[A-Z][a-z]?|\d[\d,]*|[()[\]{}·.∙-]/y
  const readCount = () => {
    if (!/\d/.test(body[index] ?? '')) return 1n
    tokens.lastIndex = index
    const value = tokens.exec(body)![0]
    if (!/^(?:[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)$/.test(value)) throw new Error('Use positive whole counts with three digits per thousands group.')
    index += value.length
    return BigInt(value.replace(/,/g,''))
  }
  const finishPart = () => {
    if (frames.length !== 1) throw new Error('Close each group with its matching bracket.')
    if (!frames[0].counts.size) throw new Error('Each formula component needs an element.')
    for (const [key,count] of frames[0].counts) add(counts,key,count*factor)
    frames[0].counts.clear()
  }
  while (index < body.length) {
    if (atStart) { factor = readCount(); atStart = false }
    tokens.lastIndex = index
    const token = tokens.exec(body)
    if (!token) throw new Error('Unexpected formula notation at character ' + (index+1) + '. Check element symbols and brackets.')
    const text = token[0]
    index += text.length
    const frame = frames[frames.length-1]
    if (text === '-' && frame.counts.size && /[A-Z[(]/.test(body[index] ?? '')) continue
    if ('·.∙'.includes(text)) { finishPart(); atStart = true; continue }
    if (['(','[','{'].includes(text)) {
      frames.push({ close: text === '(' ? ')' : text === '[' ? ']' : '}',counts:new Map() })
      continue
    }
    if ([')',']','}'].includes(text)) {
      if (frame.close !== text || !frame.counts.size) throw new Error('Check for empty groups and mismatched brackets.')
      frames.pop()
      const multiplier = readCount()
      for (const [key,count] of frame.counts) add(frames[frames.length-1].counts,key,count*multiplier)
      continue
    }
    const symbol = token[2] ?? (text === 'D' || text === 'T' ? 'H' : text)
    if (!elementBySymbol.has(symbol)) throw new Error('Unknown element or misplaced count at ' + text + '. Element symbols are case-sensitive.')
    const isotope = token[1] ?? (text === 'D' ? '2' : text === 'T' ? '3' : '')
    if (isotope && BigInt(isotope) < BigInt(elementBySymbol.get(symbol)!.number)) throw new Error('An isotope mass number must be at least the atomic number.')
    add(frame.counts,isotope+symbol,readCount())
  }
  finishPart()
  return counts
}

export function analyzeFormula(input: string) {
  const { body,charge } = separateCharge(input)
  const counts = composition(body)
  const hasCarbon = [...counts.keys()].some(key => key.replace(/^\d+/,'') === 'C')
  const rank = (symbol: string) => hasCarbon && symbol === 'C' ? 0 : hasCarbon && symbol === 'H' ? 1 : 2
  let total = 0n
  let divisor = 0n
  let mass = 0n
  const missing: string[] = []
  const rows = [...counts].map(([key,count]) => {
    const symbol = key.replace(/^\d+/,'')
    const isotope = key !== symbol
    const record = elementBySymbol.get(symbol)!
    const weight = isotope ? isotopeMasses[key] : record.weight
    const contribution = weight ? decimal(weight)*count : 0n
    total += count
    divisor = gcd(divisor,count)
    mass += contribution
    if (!weight) missing.push(key)
    return { key,symbol,label:isotope ? '[' + key + ']' : key,name:record.name,count,contribution }
  }).sort((a,b) => rank(a.symbol)-rank(b.symbol) || a.symbol.localeCompare(b.symbol) || a.key.localeCompare(b.key))
  const render = (div: bigint) => rows.map(row => row.label + (row.count/div === 1n ? '' : row.count/div)).join('')
  return {
    formula:render(1n),empirical:render(divisor),atoms:total.toString(),charge:charge.toString(),
    mass:missing.length ? null : fixed((mass+500000n)/1000000n,6).replace(/\.?0+$/,''),
    missing,rows:rows.map(({ label,name,count,contribution }) => ({
      label,name,count:count.toString(),percent:missing.length ? null : fixed((contribution*1000000n+mass/2n)/mass,4),
    })),
  }
}

export function formulaCandidate(raw: string) {
  const text = raw.trim().normalize('NFKC')
  if (!text || /(?:=|#|@|\/|\\|M {2}END|>>)/.test(text) || /^\[[^\]]+[+-]\]$/.test(text)) return false
  if (/\b[a-z]{3,}/.test(text) || /^[cnops]/.test(text)) return false
  // Repeated ring digits in SMILES, e.g. C1CCCCC1, denote connectivity.
  if (!/[H·,]/.test(text) && /([1-9])(?:[A-Z][a-z]?|\(|\))+\1/.test(text)) return false
  return /[\d·,₀-₉]/.test(text) || text === 'CO' || /^([A-Z][a-z]?){2,}$/.test(text) && /[a-z]/.test(text)
}
