// What a gathering profession has, and the answers worked out from it: where to get what, and where
// to go at some skill.

import type { Zone } from '../../data/types'
import { ZONES } from '../../data/zones'
import { itemName, sourceName, type Lang } from '../../i18n/names'
import { rank, zoneEntry, type SearchEntry } from '../../lib/search'
import { zoneById, type Selection, type SourceType } from '../../lib/selection'
import { chanceAt, colourAt, type Colour } from './rules'

/** How much of something a zone has. */
export interface Amount {
  /** At how many places it is known. */
  places: number
  /** Whether players saw it there in WoW Forever. */
  seen: boolean
  /** How many places it has to itself, to rank zones by: one that several kinds share counts for a part. */
  worth: number
}

/** Something that can be gathered: a kind of beast, ore vein or herb. */
export interface Source {
  /** The game's id. */
  id: number
  name: string
  nameFr?: string
  /** The skill it needs. */
  skill: number
  /** A beast's levels. */
  levels?: [lowest: number, highest: number]
  elite?: boolean
  /** The English name of the item whose icon stands for it. */
  item?: string
  /** What it gives: the item's id, and in how many of 100. Most common first. */
  gives: [item: number, percent: number][]
  /** What it gives is a guess. */
  givesGuessed?: boolean
  /** By zone id. */
  zones: Record<string, Amount>
}

export interface Ranked {
  zone: Zone
  /** Next to the best zone, from 0 to 1. */
  worth: number
}

export interface LootShare {
  /** The item's English name. */
  name: string
  /** In how many of 100. */
  percent: number
}

export interface LootZone {
  zone: Zone
  /** How many would give the item if everything at every known place were gathered once. */
  amount: number
  /** In how many of 100. */
  percent: number
  /** What gives it. */
  sources: Source[]
}

export interface PathStep {
  from: number
  to: number
  /** What starts to be useful during this step. */
  sources: Source[]
  /** Best zones, by who can easily go there. */
  alliance: Zone[]
  horde: Zone[]
  both: Zone[]
  /** Rank to learn from a trainer during this step, at some skill. */
  train?: { at: number; rank: 'journeyman' | 'expert' | 'artisan'; cap: number }
}

const MIN_AMOUNT = 0.1 // zones with less than this share of the best zone's amount of an item are left out
const TOP = 3 // zones suggested to each faction in each step

/** "12" or "10–15". */
export const range = ([from, to]: [number, number]) => (from === to ? `${from}` : `${from}–${to}`)

/** The lowest and highest level among beasts. */
export const levelRange = (beasts: Source[]): [number, number] => [
  Math.min(...beasts.flatMap((b) => b.levels?.[0] ?? [])),
  Math.max(...beasts.flatMap((b) => b.levels?.[1] ?? [])),
]

/** The lowest and highest skill that sources need. */
export const skillRange = (sources: Source[]): [number, number] => [
  Math.min(...sources.map((s) => s.skill)),
  Math.max(...sources.map((s) => s.skill)),
]

interface Options {
  /** What picking one of the sources is called in an address. */
  type: SourceType
  /** What a search result says each is. */
  kind: SearchEntry['kind']
  /** In the order to list them. */
  sources: Source[]
  /** What they give: item id -> English name. */
  items: Record<number, string>
  /** Items to list first. */
  mainItems: string[]
  /** Items rarer than this in a zone, in percent, are left out of its list. */
  minPercent: number
}

export type Catalog = ReturnType<typeof makeCatalog>

export function makeCatalog({ type, kind, sources, items, mainItems, minPercent }: Options) {
  const sourceById = new Map(sources.map((s) => [s.id, s]))

  const byZone = new Map<string, Source[]>()
  for (const s of sources) for (const z of Object.keys(s.zones)) byZone.set(z, [...(byZone.get(z) ?? []), s])
  /** What a zone has. */
  const sourcesIn = (zoneId: string): Source[] => byZone.get(zoneId) ?? []

  /** The zones on the map: every zone of the continents, and any other that has something. */
  const zones = ZONES.filter((z) => z.continent !== 'other' || byZone.has(z.id))

  /** How many places have something in a zone. */
  const amountIn = (zoneId: string) => sourcesIn(zoneId).reduce((sum, s) => sum + s.zones[zoneId].worth, 0)

  /** A source's zones, the one with most of it first. */
  const zonesOf = (s: Source): Zone[] =>
    Object.keys(s.zones)
      .flatMap((id) => zoneById.get(id) ?? [])
      .sort((x, y) => s.zones[y.id].places - s.zones[x.id].places)

  /** The skill that is enough for half of what a zone has. */
  function typicalSkill(zoneId: string): number | undefined {
    const here = [...sourcesIn(zoneId)].sort((a, b) => a.skill - b.skill)
    const half = amountIn(zoneId) / 2
    let sum = 0
    return here.find((s) => (sum += s.zones[zoneId].worth) >= half)?.skill
  }

  /** How much of each colour a zone has at some skill. */
  function coloursIn(zoneId: string, skill: number): Record<Colour, number> {
    const count = { red: 0, orange: 0, yellow: 0, green: 0, grey: 0 }
    for (const s of sourcesIn(zoneId)) count[colourAt(s.skill, skill)] += s.zones[zoneId].worth
    return count
  }

  // ---- Leveling ----

  /** How good a zone is for gaining points at some skill: what it has, weighed by its chance to give one. */
  const anyScore = (zoneId: string, skill: number) =>
    sourcesIn(zoneId).reduce((sum, s) => sum + s.zones[zoneId].worth * chanceAt(s.skill, skill), 0)

  /** The same, but only for what gives points easily: a guide should not send players to green ones. */
  const easyScore = (zoneId: string, skill: number) => {
    const { orange, yellow } = coloursIn(zoneId, skill)
    return orange + yellow
  }

  /** Zones worth going to at any of the given skills, best first. */
  function rankZones(skills: number[], score: typeof anyScore): Ranked[] {
    const ranked = zones.map((zone) => ({ zone, worth: skills.reduce((sum, s) => sum + score(zone.id, s), 0) }))
      .filter((r) => r.worth > 0)
      .sort((a, b) => b.worth - a.worth)
    return ranked.map((r) => ({ ...r, worth: r.worth / ranked[0].worth }))
  }

  const cache = new Map<number, Ranked[]>()
  /** Zones that give points at some skill, best first. */
  function bestZones(skill: number): Ranked[] {
    if (!cache.has(skill)) cache.set(skill, rankZones([skill], anyScore))
    return cache.get(skill)!
  }

  function pathStep(from: number, to: number, train?: PathStep['train']): PathStep {
    const skills = Array.from({ length: (to - from) / 5 }, (_, i) => Math.max(1, from + i * 5))
    const ranked = rankZones(skills, easyScore).map((r) => r.zone)
    const top = (side: 'alliance' | 'horde') => ranked.filter((z) => !z.side || z.side === side).slice(0, TOP)
    const picked = [...new Set([...top('alliance'), ...top('horde')])].sort((a, b) => ranked.indexOf(a) - ranked.indexOf(b))
    return {
      from: Math.max(1, from),
      to,
      sources: sources.filter((s) => s.skill >= from && s.skill < to),
      alliance: picked.filter((z) => z.side === 'alliance'),
      horde: picked.filter((z) => z.side === 'horde'),
      both: picked.filter((z) => !z.side),
      train,
    }
  }

  /** The way from 1 to 300. */
  const path: PathStep[] = [
    pathStep(0, 50),
    pathStep(50, 100, { at: 50, rank: 'journeyman', cap: 75 }),
    pathStep(100, 150, { at: 125, rank: 'expert', cap: 150 }),
    pathStep(150, 200),
    pathStep(200, 250, { at: 200, rank: 'artisan', cap: 225 }),
    pathStep(250, 300),
  ]

  // ---- What they give ----

  const itemId = new Map(Object.entries(items).map(([id, name]) => [name, Number(id)]))
  /** Everything they give, by its English name: the main items, then the rest. */
  const itemNames = [...mainItems, ...Object.values(items).filter((name) => !mainItems.includes(name))]

  const chanceOf = (s: Source, item: string) => s.gives.find(([id]) => id === itemId.get(item))?.[1] ?? 0

  /** What one source gives, most common first. */
  const lootOf = (s: Source): LootShare[] => s.gives.map(([id, percent]) => ({ name: items[id], percent }))

  /** What everything in a zone gives together, most common first. */
  function lootIn(zoneId: string): LootShare[] {
    const here = sourcesIn(zoneId)
    const all = amountIn(zoneId)
    return itemNames.map((name) => ({
      name,
      percent: here.reduce((sum, s) => sum + s.zones[zoneId].worth * chanceOf(s, name), 0) / all,
    }))
      .filter((l) => l.percent >= minPercent)
      .sort((a, b) => b.percent - a.percent)
  }

  /** The zones to get an item in, the one with most of it first. */
  function zonesForLoot(name: string): LootZone[] {
    const found = zones.flatMap((zone): LootZone[] => {
      const giving = sourcesIn(zone.id).filter((s) => chanceOf(s, name) > 0)
      if (giving.length === 0) return []
      const amount = giving.reduce((sum, s) => sum + (s.zones[zone.id].worth * chanceOf(s, name)) / 100, 0)
      return [{ zone, amount, percent: (100 * amount) / amountIn(zone.id), sources: giving }]
    }).sort((a, b) => b.amount - a.amount)
    return found.filter((z) => z.amount >= found[0].amount * MIN_AMOUNT)
  }

  /** What gives an item most often, the commonest first on a tie. */
  function sourcesOfLoot(name: string): { source: Source; percent: number }[] {
    const all = (s: Source) => Object.values(s.zones).reduce((sum, z) => sum + z.places, 0)
    return sources.map((source) => ({ source, percent: chanceOf(source, name) }))
      .filter((s) => s.percent > 0)
      .sort((a, b) => b.percent - a.percent || all(b.source) - all(a.source))
  }

  // ---- What is picked ----

  /** Whether the tab has what is picked. */
  function knows(sel: Selection): boolean {
    if (sel.type === 'zone') return zones.some((z) => z.id === sel.id)
    if (sel.type === 'loot') return itemId.has(sel.name)
    if (sel.type !== type) return false
    const source = sourceById.get(sel.id)
    return source !== undefined && (sel.zone === undefined || Object.hasOwn(source.zones, sel.zone))
  }

  /** The zones to light up for it. */
  function zonesForSelection(sel: Selection | null): Set<string> {
    if (sel?.type === 'zone') return new Set([sel.id])
    if (sel?.type === 'loot') return new Set(zonesForLoot(sel.name).map((z) => z.zone.id))
    if (sel?.type === type) return new Set(Object.keys(sourceById.get(sel.id)?.zones ?? {}))
    return new Set()
  }

  const entries = (lang: Lang): SearchEntry[] => [
    ...itemNames.map((name): SearchEntry => ({ label: itemName(name, lang), english: name, kind: 'loot', first: true, icon: name, selection: { type: 'loot', name } })),
    ...zones.map((z) => zoneEntry(z, lang)),
    ...sources.map((s): SearchEntry => {
      // What is in a single zone opens that zone's map.
      const [zone, another] = Object.keys(s.zones)
      return {
        label: sourceName(s, lang),
        english: s.name,
        kind,
        icon: s.item,
        selection: { type, id: s.id, zone: another === undefined ? zone : undefined },
      }
    }),
  ]
  const allEntries: Record<Lang, SearchEntry[]> = { en: entries('en'), fr: entries('fr') }
  const search = (query: string, lang: Lang) => rank(allEntries[lang], query, lang)

  return {
    type, kind, sources, sourceById, sourcesIn, zones, zonesOf, amountIn, typicalSkill, coloursIn, bestZones, path,
    mainItems, lootOf, lootIn, zonesForLoot, sourcesOfLoot, knows, zonesForSelection, search,
  }
}
