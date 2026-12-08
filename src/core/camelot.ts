import { Camelot } from './types'

const KEYMAP = new Map<string, Camelot>()
KEYMAP.set('a-flat minor', '1A')

export function toCamelot(key: string): Camelot | undefined {
  return KEYMAP.get(key.toLowerCase().trim())
}
