// Builds src/data/skinning.ts: the beasts that can be skinned in each zone, their levels, and
// how many of them there are.
//
//   node scripts/build-skinning.ts
//
// Where the data comes from:
// - ForeverDB.net's addon files (GPL-3.0, credit "Data from ForeverDB.net" required): the
//   skinnable creatures, their levels and where they stand. Places are either Classic spawn
//   points (from CMaNGOS classic-db, GPL-3.0) or places where ForeverDB's players saw the
//   creature in WoW Forever. ForeverDB publishes the files for reuse; its manifest lists them.
// - pfQuest (MIT): which creatures are elite or rare in Classic, and French creature names.
// - scripts/creature-names-fr.json: French names of creatures new in WoW Forever.

import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { ZONES } from '../src/data/zones.ts'

const FOREVERDB = 'https://foreverdb.net/'
const PFQUEST = 'https://raw.githubusercontent.com/shagu/pfQuest/104f35678ca39ab1fb78b655f815cc7016f5e0c8/db/'
const MIN_PLACES = 3 // fewer places than this in a zone is a pet, a mount, a named creature or a stray
const MIN_SHARE = 0.15 // a zone with less than this share of its best zone's places only touches its border

/** The game's map id of each zone, which ForeverDB's data uses. */
const MAP_IDS: Record<number, string> = {
  1411: 'durotar', 1412: 'mulgore', 1413: 'barrens', 1416: 'alterac', 1417: 'arathi', 1418: 'badlands',
  1419: 'blasted-lands', 1420: 'tirisfal', 1421: 'silverpine', 1422: 'western-plaguelands',
  1423: 'eastern-plaguelands', 1424: 'hillsbrad', 1425: 'hinterlands', 1426: 'dun-morogh', 1427: 'searing-gorge',
  1428: 'burning-steppes', 1429: 'elwynn', 1430: 'deadwind-pass', 1431: 'duskwood', 1432: 'loch-modan',
  1433: 'redridge', 1434: 'stv', 1435: 'swamp-of-sorrows', 1436: 'westfall', 1437: 'wetlands', 1438: 'teldrassil',
  1439: 'darkshore', 1440: 'ashenvale', 1441: 'thousand-needles', 1442: 'stonetalon', 1443: 'desolace',
  1444: 'feralas', 1445: 'dustwallow', 1446: 'tanaris', 1447: 'azshara', 1448: 'felwood', 1449: 'ungoro',
  1450: 'moonglade', 1451: 'silithus', 1452: 'winterspring', 2482: 'mount-hyjal', 2521: 'zephras',
  2548: 'riverglades', 2652: 'shendralas',
}

/** Creatures left out, by id. */
const SKIP = new Set([
  // Critters: worth a skinning point at most, and only at the very start.
  2442, 883, 890, 4166, 5951, 10780, 2620, 721, 2098, 1933, 12298, 12296,
  // Fish, which have to be killed under water.
  1193, 8236, 2173, 2174, 6033, 905, 14356,
  // Friendly to one faction, or only inside a dungeon.
  4242, 12418,
])

/** Names that ForeverDB has from a German game client. */
const NAMES: Record<number, string> = {
  1511: 'Enraged Silverback Gorilla',
  259267: 'Plains Coyote',
  260157: 'Elder Snow Leopard',
}

async function get(url: string): Promise<string> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.text()
}

// ---- Creatures and their places, from ForeverDB ----

const manifest: { data: { version: string; files: { path: string; url: string; sha256: string }[] } } = JSON.parse(
  await get(`${FOREVERDB}downloads/addon-manifest.json`),
)
async function foreverFile(name: string) {
  const file = manifest.data.files.find((f) => f.path === `Data/${name}.lua`)
  if (!file) throw new Error(`ForeverDB no longer lists Data/${name}.lua`)
  const text = await get(FOREVERDB + file.url)
  if (createHash('sha256').update(text).digest('hex') !== file.sha256) throw new Error(`${file.url}: checksum does not match`)
  return text
}
const gather = await foreverFile('Gather')
const build = /^-- Data: ForeverDB\.net .*build ([\d.]*\d)/.exec(gather)?.[1]
if (!build) throw new Error('Gather.lua does not start with the line expected of it')

interface Creature {
  id: number
  name: string
  levels: [number, number]
  /** Zone id -> places known from Classic, places seen in WoW Forever. */
  zones: Map<string, [classic: number, seen: number]>
}
const creatures = new Map<string, Creature>() // by ForeverDB's own key
let mapId = 0
for (const line of gather.split('\n')) {
  // [45] = { n = "Adult Plainstrider", p = "skin", sk = 1, lv = { 6, 7 }, npc = { 2956 } },
  let m = /^ {4}\[(\d+)\] = \{ n = "([^"]*)", p = "skin", sk = \d+, lv = \{ (\d+), (\d+) \}.*npc = \{ (\d+)/.exec(line)
  if (m) {
    const id = Number(m[5])
    creatures.set(m[1], { id, name: NAMES[id] ?? m[2], levels: [Number(m[3]), Number(m[4])], zones: new Map() })
    continue
  }
  m = /^ {4}\[(\d+)\] = \{/.exec(line) // [1411] = { fish = 25, k = {
  if (m) mapId = Number(m[1])
  // [47] = { c = "<Classic places>", f = "<places seen>", ... }: four characters a place
  m = /^ {6}\[(\d+)\] = \{ c = "([^"]*)", f = "([^"]*)"/.exec(line)
  if (m && MAP_IDS[mapId]) creatures.get(m[1])?.zones.set(MAP_IDS[mapId], [m[2].length / 4, m[3].length / 4])
}

// ---- Rank and French names ----

const rares = new Set([...(await foreverFile('Rares')).matchAll(/^\[(\d+)\]="/gm)].map((m) => Number(m[1])))
const ranks = new Map<number, number>() // Classic: 1 elite, 2 rare elite, 3 boss, 4 rare
{
  let id = 0
  for (const line of (await get(`${PFQUEST}units.lua`)).split('\n')) {
    let m = /^ {2}\[(\d+)\] = \{/.exec(line)
    if (m) id = Number(m[1])
    m = /^ {4}\["rnk"\] = "(\d)"/.exec(line)
    if (m) ranks.set(id, Number(m[1]))
  }
}
const namesFr = new Map<number, string>()
for (const m of (await get(`${PFQUEST}frFR/units.lua`)).matchAll(/^ {2}\[(\d+)\] = "(.*)",?$/gm))
  namesFr.set(Number(m[1]), m[2].replace(/\\(.)/g, '$1'))
for (const [id, name] of Object.entries(JSON.parse(readFileSync('scripts/creature-names-fr.json', 'utf8')) as Record<string, string>))
  namesFr.set(Number(id), name)

// ---- Pick the creatures worth showing ----

const order = new Map(ZONES.map((z, i) => [z.id, i]))
for (const id of Object.values(MAP_IDS)) if (!order.has(id)) throw new Error(`${id} is not a zone in the app`)

const beasts = [...creatures.values()]
  .filter((c) => !SKIP.has(c.id) && !rares.has(c.id) && (ranks.get(c.id) ?? 0) <= 1)
  .flatMap((c) => {
    const most = Math.max(...[...c.zones.values()].map(([classic, seen]) => Math.max(classic, seen)))
    const zones = [...c.zones]
      .filter(([, [classic, seen]]) => Math.max(classic, seen) >= Math.max(MIN_PLACES, most * MIN_SHARE))
      .sort(([a], [b]) => order.get(a)! - order.get(b)!)
    return zones.length > 0 ? [{ ...c, zones, elite: ranks.get(c.id) === 1 }] : []
  })
  .sort((a, b) => a.levels[0] - b.levels[0] || a.levels[1] - b.levels[1] || a.name.localeCompare(b.name))

const key = (id: string) => (/^[a-z]+$/.test(id) ? id : `'${id}'`)
const rows = beasts.map((b) => {
  const fr = namesFr.get(b.id)
  return (
    `  { id: ${b.id}, name: ${JSON.stringify(b.name)}, ` +
    (fr && fr !== b.name ? `nameFr: ${JSON.stringify(fr)}, ` : '') +
    `levels: [${b.levels.join(', ')}], ` +
    (b.elite ? 'elite: true, ' : '') +
    `zones: { ${b.zones.map(([z, n]) => `${key(z)}: [${n.join(', ')}]`).join(', ')} } },`
  )
})

writeFileSync(
  'src/data/skinning.ts',
  `// Generated by scripts/build-skinning.ts. Do not edit by hand.
//
// Data: ForeverDB.net (https://foreverdb.net), build ${build}. Reuse requires this credit: see NOTICE.txt (GPL-3.0 section 7(b)).
// Data version ${manifest.data.version}. Classic spawn points in it come from CMaNGOS classic-db
// (GPL-3.0); elite marks and most French names from pfQuest (MIT). See NOTICE.md.
//
// Left out: critters, underwater fish, rares, pets and mounts, and creatures with fewer than ${MIN_PLACES}
// known places in a zone.

import type { Beast } from './types'

export const BEASTS: Beast[] = [
${rows.join('\n')}
]
`,
)

const inZone = new Set(beasts.flatMap((b) => b.zones.map(([z]) => z)))
console.log(`wrote ${beasts.length} beasts in ${inZone.size} zones (ForeverDB ${manifest.data.version}, build ${build})`)
console.log(`no French name: ${beasts.filter((b) => !namesFr.has(b.id)).map((b) => `${b.name} (${b.id})`).join(', ') || 'none'}`)
console.log(`no beasts: ${Object.values(MAP_IDS).filter((z) => !inZone.has(z)).join(', ') || 'none'}`)
console.log(`elite: ${beasts.filter((b) => b.elite).map((b) => b.name).join(', ') || 'none'}`)
