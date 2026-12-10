// Names of what is in the log, in the chosen language. What the app doesn't know keeps the
// name it was logged with.

import { WOWHEAD } from '../data/wowhead'
import { beastName, itemName, zoneName, type Lang } from '../i18n/names'
import { zoneById } from '../lib/selection'
import { beastById } from '../professions/skinning/catalog'
import type { Tally } from './spots'

const nameById = new Map(Object.entries(WOWHEAD).map(([name, [id]]) => [id, name]))

/** An item's English name in the app's data, which also finds its icon. */
export const itemKey = (t: Tally) => ('item' in t.pick ? nameById.get(t.pick.item) : undefined)

/** The name of an item or a beast. */
export function logItemName(t: Tally, lang: Lang): string {
  if ('item' in t.pick) {
    const key = itemKey(t)
    return key ? itemName(key, lang) : t.name
  }
  const beast = beastById.get(t.pick.npc)
  return beast ? beastName(beast, lang) : t.name
}

export function logZoneName(id: string, lang: Lang): string {
  const zone = zoneById.get(id)
  return zone ? zoneName(zone, lang) : id
}
