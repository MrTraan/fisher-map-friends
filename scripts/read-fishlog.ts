// Reads the Fish Log addon's saved log and compares your catches with Wowhead's numbers.
//
//   node scripts/read-fishlog.ts "<WoW folder>\_forever_\WTF\Account\<account>\SavedVariables\FishLog.lua"
//
// For each zone you fished in, it lists how often each item came up for you next to how
// often Wowhead's reports say it comes up there. Zones and items are matched by their game
// IDs, so catches logged with the game in another language count the same. The log also holds
// what you skinned, mined and picked, which this only counts.

import { readFileSync } from 'node:fs'
import { CONTAINERS } from '../src/data/containers.ts'
import { FISH } from '../src/data/fish.ts'
import { CITY_MAP_IDS, MAP_IDS } from '../src/data/mapIds.ts'
import { CONTAINER_REPORTS, FISH_REPORTS, type Report } from '../src/data/reports.ts'
import { WOWHEAD } from '../src/data/wowhead.ts'
import { ZONES } from '../src/data/zones.ts'
import { list, parseSavedVariables, type LuaTable } from '../src/lib/lua.ts'

// ---- The log ----

interface Entry {
  kind: string // 'catch', 'skin', 'mine' or 'herb'; logs from older versions may also hold 'escaped' and 'missed'
  zone: string // in the game's language at the time
  mapID?: number
  subzone?: string
  x?: number
  y?: number
  skill?: number
  skillBonus?: number
  serverTime?: string
  time: number
  items: { id: number; name: string; count: number }[]
}

const file = process.argv[2]
if (!file) {
  console.error('Usage: node scripts/read-fishlog.ts <path to FishLog.lua in SavedVariables>')
  process.exit(1)
}
const db = parseSavedVariables(readFileSync(file, 'utf8')).FishLogDB as LuaTable | undefined
const all: Entry[] = list(db?.entries).map((e) => ({
  ...(e as unknown as Entry),
  items: list(e.items) as unknown as Entry['items'],
}))
const GATHERED: Record<string, string> = { skin: 'beasts skinned', mine: 'times mined', herb: 'herbs picked' }
const entries = all.filter((e) => !GATHERED[e.kind])
for (const [kind, what] of Object.entries(GATHERED)) {
  const n = all.filter((e) => e.kind === kind).length
  if (n > 0) console.log(`${n} ${what}.`)
}
if (entries.length === 0) {
  console.log('The log has no catches. Fish a bit, then /reload or log out so the game writes it.')
  process.exit(0)
}

// Item id -> what the app calls it, and the Wowhead report for a zone.
const idByName = new Map(Object.entries(WOWHEAD).map(([name, [id]]) => [id, name]))
const fishIdByName = new Map(FISH.map((f) => [f.name, f.id]))
const containerIdByName = new Map(CONTAINERS.map((c) => [c.name, c.id]))
const zoneIdByName = new Map(ZONES.map((z) => [z.name, z.id]))
const zoneNameById = new Map(ZONES.map((z) => [z.id, z.name]))

/** The app zone a catch was in, or undefined for one outside the app's zones. */
const appZoneOf = (e: Entry) => (e.mapID && (MAP_IDS[e.mapID] ?? CITY_MAP_IDS[e.mapID])) || zoneIdByName.get(e.zone)
/** What a catch is grouped by: its app zone, else its map ID, else the logged zone name. */
const zoneKeyOf = (e: Entry) => appZoneOf(e) ?? (e.mapID ? `map ${e.mapID}` : e.zone)
function wowheadReport(itemId: number, zoneId: string | undefined): Report | undefined {
  const name = idByName.get(itemId)
  if (!name || !zoneId) return undefined
  const fish = fishIdByName.get(name)
  if (fish) return FISH_REPORTS[fish]?.[zoneId]
  const container = containerIdByName.get(name)
  return container ? CONTAINER_REPORTS[container]?.[zoneId] : undefined
}

const pct = (n: number, total: number) => `${((100 * n) / total).toFixed(1)}%`.padStart(6)
const catches = entries.filter((e) => e.kind === 'catch')
const days = new Set(entries.map((e) => new Date(e.time * 1000).toDateString())).size
console.log(`${catches.length} catches over ${days} day(s).\n`)

// ---- Your catches next to Wowhead's, zone by zone ----

const byZone = new Map<string, Entry[]>()
for (const e of catches) {
  const key = zoneKeyOf(e)
  byZone.set(key, [...(byZone.get(key) ?? []), e])
}
const zones = [...byZone].map(([key, caught]) => ({
  zoneId: zoneNameById.has(key) ? key : undefined,
  caught,
  title: zoneNameById.get(key) ?? `${caught[caught.length - 1].zone} (not a zone in the app)`,
}))
for (const { zoneId, caught, title } of zones.sort((a, b) => a.title.localeCompare(b.title))) {
  const skills = caught.flatMap((e) => (e.skill === undefined ? [] : [e.skill + (e.skillBonus ?? 0)]))
  console.log(
    `${title}: ${caught.length} catches` +
      (skills.length ? `, skill ${Math.min(...skills)}-${Math.max(...skills)} with bonuses` : ''),
  )
  // By item ID, named as in the app (English), else by the latest name in the log.
  const counts = new Map<number, { name: string; n: number }>()
  for (const e of caught)
    for (const item of e.items) {
      const c = counts.get(item.id) ?? { name: item.name, n: 0 }
      c.name = idByName.get(item.id) ?? item.name
      c.n++
      counts.set(item.id, c)
    }
  console.log(`  ${'item'.padEnd(34)} ${'you'.padStart(13)}   wowhead`)
  for (const [id, { name, n }] of [...counts].sort((a, b) => b[1].n - a[1].n)) {
    const r = wowheadReport(id, zoneId)
    const theirs = r ? pct(r[0], r[1]) : '  none — not in Wowhead reports for this zone'
    console.log(`  ${name.padEnd(34)} ${String(n).padStart(5)} ${pct(n, caught.length)}   ${theirs}`)
  }
  console.log()
}
if (catches.length < 200)
  console.log('With fewer than a few hundred catches in a zone, your percentages can be off by several points.')
