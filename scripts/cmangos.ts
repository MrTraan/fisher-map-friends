// Reads what skinning each creature of Classic gives, and what each of its ores and herbs does, from
// the CMaNGOS Classic database (GPL-3.0).
// The database is a file of SQL commands; this picks the rows out of it and runs none of them.

import { gunzipSync } from 'node:zlib'

const COMMIT = '28ef6259c782928b08a8dc9cacf6bc02e64f2b29'
const DUMP = `https://raw.githubusercontent.com/cmangos/classic-db/${COMMIT}/Full_DB/ClassicDB_1_12_1_z2815.sql.gz`

export interface Loot {
  item: number
  name: string
  /** In percent. */
  chance: number
}

/** The rows of a table, as column name -> text. */
function rows(sql: string, table: string): Record<string, string>[] {
  const create = new RegExp('CREATE TABLE `' + table + '` \\(([\\s\\S]*?)\\n\\)').exec(sql)
  if (!create) throw new Error(`the CMaNGOS database has no table ${table}`)
  const columns = [...create[1].matchAll(/^\s+`(\w+)`/gm)].map((m) => m[1])
  const insert = 'INSERT INTO `' + table + '` '
  const out: Record<string, string>[] = []
  for (let at = sql.indexOf(insert); at >= 0; at = sql.indexOf(insert, at)) {
    let i = sql.indexOf('VALUES', at) + 'VALUES'.length
    let row: string[] | null = null
    let cell = ''
    for (; i < sql.length; i++) {
      const ch = sql[i]
      if (!row) {
        if (ch === '(') [row, cell] = [[], '']
        else if (ch === ';') break
      } else if (ch === "'") {
        // Text: a quote in it is written \' or ''.
        for (i++; sql[i] !== "'" || sql[i + 1] === "'"; i++) {
          if (sql[i] === '\\' || sql[i] === "'") i++
          cell += sql[i]
        }
      } else if (ch === ',' || ch === ')') {
        row.push(cell.trim())
        cell = ''
        if (ch === ')') {
          const values: string[] = row
          out.push(Object.fromEntries(columns.map((c, k) => [c, values[k]])))
          row = null
        }
      } else cell += ch
    }
    at = i
  }
  return out
}

type ClassicDb = (table: string) => Record<string, string>[]

/** The database: gives the rows of a table. */
export async function openClassicDb(): Promise<ClassicDb> {
  const res = await fetch(DUMP)
  if (!res.ok) throw new Error(`${DUMP}: HTTP ${res.status}`)
  const sql = gunzipSync(Buffer.from(await res.arrayBuffer())).toString('utf8')
  return (table) => rows(sql, table)
}

/** Creature id -> what skinning it gives anyone, without quest items and the likes of clam meat. */
export function skinLoot(db: ClassicDb): Map<number, Loot[]> {
  const names = new Map(db('item_template').map((r) => [r.entry, r.name]))
  const loot = new Map<string, Loot[]>()
  for (const r of db('skinning_loot_template')) {
    const name = names.get(r.item)
    const chance = Number(r.ChanceOrQuestChance) // below 0 for an item only dropped during a quest
    if (!name || !(chance >= 1) || r.condition_id !== '0') continue
    if (!/(leather|hide|scale)\b/i.test(name)) continue
    loot.set(r.entry, [...(loot.get(r.entry) ?? []), { item: Number(r.item), name, chance }])
  }
  const out = new Map<number, Loot[]>()
  for (const c of db('creature_template')) {
    const l = loot.get(c.SkinningLootId)
    if (l) out.set(Number(c.Entry), l)
  }
  return out
}

/** Object id, such as an ore vein's -> what gathering it gives anyone. */
export function objectLoot(db: ClassicDb): Map<number, Loot[]> {
  const names = new Map(db('item_template').map((r) => [r.entry, r.name]))
  const shared = Map.groupBy(db('reference_loot_template'), (r) => r.entry) // lists that other lists point to
  const byEntry = Map.groupBy(db('gameobject_loot_template'), (r) => r.entry)
  const read = (list: Record<string, string>[] = []): Loot[] =>
    list.flatMap((r) => {
      if (r.condition_id !== '0') return [] // only during a quest or an event
      if (Number(r.mincountOrRef) < 0) return read(shared.get(String(-Number(r.mincountOrRef))))
      const chance = Number(r.ChanceOrQuestChance) // below 0 for an item only dropped during a quest
      const name = names.get(r.item)
      return name && chance > 0 ? [{ item: Number(r.item), name, chance }] : []
    })
  return new Map(db('gameobject_template').map((r) => [Number(r.entry), read(byEntry.get(r.data1))]))
}
