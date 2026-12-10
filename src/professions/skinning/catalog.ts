import { BEASTS } from '../../data/skinning'
import type { Beast, Zone } from '../../data/types'
import { ZONES } from '../../data/zones'
import { beastName, type Lang } from '../../i18n/names'
import { rank, zoneEntry, type SearchEntry } from '../../lib/search'
import { zoneById, type Selection } from '../../lib/selection'
import { chanceAt, colourAt, levelForSkill, steps, type Colour } from './rules'

export const beastById = new Map(BEASTS.map((b) => [b.id, b]))

/** How many places a beast is known at in a zone: in Classic, or seen in WoW Forever if that is more. */
export const places = (b: Beast, zoneId: string) => Math.max(0, ...(b.zones[zoneId] ?? []))
export const seenInForever = (b: Beast, zoneId: string) => (b.zones[zoneId]?.[1] ?? 0) > 0

const byZone = new Map<string, Beast[]>()
for (const b of BEASTS) for (const z of Object.keys(b.zones)) byZone.set(z, [...(byZone.get(z) ?? []), b])

/** The beasts of a zone, lowest level first. */
export const beastsIn = (zoneId: string): Beast[] => byZone.get(zoneId) ?? []

/** The zones on the skinning map: every zone of the continents, and any other that has beasts. */
export const SKINNING_ZONES = ZONES.filter((z) => z.continent !== 'other' || byZone.has(z.id))

/** A beast's zones, the one with most of them first. */
export const zonesOf = (b: Beast): Zone[] =>
  Object.keys(b.zones)
    .flatMap((id) => zoneById.get(id) ?? [])
    .sort((x, y) => places(b, y.id) - places(b, x.id))

/** The lowest and highest level among beasts. */
export const levelRange = (beasts: Beast[]): [number, number] => [
  Math.min(...beasts.map((b) => b.levels[0])),
  Math.max(...beasts.map((b) => b.levels[1])),
]

/** The skill that lets you skin half of a zone's beasts. */
export function typicalSkill(zoneId: string): number | undefined {
  const beasts = [...beastsIn(zoneId)].sort((a, b) => steps(a).orange - steps(b).orange)
  const half = beasts.reduce((sum, b) => sum + places(b, zoneId), 0) / 2
  let sum = 0
  return beasts.map((b) => ((sum += places(b, zoneId)) >= half ? steps(b).orange : undefined)).find((s) => s !== undefined)
}

/** How many places in a zone have beasts of each colour at some skill. */
export function coloursIn(zoneId: string, skill: number): Record<Colour, number> {
  const count = { red: 0, orange: 0, yellow: 0, green: 0, grey: 0 }
  for (const b of beastsIn(zoneId)) count[colourAt(b, skill)] += places(b, zoneId)
  return count
}

/** How good a zone is for gaining points at some skill: its beasts, weighed by their chance to give one. */
const anyScore = (zoneId: string, skill: number) =>
  beastsIn(zoneId).reduce((sum, b) => sum + places(b, zoneId) * chanceAt(b, skill), 0)

/** The same, but only for beasts that give points easily: a guide should not send players to green ones. */
const easyScore = (zoneId: string, skill: number) => {
  const { orange, yellow } = coloursIn(zoneId, skill)
  return orange + yellow
}

export interface Ranked {
  zone: Zone
  /** Next to the best zone, from 0 to 1. */
  worth: number
}

/** Zones worth skinning in at any of the given skills, best first. */
function rankZones(skills: number[], score: typeof anyScore): Ranked[] {
  const ranked = SKINNING_ZONES.map((zone) => ({ zone, worth: skills.reduce((sum, s) => sum + score(zone.id, s), 0) }))
    .filter((r) => r.worth > 0)
    .sort((a, b) => b.worth - a.worth)
  return ranked.map((r) => ({ ...r, worth: r.worth / ranked[0].worth }))
}

const cache = new Map<number, Ranked[]>()
/** Zones that give points at some skill, best first. */
export function bestZones(skill: number): Ranked[] {
  if (!cache.has(skill)) cache.set(skill, rankZones([skill], anyScore))
  return cache.get(skill)!
}

export interface PathStep {
  from: number
  to: number
  /** Levels of the beasts to skin. */
  levels: [number, number]
  /** Best zones, by who can easily go there. */
  alliance: Zone[]
  horde: Zone[]
  both: Zone[]
  /** Rank to learn from a trainer during this step, at some skill. */
  train?: { at: number; rank: 'journeyman' | 'expert' | 'artisan'; cap: number }
}

const TOP = 3 // zones suggested to each faction in each step

function pathStep(from: number, to: number, train?: PathStep['train']): PathStep {
  const skills = Array.from({ length: (to - from) / 5 }, (_, i) => Math.max(1, from + i * 5))
  const ranked = rankZones(skills, easyScore).map((r) => r.zone)
  const top = (side: 'alliance' | 'horde') => ranked.filter((z) => !z.side || z.side === side).slice(0, TOP)
  const picked = [...new Set([...top('alliance'), ...top('horde')])].sort((a, b) => ranked.indexOf(a) - ranked.indexOf(b))
  return {
    from: Math.max(1, from),
    to,
    levels: [from === 0 ? 1 : levelForSkill(from), levelForSkill(to)],
    alliance: picked.filter((z) => z.side === 'alliance'),
    horde: picked.filter((z) => z.side === 'horde'),
    both: picked.filter((z) => !z.side),
    train,
  }
}

/** The way from 1 to 300. */
export const PATH: PathStep[] = [
  pathStep(0, 50),
  pathStep(50, 100, { at: 50, rank: 'journeyman', cap: 75 }),
  pathStep(100, 150, { at: 125, rank: 'expert', cap: 150 }),
  pathStep(150, 200),
  pathStep(200, 250, { at: 200, rank: 'artisan', cap: 225 }),
  pathStep(250, 300),
]

/** Whether the skinning tab has what is picked. */
export function knows(sel: Selection): boolean {
  if (sel.type === 'zone') return SKINNING_ZONES.some((z) => z.id === sel.id)
  if (sel.type !== 'beast') return false
  const beast = beastById.get(sel.id)
  return beast !== undefined && (sel.zone === undefined || Object.hasOwn(beast.zones, sel.zone))
}

export function zonesForSelection(sel: Selection | null): Set<string> {
  switch (sel?.type) {
    case 'zone':
      return new Set([sel.id])
    case 'beast':
      return new Set(Object.keys(beastById.get(sel.id)?.zones ?? {}))
    default:
      return new Set()
  }
}

const entries = (lang: Lang): SearchEntry[] => [
  ...SKINNING_ZONES.map((z) => zoneEntry(z, lang)),
  ...BEASTS.map((b): SearchEntry => {
    // A beast of a single zone opens that zone's map.
    const [zone, another] = Object.keys(b.zones)
    return {
      label: beastName(b, lang),
      english: b.name,
      kind: 'beast',
      selection: { type: 'beast', id: b.id, zone: another === undefined ? zone : undefined },
    }
  }),
]
const ENTRIES: Record<Lang, SearchEntry[]> = { en: entries('en'), fr: entries('fr') }

export const search = (query: string, lang: Lang) => rank(ENTRIES[lang], query, lang)
