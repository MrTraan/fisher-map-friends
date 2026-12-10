// Builds src/data/skinning.ts: the beasts that can be skinned in each zone, their levels, how
// many of them there are, and the leather they give. Also src/data/skinningPlaces.ts: where in the zone they are.
//
//   node scripts/build-skinning.ts
//
// Where the data comes from:
// - ForeverDB.net's addon files (GPL-3.0, credit "Data from ForeverDB.net" required): the
//   skinnable creatures, their levels and where they stand. Places are either Classic spawn
//   points (from CMaNGOS classic-db, GPL-3.0) or places where ForeverDB's players saw the
//   creature in WoW Forever. ForeverDB publishes the files for reuse; its manifest lists them.
// - The CMaNGOS Classic database (GPL-3.0): the leather each creature gives in Classic.
// - pfQuest (MIT): which creatures are elite or rare in Classic, and French creature names.
// - scripts/creature-names-fr.json: French names of creatures new in WoW Forever.

import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { ZONES } from '../src/data/zones.ts'
import { skinLoot } from './cmangos.ts'
import { MAP_IDS } from '../src/data/mapIds.ts'

const FOREVERDB = 'https://foreverdb.net/'
const PFQUEST = 'https://raw.githubusercontent.com/shagu/pfQuest/104f35678ca39ab1fb78b655f815cc7016f5e0c8/db/'
const MIN_PLACES = 3 // fewer places than this in a zone is a pet, a mount, a named creature or a stray
const MIN_SHARE = 0.15 // a zone with less than this share of its best zone's places only touches its border

/** Creatures left out, by id. */
const SKIP = new Set([
  // Critters: worth a skinning point at most, and only at the very start.
  2442, 883, 890, 4166, 5951, 10780, 2620, 721, 2098, 1933, 12298, 12296,
  // Fish, which have to be killed under water.
  1193, 8236, 2173, 2174, 6033, 905, 14356,
  // Friendly to one faction, or only inside a dungeon.
  4242, 12418,
])

/** Names that ForeverDB has from a game client in another language. */
const NAMES: Record<number, string> = {
  1511: 'Enraged Silverback Gorilla',
  259267: 'Plains Coyote',
  260157: 'Elder Snow Leopard',
  263681: 'Bear',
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
  /** Zone id -> the same places, as ForeverDB writes them. */
  places: Map<string, [classic: string, seen: string]>
}
const creatures = new Map<string, Creature>() // by ForeverDB's own key
let mapId = 0
for (const line of gather.split('\n')) {
  // [45] = { n = "Adult Plainstrider", p = "skin", sk = 1, lv = { 6, 7 }, npc = { 2956 } },
  let m = /^ {4}\[(\d+)\] = \{ n = "([^"]*)", p = "skin", sk = \d+, lv = \{ (\d+), (\d+) \}.*npc = \{ (\d+)/.exec(line)
  if (m) {
    const id = Number(m[5])
    creatures.set(m[1], { id, name: NAMES[id] ?? m[2], levels: [Number(m[3]), Number(m[4])], zones: new Map(), places: new Map() })
    continue
  }
  m = /^ {4}\[(\d+)\] = \{/.exec(line) // [1411] = { fish = 25, k = {
  if (m) mapId = Number(m[1])
  // [47] = { c = "<Classic places>", f = "<places seen>", ... }: four characters a place
  m = /^ {6}\[(\d+)\] = \{ c = "([^"]*)", f = "([^"]*)"/.exec(line)
  const creature = m && MAP_IDS[mapId] ? creatures.get(m[1]) : undefined
  if (m && creature) {
    creature.zones.set(MAP_IDS[mapId], [m[2].length / 4, m[3].length / 4])
    creature.places.set(MAP_IDS[mapId], [m[2], m[3]])
  }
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

// ---- The leather they give ----

const loot = await skinLoot()
const leather = new Map<number, string>() // the names of all the kinds
const skins = new Map<number, { guessed: boolean; chances: [item: number, percent: number][] }>() // by creature id
const PLAIN = /^(Ruined Leather Scraps|(Light|Medium|Heavy|Thick|Rugged) (Leather|Hide))$/
const middle = (b: { levels: [number, number] }) => (b.levels[0] + b.levels[1]) / 2
const usual = beasts.filter((b) => !b.elite && loot.get(b.id)?.every((l) => PLAIN.test(l.name)))
for (const b of beasts) {
  const known = loot.get(b.id)
  const chances = new Map<number, number>()
  if (known) for (const l of known) chances.set(l.item, l.chance)
  else {
    // Not skinnable in Classic, or not in it: what the usual beasts of about its level give.
    let like: typeof usual = []
    for (let d = 0.5; like.length < 5; d += 0.5) like = usual.filter((o) => Math.abs(middle(o) - middle(b)) <= d)
    for (const o of like) for (const l of loot.get(o.id)!) chances.set(l.item, (chances.get(l.item) ?? 0) + l.chance / like.length)
  }
  for (const l of [...(known ?? []), ...usual.flatMap((o) => loot.get(o.id)!)]) if (chances.has(l.item)) leather.set(l.item, l.name)
  skins.set(b.id, {
    guessed: !known,
    chances: [...chances]
      .map(([item, chance]): [number, number] => [item, Math.round(chance)])
      .filter(([, percent]) => percent >= 1)
      .sort((x, y) => y[1] - x[1] || x[0] - y[0]),
  })
}

const key = (id: string) => (/^[a-z]+$/.test(id) ? id : `'${id}'`)
const rows = beasts.map((b) => {
  const fr = namesFr.get(b.id)
  const { guessed, chances } = skins.get(b.id)!
  return (
    `  { id: ${b.id}, name: ${JSON.stringify(b.name)}, ` +
    (fr && fr !== b.name ? `nameFr: ${JSON.stringify(fr)}, ` : '') +
    `levels: [${b.levels.join(', ')}], ` +
    (b.elite ? 'elite: true, ' : '') +
    `skins: [${chances.map(([item, percent]) => `[${item}, ${percent}]`).join(', ')}], ` +
    (guessed ? 'skinsGuessed: true, ' : '') +
    `zones: { ${b.zones.map(([z, n]) => `${key(z)}: [${n.join(', ')}]`).join(', ')} } },`
  )
})

const header = `// Generated by scripts/build-skinning.ts. Do not edit by hand.
//
// Data: ForeverDB.net (https://foreverdb.net), build ${build}. Reuse requires this credit: see NOTICE.txt (GPL-3.0 section 7(b)).
// Data version ${manifest.data.version}. Classic spawn points in it come from CMaNGOS classic-db
// (GPL-3.0).`

writeFileSync(
  'src/data/skinning.ts',
  `${header} Leather from there too. Elite marks and most French names from pfQuest (MIT).
// See NOTICE.md.
//
// Left out: critters, underwater fish, rares, pets and mounts, and creatures with fewer than ${MIN_PLACES}
// known places in a zone.

import type { Beast } from './types'

/** Kinds of leather, by the game's item id. */
export const LEATHER: Record<number, string> = {
${[...leather].sort(([a], [b]) => a - b).map(([id, name]) => `  ${id}: ${JSON.stringify(name)},`).join('\n')}
}

export const BEASTS: Beast[] = [
${rows.join('\n')}
]
`,
)

const placeRows = beasts.map((b) => {
  const zones = b.zones.map(([z]) => `${key(z)}: ['${b.places.get(z)!.join("', '")}']`)
  return `  ${b.id}: { ${zones.join(', ')} },`
})
writeFileSync(
  'src/data/skinningPlaces.ts',
  `${header} See NOTICE.md.
//
// Where each beast is: its id -> zone id -> its places in Classic, its places seen in Forever.
// Four base-36 digits a place: x then y, in tenths of a percent of the zone's map.

export const PLACES: Record<number, Record<string, [classic: string, seen: string]>> = {
${placeRows.join('\n')}
}
`,
)

const inZone = new Set(beasts.flatMap((b) => b.zones.map(([z]) => z)))
console.log(`wrote ${beasts.length} beasts in ${inZone.size} zones (ForeverDB ${manifest.data.version}, build ${build})`)
console.log(`names to check, maybe not English: ${beasts.filter((b) => !/^[A-Za-z' -]+$/.test(b.name)).map((b) => `${b.name} (${b.id})`).join(', ') || 'none'}`)
console.log(`leather guessed: ${beasts.filter((b) => skins.get(b.id)!.guessed).length} beasts; ${leather.size} kinds`)
console.log(`no French name: ${beasts.filter((b) => !namesFr.has(b.id)).map((b) => `${b.name} (${b.id})`).join(', ') || 'none'}`)
console.log(`no beasts: ${Object.values(MAP_IDS).filter((z) => !inZone.has(z)).join(', ') || 'none'}`)
console.log(`elite: ${beasts.filter((b) => b.elite).map((b) => b.name).join(', ') || 'none'}`)
