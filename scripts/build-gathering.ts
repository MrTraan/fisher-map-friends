// Builds src/data/gathering.ts: the ores and herbs, the skill each needs, what it gives, and how
// much of it each zone has. Also src/data/orePlaces.ts and src/data/herbPlaces.ts: where exactly.
//
//   node scripts/build-gathering.ts
//
// Where the data comes from:
// - ForeverDB.net's addon files (GPL-3.0, credit "Data from ForeverDB.net" required): the kinds of
//   ore and herb, the skill each needs, and the places where ForeverDB's players saw one in WoW Forever.
// - pfQuest (MIT): the places in Classic, and French names. ForeverDB has Classic places too, but
//   few of those for the rarer ores.
// - The CMaNGOS Classic database (GPL-3.0): what each gives in Classic.
//
// The skills are those in WoW Forever's own files (the Lock table), which are Classic's.

import { writeFileSync } from 'node:fs'
import { MAP_IDS } from '../src/data/mapIds.ts'
import { ZONE_GLOWS } from '../src/data/zoneGlows.ts'
import { ZONE_SHAPES } from '../src/data/zoneShapes.ts'
import { ZONES } from '../src/data/zones.ts'
import { objectLoot, openClassicDb } from './cmangos.ts'
import { gatherPlaces, openForeverDB, pfQuestFile, pfQuestNames } from './sources.ts'

const MIN_PLACES = 3 // fewer places than this in a zone are just over its border
const MIN_SHARE = 0.05 // and so is less than this share of what the best zone has
const SAME = 0.5 // a place seen in Forever this close to a Classic one, in percent of the map, is the same one

type Profession = 'mine' | 'herb'
interface Kind {
  profession: Profession
  name: string
  skill: number
  /** The game's ids of it: some zones have their own. The first is the usual one. */
  objects: number[]
  /** The id of what it is gathered for. */
  item: number
}

/** Veins under another name that give the same, by the id of the usual one. */
const SAME_AS: Record<number, number[]> = {
  1733: [73940], // Ooze Covered Silver Vein
  1734: [73941], // Ooze Covered Gold Vein
  2040: [123310], // Ooze Covered Mithril Deposit
  2047: [123309], // Ooze Covered Truesilver Deposit
  324: [123848], // Ooze Covered Thorium Vein
  175404: [177388], // Ooze Covered Rich Thorium Vein
}

/** Silver, gold and truesilver: where one can come up instead of another ore, it does less often. */
const RARE = [1733, 1734, 2047]
const RARE_SHARE = 0.4 // next to the other ore's, going by how often ForeverDB's players saw each

/** Kinds that ForeverDB leaves out. */
const MORE: Kind[] = [
  { profession: 'mine', name: 'Incendicite Mineral Vein', skill: 65, objects: [1610, 1667], item: 3340 },
  { profession: 'mine', name: 'Lesser Bloodstone Deposit', skill: 75, objects: [2653], item: 4278 },
]

/**
 * pfQuest's places are on the maps of the first Classic client. Forever draws these zones' maps
 * a little differently: each number is times the first of a pair, plus the second.
 */
const REDRAWN: Record<string, { x: [number, number]; y: [number, number] }> = {
  mulgore: { x: [0.8348, 7.007], y: [0.8349, 13.154] },
  redridge: { x: [1, -5.087], y: [1, 0] },
  'eastern-plaguelands': { x: [0.8998, -1.646], y: [0.9004, -3.779] },
}

interface Place {
  x: number
  y: number
  seen: boolean
}
/** Zone id -> places. */
type Places = Map<string, Place[]>

const near = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y)
const spotOf = (p: Place) => `${p.x} ${p.y}`

// ---- The kinds, and the places seen in Forever ----

const foreverDB = await openForeverDB()
const byKey = new Map<string, Kind>() // by ForeverDB's own id
for (const m of foreverDB.gather.matchAll(
  // [30] = { n = "Copper Vein", p = "mine", sk = 1, item = 2770, ic = 134566, o = { 1731, 2055 } },
  /^ {4}\[(\d+)\] = \{ n = "([^"]*)", p = "(mine|herb)", sk = (\d+), item = (\d+),.* o = \{ ([\d, ]+) \}/gm,
)) {
  const objects = m[6].split(', ').map(Number)
  byKey.set(m[1], { profession: m[3] as Profession, name: m[2], skill: Number(m[4]), objects, item: Number(m[5]) })
}
/** The kind that an object is, if it is the same as another. */
const usual = new Map(Object.entries(SAME_AS).flatMap(([id, others]) => others.map((o) => [o, Number(id)])))
const kinds = [...byKey.values(), ...MORE].filter((k) => !usual.has(k.objects[0]))
for (const k of kinds) k.objects.push(...(SAME_AS[k.objects[0]] ?? []))
const kindOf = new Map(kinds.flatMap((k) => k.objects.map((o) => [o, k])))

const decode = (text: string): Place[] =>
  (text.match(/.{4}/g) ?? []).map((p) => ({ x: parseInt(p.slice(0, 2), 36) / 10, y: parseInt(p.slice(2), 36) / 10, seen: true }))
const seen = new Map<Kind, Places>(kinds.map((k) => [k, new Map()]))
for (const p of gatherPlaces(foreverDB.gather)) {
  const kind = kindOf.get(byKey.get(p.kind)?.objects[0] ?? 0)
  const zone = MAP_IDS[p.map]
  if (kind && zone && p.seen) seen.get(kind)!.set(zone, [...(seen.get(kind)!.get(zone) ?? []), ...decode(p.seen)])
}

// ---- The places in Classic ----

const zoneByName = new Map(ZONES.map((z) => [z.name, z.id]))
const mapped = new Set(Object.values(MAP_IDS))
const zoneById = new Map<number, string>() // by pfQuest's ids
for (const [id, name] of await pfQuestNames('enUS/zones.lua')) {
  const zone = zoneByName.get(name)
  if (zone && mapped.has(zone)) zoneById.set(id, zone)
}
for (const z of mapped) if (![...zoneById.values()].includes(z) && !ZONES.find((x) => x.id === z)?.isNew) throw new Error(`pfQuest has no ${z}`)

const round = (n: number) => Math.round(n * 10) / 10
const classic = new Map<Kind, Places>(kinds.map((k) => [k, new Map()]))
{
  let kind: Kind | undefined
  for (const line of (await pfQuestFile('objects.lua')).split('\n')) {
    let m = /^ {2}\[(\d+)\] = \{/.exec(line)
    if (m) kind = kindOf.get(Number(m[1]))
    m = /^ {6}\[\d+\] = \{ ([\d.]+), ([\d.]+), (\d+), /.exec(line) // [1] = { 84.5, 46.8, 44, 10 }: x, y, zone, time
    const zone = m && zoneById.get(Number(m[3]))
    if (!m || !kind || !zone) continue
    const { x, y } = REDRAWN[zone] ?? { x: [1, 0], y: [1, 0] }
    const place = { x: round(Number(m[1]) * x[0] + x[1]), y: round(Number(m[2]) * y[0] + y[1]), seen: false }
    if (Math.min(place.x, place.y) < 0 || Math.max(place.x, place.y) > 100) continue // now on another zone's map
    const all = classic.get(kind)!.get(zone) ?? []
    if (!all.some((p) => spotOf(p) === spotOf(place))) classic.get(kind)!.set(zone, [...all, place])
  }
}

// pfQuest lists a place near a border in both zones. It is kept only in the one it is in, going by
// the zones' outlines on their continent's map.
{
  const polygons = new Map(
    Object.entries(ZONE_SHAPES).map(([zone, path]) => [
      zone,
      path.split('M').slice(1).map((p) => [...p.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])),
    ]),
  )
  /** How far a point of a continent's map is from a zone's outline, or 0 inside it. */
  const outside = (zone: string, x: number, y: number): number => {
    let inside = false
    let distance = Infinity
    for (const polygon of polygons.get(zone)!)
      polygon.forEach(([x2, y2], i) => {
        const [x1, y1] = polygon.at(i - 1)!
        if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside
        const length = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1
        const along = Math.min(1, Math.max(0, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / length))
        distance = Math.min(distance, Math.hypot(x - x1 - along * (x2 - x1), y - y1 - along * (y2 - y1)))
      })
    return inside ? 0 : distance
  }
  const continentOf = new Map(ZONES.map((z) => [z.id, z.continent]))
  for (const zones of classic.values()) {
    const all = [...zones].flatMap(([zone, places]) => {
      const [left, top, width, height] = ZONE_GLOWS[zone] // where the zone's map is on its continent's
      return places.map((place) => ({ zone, place, x: left + (place.x / 100) * width, y: top + (place.y / 100) * height }))
    })
    for (const zone of zones.keys()) zones.set(zone, [])
    for (const { zone, place, x, y } of all) {
      const here = outside(zone, x, y)
      const elsewhere = here > 0 && [...polygons.keys()].some((z) => {
        if (z === zone || continentOf.get(z) !== continentOf.get(zone)) return false
        const there = outside(z, x, y)
        return there === 0 || (there < here && all.some((o) => o.zone === z && Math.hypot(o.x - x, o.y - y) < 0.6))
      })
      if (!elsewhere) zones.get(zone)!.push(place)
    }
  }
}

// ---- Put them together ----

const order = new Map(ZONES.map((z, i) => [z.id, i]))
const most = (of: Places) => Math.max(0, ...[...of.values()].map((l) => l.length))
const enough = (n: number, best: number) => n >= Math.max(MIN_PLACES, best * MIN_SHARE)
const places = new Map<Kind, Places>()
for (const k of kinds) {
  const [c, s] = [classic.get(k)!, seen.get(k)!]
  const zones = [...mapped].filter((z) => enough(c.get(z)?.length ?? 0, most(c)) || enough(s.get(z)?.length ?? 0, most(s)))
  places.set(k, new Map(zones.sort((a, b) => order.get(a)! - order.get(b)!).map((z) => [z, [...(c.get(z) ?? [])]])))
}
// A place seen in Forever is a Classic place of the same kind if one is close; else it goes exactly
// where another kind's is, so that places shared by several kinds stay together.
for (const [k, zones] of places)
  for (const [zone, all] of zones) {
    const others = kinds.filter((o) => o.profession === k.profession).flatMap((o) => places.get(o)!.get(zone) ?? []).filter((p) => !p.seen)
    for (const s of seen.get(k)!.get(zone) ?? []) {
      const closest = (of: Place[]) => of.filter((p) => near(p, s) <= SAME).sort((a, b) => near(a, s) - near(b, s))[0]
      const own = closest(all)
      if (own) own.seen = true
      else all.push({ ...(closest(others) ?? s), seen: true })
    }
  }

// Several kinds of ore can come up at the same place, one at a time, so each counts for a share of it.
const weight = (k: Kind) => (RARE.includes(k.objects[0]) ? RARE_SHARE : 1)
const weightAt = new Map<string, number>()
const at = (k: Kind, zone: string, p: Place) => `${k.profession} ${zone} ${spotOf(p)}`
for (const [k, zones] of places) for (const [zone, all] of zones) for (const p of all) weightAt.set(at(k, zone, p), (weightAt.get(at(k, zone, p)) ?? 0) + weight(k))
const worth = (k: Kind, zone: string) => round(places.get(k)!.get(zone)!.reduce((sum, p) => sum + weight(k) / weightAt.get(at(k, zone, p))!, 0))

// ---- What they give ----

const loot = objectLoot(await openClassicDb())
const items = new Map<number, string>()
const gives = new Map<Kind, [item: number, percent: number][]>()
for (const k of kinds) {
  const list = (loot.get(k.objects[0]) ?? []).sort((a, b) => b.chance - a.chance || a.item - b.item)
  if (!list.some((l) => l.item === k.item)) throw new Error(`${k.name} does not give item ${k.item}`)
  // An herb gives itself: only what else it gives is worth listing.
  const listed = list.filter((l) => k.profession === 'mine' || l.item !== k.item)
  for (const l of listed) items.set(l.item, l.name)
  gives.set(k, listed.map((l) => [l.item, l.chance]))
}
const itemNames = new Map(kinds.map((k) => [k, loot.get(k.objects[0])!.find((l) => l.item === k.item)!.name]))

// ---- Write ----

const namesFr = await pfQuestNames('frFR/objects.lua')
const str = (text: string) => `'${text.replace(/['\\]/g, '\\$&')}'`
const key = (id: string) => (/^[a-z]+$/.test(id) ? id : `'${id}'`)
const listed = (p: Profession) => kinds.filter((k) => k.profession === p).sort((a, b) => a.skill - b.skill || a.name.localeCompare(b.name))
const rows = (p: Profession) =>
  listed(p).map((k) => {
    const fr = namesFr.get(k.objects[0])
    if (!fr) throw new Error(`no French name for ${k.name}`)
    const zones = [...places.get(k)!].map(([z, all]) => `${key(z)}: [${all.length}, ${all.filter((q) => q.seen).length}, ${worth(k, z)}]`)
    return (
      `  {\n    id: ${k.objects[0]}, name: ${str(k.name)}, nameFr: ${str(fr)}, item: ${str(itemNames.get(k)!)}, skill: ${k.skill},\n` +
      `    gives: [${gives.get(k)!.map(([item, percent]) => `[${item}, ${percent}]`).join(', ')}],\n` +
      `    zones: { ${zones.join(', ')} },\n  },`
    )
  })
const digits = (n: number) => Math.round(n * 10).toString(36).padStart(2, '0')
const text = (all: Place[]) => str(all.map((p) => digits(p.x) + digits(p.y)).join(''))
const placeRows = (p: Profession) =>
  listed(p).map((k) => {
    const zones = [...places.get(k)!].map(([z, all]) => `${key(z)}: [${text(all.filter((q) => !q.seen))}, ${text(all.filter((q) => q.seen))}]`)
    return `  ${k.objects[0]}: { ${zones.join(', ')} },`
  })

const header = `// Generated by scripts/build-gathering.ts. Do not edit by hand.
${foreverDB.header} Classic places and French names from pfQuest (MIT).`
writeFileSync(
  'src/data/gathering.ts',
  `${header} What each gives from
// CMaNGOS classic-db (GPL-3.0). See NOTICE.md.

import type { GatherNode } from './types'

/** What ores and herbs give, by the game's item id. */
export const GATHERED: Record<number, string> = {
${[...items].sort(([a], [b]) => a - b).map(([id, name]) => `  ${id}: ${str(name)},`).join('\n')}
}

/** Ids of the same ores and herbs in some zones -> the id they have here. */
export const SAME_NODE: Record<number, number> = {
${kinds.flatMap((k) => k.objects.slice(1).map((o) => `  ${o}: ${k.objects[0]},`)).join('\n')}
}

export const ORES: GatherNode[] = [
${rows('mine').join('\n')}
]

export const HERBS: GatherNode[] = [
${rows('herb').join('\n')}
]
`,
)
for (const [profession, name, what] of [['mine', 'orePlaces', 'ore'], ['herb', 'herbPlaces', 'herb']] as const)
  writeFileSync(
    `src/data/${name}.ts`,
    `${header} See NOTICE.md.
//
// Where each kind of ${what} is: its id -> zone id -> its places known only from Classic, its places seen in Forever.
// Four base-36 digits a place: x then y, in tenths of a percent of the zone's map.

import type { PlacesById } from './types'

export const PLACES: PlacesById = {
${placeRows(profession).join('\n')}
}
`,
  )

for (const p of ['mine', 'herb'] as const) {
  console.log(`\n${p}: ${listed(p).length} kinds, ForeverDB ${foreverDB.version}`)
  for (const k of listed(p)) {
    const all = [...places.get(k)!.values()].flat()
    console.log(`  ${String(k.skill).padStart(3)} ${k.name}: ${all.length} places, ${all.filter((q) => q.seen).length} seen, in ${places.get(k)!.size} zones`)
  }
}
