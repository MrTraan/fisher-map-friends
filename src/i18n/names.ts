// Names and notes of the app's data in the chosen language. The data files keep English
// names, which also serve as keys; these functions give what to show.

import { CONTINENT_NAMES_FR, ITEM_NAMES_FR, ZONE_NAMES_FR } from '../data/namesFr'
import type { Container, Continent, Fish, Pool, Zone } from '../data/types'
import { WOWHEAD } from '../data/wowhead'
import {
  CONTAINER_KINDS_FR,
  CONTAINER_NOTES_FR,
  FISH_NOTES_FR,
  FISHING_NOTES_FR,
  LOOT_GROUPS_FR,
  POOL_NAMES_FR,
  POOL_NOTES_FR,
  ZONE_NOTES_FR,
} from './textFr'

export type Lang = 'en' | 'fr'

/** A fish, container or loot item, from its English name in the data. */
export function itemName(name: string, lang: Lang): string {
  if (lang === 'en') return name
  const id = WOWHEAD[name]?.[0]
  if (id !== undefined && ITEM_NAMES_FR[id]) return ITEM_NAMES_FR[id]
  // A group of items such as "Recipes (item level 11-31)".
  const [, group, levels] = /^(.*?)(?: \(item level (\d+-\d+)\))?$/.exec(name)!
  const fr = LOOT_GROUPS_FR[group]
  if (fr) return levels ? `${fr} (niveau d'objet ${levels})` : fr
  return name
}

export const zoneName = (z: Zone, lang: Lang) => (lang === 'fr' && ZONE_NAMES_FR[z.id]) || z.name
export const continentName = (id: Continent, english: string, lang: Lang) =>
  (lang === 'fr' && CONTINENT_NAMES_FR[id]) || english
export const poolName = (p: Pool, lang: Lang) => (lang === 'fr' && POOL_NAMES_FR[p.id]) || p.name
export const containerKind = (c: Container, lang: Lang) => (lang === 'fr' && CONTAINER_KINDS_FR[c.kind]) || c.kind

export const fishNote = (f: Fish, lang: Lang) => (lang === 'fr' && FISH_NOTES_FR[f.id]) || f.note
export const zoneNote = (z: Zone, lang: Lang) => z.note && ((lang === 'fr' && ZONE_NOTES_FR[z.id]) || z.note)
/** A zone's note about fishing, or else its general note. */
export const fishingZoneNote = (z: Zone, lang: Lang) =>
  (z.fishing?.note && ((lang === 'fr' && FISHING_NOTES_FR[z.id]) || z.fishing.note)) || zoneNote(z, lang)
/** A beast, ore vein or herb. */
export const sourceName = (s: { name: string; nameFr?: string }, lang: Lang) => (lang === 'fr' && s.nameFr) || s.name
export const containerNote = (c: Container, lang: Lang) => (lang === 'fr' && CONTAINER_NOTES_FR[c.id]) || c.note
export const poolNote = (p: Pool, lang: Lang) => (lang === 'fr' && POOL_NOTES_FR[p.id]) || p.note
