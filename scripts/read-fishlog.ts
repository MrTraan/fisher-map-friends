// Reads the Fish Log addon's saved log and compares your catches with Wowhead's numbers.
//
//   node scripts/read-fishlog.ts "<WoW folder>\_forever_\WTF\Account\<account>\SavedVariables\FishLog.lua"
//
// For each zone you fished in, it lists how often each item came up for you next to how
// often Wowhead's reports say it comes up there.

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
  kind: string // 'catch'; logs from older versions may also hold 'escaped' and 'missed'
  zone: string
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
const entries: Entry[] = list(db?.entries).map((e) => ({
  ...(e as unknown as Entry),
  items: list(e.items) as unknown as Entry['items'],
}))
if (entries.length === 0) {
  console.log('The log is empty. Fish a bit, then /reload or log out so the game writes it.')
  process.exit(0)
}

// Item id -> what the app calls it, and the Wowhead report for a zone.
const idByName = new Map(Object.entries(WOWHEAD).map(([name, [id]]) => [id, name]))
const fishIdByName = new Map(FISH.map((f) => [f.name, f.id]))
const containerIdByName = new Map(CONTAINERS.map((c) => [c.name, c.id]))
const zoneIdByName = new Map(ZONES.map((z) => [z.name, z.id]))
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

const zones = [...new Set(catches.map((e) => e.zone))].sort()
for (const zone of zones) {
  const caught = catches.filter((e) => e.zone === zone)
  const skills = caught.flatMap((e) => (e.skill === undefined ? [] : [e.skill + (e.skillBonus ?? 0)]))
  const zoneId = zoneIdByName.get(zone)
  console.log(
    `${zone}${zoneId ? '' : ' (not a zone in the app)'}: ${caught.length} catches` +
      (skills.length ? `, skill ${Math.min(...skills)}-${Math.max(...skills)} with bonuses` : ''),
  )
  const counts = new Map<number, { name: string; n: number }>()
  for (const e of caught)
    for (const item of e.items) {
      const c = counts.get(item.id) ?? { name: item.name, n: 0 }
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
