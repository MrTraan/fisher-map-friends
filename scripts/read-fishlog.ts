// Reads the Fish Log addon's saved log and compares your catches with Wowhead's numbers.
//
//   node scripts/read-fishlog.ts "<WoW folder>\_forever_\WTF\Account\<account>\SavedVariables\FishLog.lua"
//
// For each zone you fished in, it lists how often each item came up for you next to how
// often Wowhead's reports say it comes up there. Zones and items are matched by their game
// IDs, so catches logged with the game in another language count the same. The log also holds
// the beasts you skinned, which this only counts.

import { readFileSync } from 'node:fs'
import { CONTAINERS } from '../src/data/containers.ts'
import { FISH } from '../src/data/fish.ts'
import { CONTAINER_REPORTS, FISH_REPORTS, type Report } from '../src/data/reports.ts'
import { WOWHEAD } from '../src/data/wowhead.ts'
import { ZONES } from '../src/data/zones.ts'

// ---- A small reader for the Lua tables the game writes to SavedVariables files ----

type LuaValue = string | number | boolean | null | LuaTable
interface LuaTable {
  [key: string]: LuaValue
}

function parseSavedVariables(text: string): Record<string, LuaValue> {
  let i = 0
  const skip = () => {
    for (;;) {
      while (i < text.length && /\s/.test(text[i])) i++
      if (text.startsWith('--', i)) while (i < text.length && text[i] !== '\n') i++
      else return
    }
  }
  const expect = (c: string) => {
    skip()
    if (text[i] !== c) throw new Error(`expected "${c}" at character ${i}`)
    i++
  }
  const name = () => {
    const m = /^[A-Za-z_]\w*/.exec(text.slice(i, i + 200))
    if (!m) throw new Error(`unexpected "${text.slice(i, i + 20)}" at character ${i}`)
    i += m[0].length
    return m[0]
  }
  const value = (): LuaValue => {
    skip()
    const c = text[i]
    if (c === '{') return table()
    if (c === '"') {
      let s = ''
      for (i++; text[i] !== '"'; i++) {
        if (text[i] !== '\\') {
          s += text[i]
          continue
        }
        const e = text[++i]
        if (/\d/.test(e)) {
          const digits = /^\d{1,3}/.exec(text.slice(i))![0]
          s += String.fromCharCode(Number(digits))
          i += digits.length - 1
        } else s += e === 'n' ? '\n' : e === 't' ? '\t' : e
      }
      i++
      return s
    }
    const num = /^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(text.slice(i, i + 40))
    if (num) {
      i += num[0].length
      return Number(num[0])
    }
    const word = name()
    if (word === 'true') return true
    if (word === 'false') return false
    if (word === 'nil') return null
    throw new Error(`unexpected "${word}" at character ${i}`)
  }
  const table = (): LuaTable => {
    expect('{')
    const t: LuaTable = {}
    let n = 1
    for (;;) {
      skip()
      if (text[i] === '}') {
        i++
        return t
      }
      if (text[i] === '[') {
        i++
        const key = value()
        expect(']')
        expect('=')
        t[String(key)] = value()
      } else {
        const save = i
        const m = /^[A-Za-z_]\w*\s*=(?!=)/.exec(text.slice(i, i + 200))
        if (m) {
          const key = name()
          expect('=')
          t[key] = value()
        } else {
          i = save
          t[String(n++)] = value()
        }
      }
      skip()
      if (text[i] === ',' || text[i] === ';') i++
    }
  }
  const out: Record<string, LuaValue> = {}
  for (skip(); i < text.length; skip()) {
    const key = name()
    expect('=')
    out[key] = value()
  }
  return out
}

const list = (t: LuaValue | undefined): LuaTable[] =>
  t && typeof t === 'object' ? Object.keys(t).sort((a, b) => Number(a) - Number(b)).map((k) => t[k] as LuaTable) : []

// ---- The log ----

interface Entry {
  kind: string // 'catch' or 'skin'; logs from older versions may also hold 'escaped' and 'missed'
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
const entries = all.filter((e) => e.kind !== 'skin')
const skins = all.length - entries.length
if (skins > 0) console.log(`${skins} beasts skinned.`)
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

// The game's map ID (C_Map) for each zone in the app. Mount Hyjal and Zephras Isle are
// missing until a catch there shows theirs; catches there fall back to the English zone name.
const ZONE_BY_MAP_ID: Record<number, string> = {
  1411: 'durotar', 1412: 'mulgore', 1413: 'barrens', 1416: 'alterac', 1417: 'arathi',
  1420: 'tirisfal', 1421: 'silverpine', 1422: 'western-plaguelands', 1423: 'eastern-plaguelands',
  1424: 'hillsbrad', 1425: 'hinterlands', 1426: 'dun-morogh', 1429: 'elwynn', 1430: 'deadwind-pass',
  1431: 'duskwood', 1432: 'loch-modan', 1433: 'redridge', 1434: 'stv',
  1435: 'swamp-of-sorrows', 1436: 'westfall', 1437: 'wetlands', 1438: 'teldrassil',
  1439: 'darkshore', 1440: 'ashenvale', 1441: 'thousand-needles', 1442: 'stonetalon',
  1443: 'desolace', 1444: 'feralas', 1445: 'dustwallow', 1446: 'tanaris', 1447: 'azshara',
  1448: 'felwood', 1449: 'ungoro', 1450: 'moonglade', 1451: 'silithus', 1452: 'winterspring',
  1453: 'stormwind', 1454: 'orgrimmar', 1455: 'ironforge', 1456: 'thunder-bluff',
  1457: 'darnassus', 1458: 'undercity', 2548: 'riverglades',
}
/** The app zone a catch was in, or undefined for one outside the app's zones. */
const appZoneOf = (e: Entry) => (e.mapID && ZONE_BY_MAP_ID[e.mapID]) || zoneIdByName.get(e.zone)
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
