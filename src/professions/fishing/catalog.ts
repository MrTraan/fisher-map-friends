import { CONTAINERS, POOLS } from '../../data/containers'
import { FISH } from '../../data/fish'
import { CONTAINER_REPORTS, FISH_REPORTS, type Report } from '../../data/reports'
import type { Container, Fish, FishingZone } from '../../data/types'
import { ZONES } from '../../data/zones'
import { itemName, type Lang } from '../../i18n/names'
import { rank, zoneEntry, type SearchEntry } from '../../lib/search'
import type { Selection } from '../../lib/selection'

export const fishById = new Map<string, Fish>(FISH.map((f) => [f.id, f]))
export const containerById = new Map<string, Container>(CONTAINERS.map((c) => [c.id, c]))

/** The zones on the fishing map. */
export const FISHING_ZONES = ZONES.filter((z): z is FishingZone => z.fishing !== undefined)

const fishingZoneById = new Map(FISHING_ZONES.map((z) => [z.id, z]))
const zonesFromIds = (ids: string[]) => ids.flatMap((id) => fishingZoneById.get(id) ?? [])

/** Catches Wowhead recorded for a fish in a zone, and all catches recorded there. */
export function fishReports(fishId: string, zoneId: string): Report | undefined {
  return FISH_REPORTS[fishId]?.[zoneId]
}

export function containerReports(containerId: string, zoneId: string): Report | undefined {
  return CONTAINER_REPORTS[containerId]?.[zoneId]
}

/** Zones where a fish has been reported in WoW Forever. Fish with no reports have none. */
export function zonesForFish(fishId: string): FishingZone[] {
  return zonesFromIds(Object.keys(FISH_REPORTS[fishId] ?? {}))
}

/** Fish reported in a zone, most reported first. */
export function fishForZone(zoneId: string): { fish: Fish; reports: Report }[] {
  return FISH.flatMap((fish) => {
    const reports = fishReports(fish.id, zoneId)
    return reports === undefined ? [] : [{ fish, reports }]
  }).sort((a, b) => b.reports[0] - a.reports[0])
}

export function zonesForContainer(c: Container): FishingZone[] {
  if (CONTAINER_REPORTS[c.id]) return zonesFromIds(Object.keys(CONTAINER_REPORTS[c.id]))
  if (c.withFish) return zonesForFish(c.withFish)
  return zonesFromIds(c.zones ?? [])
}

export function containersForZone(zoneId: string): Container[] {
  return CONTAINERS.filter((c) => zonesForContainer(c).some((z) => z.id === zoneId))
}

export function poolsForZone(zoneId: string) {
  return POOLS.filter((p) => p.zones.includes(zoneId))
}

/** Containers and pools that can yield a given loot item. */
export function sourcesForLoot(name: string) {
  return {
    containers: CONTAINERS.filter((c) => c.contents.includes(name)),
    pools: POOLS.filter((p) => p.loot.includes(name)),
  }
}

/** Whether the fishing tab has what is picked. */
export function knows(sel: Selection): boolean {
  switch (sel.type) {
    case 'zone':
      return fishingZoneById.has(sel.id)
    case 'fish':
      return fishById.has(sel.id)
    case 'container':
      return containerById.has(sel.id)
    case 'loot': {
      const { containers, pools } = sourcesForLoot(sel.name)
      return containers.length + pools.length > 0
    }
    default:
      return false
  }
}

export function zonesForSelection(sel: Selection | null): Set<string> {
  if (!sel) return new Set()
  switch (sel.type) {
    case 'zone':
      return new Set([sel.id])
    case 'fish':
      return new Set(zonesForFish(sel.id).map((z) => z.id))
    case 'container': {
      const c = containerById.get(sel.id)
      return new Set(c ? zonesForContainer(c).map((z) => z.id) : [])
    }
    case 'loot': {
      const { containers, pools } = sourcesForLoot(sel.name)
      return new Set([
        ...containers.flatMap((c) => zonesForContainer(c).map((z) => z.id)),
        ...pools.flatMap((p) => p.zones),
      ])
    }
    default:
      return new Set()
  }
}

const fishNames = new Set(FISH.map((f) => f.name))
const lootNames = [
  ...new Set([...CONTAINERS.flatMap((c) => c.contents), ...POOLS.flatMap((p) => p.loot)]),
].filter((n) => !fishNames.has(n))

function entries(lang: Lang): SearchEntry[] {
  const item = (name: string) => ({ label: itemName(name, lang), english: name, icon: name })
  return [
    // Fish come first on a tie: "redgill" should find Raw Redgill before Bloated Redgill.
    ...FISH.map((f): SearchEntry => ({ ...item(f.name), kind: 'fish', first: true, selection: { type: 'fish', id: f.id } })),
    ...CONTAINERS.filter((c) => !fishNames.has(c.name)).map(
      (c): SearchEntry => ({ ...item(c.name), kind: 'container', selection: { type: 'container', id: c.id } }),
    ),
    ...lootNames.map((n): SearchEntry => ({ ...item(n), kind: 'loot', selection: { type: 'loot', name: n } })),
    ...FISHING_ZONES.map((z) => zoneEntry(z, lang)),
  ]
}
const ENTRIES: Record<Lang, SearchEntry[]> = { en: entries('en'), fr: entries('fr') }

export const search = (query: string, lang: Lang) => rank(ENTRIES[lang], query, lang)
