import { ZONE_GLOWS } from '../data/zoneGlows'
import type { LogEntry } from './readLog'

/** Entries of one kind made at about the same place. */
export interface LogSpot {
  kind: LogEntry['kind']
  x: number
  y: number
  entries: LogEntry[]
}

/** Gathers entries closer than `near` into spots, biggest first so that small ones are drawn on top. */
export function spotsOf(entries: LogEntry[], place: (e: LogEntry) => [x: number, y: number] | null, near: number): LogSpot[] {
  const spots: LogSpot[] = []
  for (const e of entries) {
    const at = place(e)
    if (!at) continue
    const spot = spots.find((s) => s.kind === e.kind && Math.hypot(s.x - at[0], s.y - at[1]) < near)
    if (spot) {
      spot.entries.push(e)
      spot.x += (at[0] - spot.x) / spot.entries.length // stays in the middle of its entries
      spot.y += (at[1] - spot.y) / spot.entries.length
    } else spots.push({ kind: e.kind, x: at[0], y: at[1], entries: [e] })
  }
  return spots.sort((a, b) => b.entries.length - a.entries.length)
}

/** Where an entry is on its continent's map image. Null off the continents. */
export function onContinent(e: LogEntry): [x: number, y: number] | null {
  const rect = ZONE_GLOWS[e.zone] // the part of the continent's map that the zone's map covers
  if (!rect || e.x === undefined || e.y === undefined) return null
  return [rect[0] + e.x * rect[2], rect[1] + e.y * rect[3]]
}

/** Something to pick in the log: an item, or a kind of beast, ore vein or herb. */
export type Pick = { item: number } | { npc: number } | { node: number }

export const isOf = (pick: Pick) => (e: LogEntry) =>
  'item' in pick ? e.items.some((i) => i.id === pick.item) : 'npc' in pick ? e.npc === pick.npc : e.node === pick.node

export interface Tally {
  pick: Pick
  /** As logged, in the game's language at the time. */
  name: string
  count: number
}

/** The items that entries gave, most first. */
export function tallyItems(entries: LogEntry[]): Tally[] {
  const tally = new Map<number, Tally>()
  for (const e of entries)
    for (const { id, name, count } of e.items)
      tally.set(id, { pick: { item: id }, name, count: (tally.get(id)?.count ?? 0) + count })
  return [...tally.values()].sort((a, b) => b.count - a.count)
}

/** The beasts skinned, or the veins mined, most first. */
export function tallySources(entries: LogEntry[]): Tally[] {
  const tally = new Map<number, Tally>()
  for (const { npc, creature, node, nodeName } of entries) {
    const id = npc ?? node
    if (id === undefined) continue
    const pick = npc === undefined ? { node: id } : { npc: id }
    tally.set(id, { pick, name: creature ?? nodeName ?? `${id}`, count: (tally.get(id)?.count ?? 0) + 1 })
  }
  return [...tally.values()].sort((a, b) => b.count - a.count)
}
