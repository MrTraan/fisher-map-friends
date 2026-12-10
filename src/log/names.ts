// Names of what is in the log, in the chosen language. What the app doesn't know keeps the
// name it was logged with.

import { HERBS, ORES } from '../data/gathering'
import { BEASTS } from '../data/skinning'
import { WOWHEAD } from '../data/wowhead'
import { itemName, sourceName, zoneName, type Lang } from '../i18n/names'
import { zoneById } from '../lib/selection'
import type { Tally } from './spots'

const beastById = new Map(BEASTS.map((b) => [b.id, b]))
const nodeById = new Map([...ORES, ...HERBS].map((n) => [n.id, n]))
const nameById = new Map(Object.entries(WOWHEAD).map(([name, [id]]) => [id, name]))

/** The English name, in the app's data, of the item whose icon goes with it. */
export function itemKey({ pick }: Tally): string | undefined {
  if ('item' in pick) return nameById.get(pick.item)
  return 'node' in pick ? nodeById.get(pick.node)?.item : undefined
}

/** The name of an item, beast, ore vein or herb. */
export function logItemName(t: Tally, lang: Lang): string {
  if ('item' in t.pick) {
    const key = itemKey(t)
    return key ? itemName(key, lang) : t.name
  }
  const source = 'npc' in t.pick ? beastById.get(t.pick.npc) : nodeById.get(t.pick.node)
  return source ? sourceName(source, lang) : t.name
}

export function logZoneName(id: string, lang: Lang): string {
  const zone = zoneById.get(id)
  return zone ? zoneName(zone, lang) : id
}
