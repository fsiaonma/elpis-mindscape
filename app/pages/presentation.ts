// The local application uses the original labels, requests and browser storage.
// A static build supplies translations, input cues and a volatile notes store before mount.
import type { Care } from '../domain/safeguard'
type NotesStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type Presentation = {
  translate: (label: string) => string
  cue: (input: string, prior?: Care) => string
  storage: NotesStore
}
let presentation: Presentation | undefined
export function configurePresentation(options: Presentation) {
  presentation = options
}
export const tr = (label: string | number | undefined) =>
  typeof label === 'string' && presentation ? presentation.translate(label) : String(label ?? '')
export const cue = (text: string, prior?: Care) => presentation?.cue(text, prior) ?? text
export const notesStore = () => presentation?.storage ?? window.localStorage
