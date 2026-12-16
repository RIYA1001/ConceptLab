import { analyze, generateGeometry } from './engine'
import type { AnalyzeOptions } from './engine'
import type { InputFormat, Molecule } from './model'

export type ChemistryRequest = { operation: 'analyze'; input: string; format: InputFormat; options: AnalyzeOptions } | { operation: 'geometry'; molecule: Molecule }

self.onmessage = async (message: MessageEvent<ChemistryRequest & { id: number }>) => {
  const data = message.data
  try {
    const value = data.operation === 'analyze' ? await analyze(data.input,data.format,data.options) : await generateGeometry(data.molecule)
    self.postMessage({ id: data.id, value })
  } catch (error) {
    console.error('ConceptLab chemistry worker', error)
    self.postMessage({ id: data.id, value: { error: 'The chemistry engine could not complete this operation. Reload the workspace and try again.' } })
  }
}
