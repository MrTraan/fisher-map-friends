// Reads the Fish Log addon's saved file into what the "My log" tab shows.

import { SAME_NODE } from '../data/gathering'
import { CITY_MAP_IDS, MAP_IDS } from '../data/mapIds'
import { ZONE_NAMES_FR } from '../data/namesFr'
import { ZONES } from '../data/zones'
import { list, parseSavedVariables, type LuaTable } from '../lib/lua'

export interface LoggedItem {
  id: number
  /** In the game's language at the time. */
  name: string
  count: number
}

/** What can be logged: a catch, a skinned beast, ore mined or an herb picked. */
export const LOG_KINDS = ['catch', 'skin', 'mine', 'herb'] as const
export type LogKind = (typeof LOG_KINDS)[number]

/** One time something was gathered. The character and realm in the file are left behind. */
export interface LogEntry {
  kind: LogKind
  /** In seconds. */
  time: number
  /** The app's zone id, or the zone's name for a place the app doesn't know. */
  zone: string
  /** Where on the zone's map, from 0 to 1. Unset if the zone's own map wasn't showing, as in some caves. */
  x?: number
  y?: number
  items: LoggedItem[]
  /** The skinned creature's id, and its name in the game's language at the time. */
  npc?: number
  creature?: string
  /** The same for an ore vein or herb. */
  node?: number
  nodeName?: string
}

const zoneIdByName = new Map<string, string>()
for (const z of ZONES) for (const name of [ZONE_NAMES_FR[z.id], z.name]) if (name) zoneIdByName.set(name, z.id)

const number = (v: unknown) => (typeof v === 'number' ? v : undefined)
const text = (v: unknown) => (typeof v === 'string' && v !== '' ? v : undefined)

function readEntry(e: LuaTable): LogEntry[] {
  const kind = LOG_KINDS.find((k) => k === e.kind)
  if (!kind) return [] // old versions also logged misses
  const mapId = number(e.mapID) ?? 0
  const onMap = MAP_IDS[mapId] ?? CITY_MAP_IDS[mapId]
  const name = text(e.zone) ?? '?'
  const entry: LogEntry = {
    kind,
    time: number(e.time) ?? 0,
    zone: onMap ?? zoneIdByName.get(name) ?? name,
    items: list(e.items).flatMap((i) => {
      const id = number(i.id)
      return id === undefined ? [] : [{ id, name: text(i.name) ?? `${id}`, count: number(i.count) ?? 1 }]
    }),
  }
  const x = number(e.x), y = number(e.y)
  if (onMap && x !== undefined && y !== undefined) [entry.x, entry.y] = [x, y]
  if (kind === 'skin') [entry.npc, entry.creature] = [number(e.npcID), text(e.creature)]
  const node = number(e.objectID)
  if (node !== undefined) [entry.node, entry.nodeName] = [SAME_NODE[node] ?? node, text(e.object)]
  return [entry]
}

/** The entries of a FishLog.lua file, oldest first. Throws if it isn't one. */
export function readLog(file: string): LogEntry[] {
  const db = parseSavedVariables(file).FishLogDB
  if (!db || typeof db !== 'object') throw new Error('not a Fish Log file')
  return list(db.entries)
    .flatMap(readEntry)
    .sort((a, b) => a.time - b.time)
}
