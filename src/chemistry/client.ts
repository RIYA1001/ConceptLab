import type { AnalyzeOptions } from './engine'
import type { Geometry } from './geometry'
import type { InputFormat, InputResult, Molecule, MoleculeResult } from './model'
import type { ChemistryRequest } from './worker'

type Response = Geometry | InputResult
let worker: Worker | undefined
let sequence = 0
const pending = new Map<number, (value: Response) => void>()

function useWorker() {
  if (worker) return worker
  const next = new Worker(new URL('./worker.ts',import.meta.url), { type: 'module' })
  next.onmessage = (event: MessageEvent<{ id: number; value: Response }>) => {
    pending.get(event.data.id)?.(event.data.value)
    pending.delete(event.data.id)
  }
  next.onerror = () => {
    for (const resolve of pending.values()) resolve({ error: 'The chemistry worker failed to load. Reload the workspace and try again.' })
    pending.clear()
    next.terminate()
    worker = undefined
  }
  worker = next
  return next
}

function request(data: ChemistryRequest) {
  return new Promise<Response>(resolve => {
    const id = ++sequence
    try {
      const process = useWorker()
      pending.set(id,resolve)
      process.postMessage({ ...data,id })
    } catch {
      pending.delete(id)
      resolve({ error: 'This browser could not start the local chemistry worker.' })
    }
  })
}

export function analyzeMolecule(input: string, format: InputFormat = 'auto', options: AnalyzeOptions = {}) {
  return request({ operation: 'analyze',input,format,options }) as Promise<MoleculeResult>
}

export function modelGeometry(molecule: Molecule) {
  return request({ operation: 'geometry',molecule }) as Promise<Geometry>
}

export function analyzeInput(input: string, format: InputFormat) {
  return request({ operation:'analyze',input,format,options:{ composition:true } }) as Promise<InputResult>
}
