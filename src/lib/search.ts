import type { Zone } from '../data/types'
import { zoneName, type Lang } from '../i18n/names'
import type { Selection } from './selection'

export interface SearchEntry {
  /** The name in the chosen language. */
  label: string
  /** The English name, which a search in French also matches. */
  english: string
  kind: 'fish' | 'container' | 'loot' | 'beast' | 'vein' | 'herb' | 'zone'
  selection: Selection
  /** The item, by its English name, whose icon goes with it. */
  icon?: string
  /** Listed before equally good matches. */
  first?: boolean
}

export const zoneEntry = (z: Zone, lang: Lang): SearchEntry => ({
  label: zoneName(z, lang),
  english: z.name,
  kind: 'zone',
  selection: { type: 'zone', id: z.id },
})

/** Lower case, without accents or punctuation: "Désolace" and "desolace" match. */
const norm = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9 ]/g, '')

/** The entries whose name matches every word of the query, best first. In French, English names match too. */
export function rank(entries: SearchEntry[], query: string, lang: Lang, limit = 12): SearchEntry[] {
  const words = norm(query).split(' ').filter(Boolean)
  if (words.length === 0) return []
  return entries.map((e) => {
    // Prefer matches at the start of the name, then at the start of a word.
    const scores = [e.label, e.english].map((name) => {
      const n = norm(name)
      if (!words.every((w) => n.includes(w))) return Infinity
      return n.startsWith(words[0]) ? 0 : n.includes(' ' + words[0]) ? 1 : 2
    })
    const score = Math.min(...scores)
    return score === Infinity ? null : { e, score }
  })
    .filter((x) => x !== null)
    .sort(
      (a, b) =>
        a.score - b.score ||
        Number(b.e.first ?? false) - Number(a.e.first ?? false) ||
        a.e.label.localeCompare(b.e.label, lang),
    )
    .slice(0, limit)
    .map((x) => x.e)
}
