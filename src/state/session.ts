import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type Representation = 'ball' | 'space' | 'stick'
export type Theme = 'system' | 'light' | 'dark'

type Session = {
  theme: Theme
  hydrogens: boolean
  representation: Representation
  inputs: Record<string, string>
  setTheme: (theme: Theme) => void
  setHydrogens: (hydrogens: boolean) => void
  setRepresentation: (representation: Representation) => void
  setInput: (key: string, value: string) => void
}

export const useSession = create<Session>()(persist(set => ({
  theme: 'system',
  hydrogens: false,
  representation: 'ball',
  inputs: {},
  setTheme: theme => set({ theme }),
  setHydrogens: hydrogens => set({ hydrogens }),
  setRepresentation: representation => set({ representation }),
  setInput: (key, value) => set(state => ({ inputs: { ...state.inputs, [key]: value } })),
}), {
  name: 'conceptlab-workspace-v1',
  storage: createJSONStorage(() => sessionStorage),
}))
