// Checks that the data files agree with each other, so that a mistake in one of them shows up
// here and not as something missing from the site.

import { describe, expect, test } from 'vitest'
import { itemName } from '../i18n/names'
import { CONTAINER_KINDS_FR, CONTAINER_NOTES_FR, FISH_NOTES_FR, FISHING_NOTES_FR, POOL_NAMES_FR, POOL_NOTES_FR, ZONE_NOTES_FR } from '../i18n/textFr'
import { CONTAINERS, POOLS } from './containers'
import { FISH } from './fish'
import { ZONE_POS } from './mapArt'
import { CITY_MAP_IDS, MAP_IDS } from './mapIds'
import { ITEM_NAMES_FR, ZONE_NAMES_FR } from './namesFr'
import { CONTAINER_REPORTS, FISH_REPORTS } from './reports'
import { GATHERED, HERBS, ORES } from './gathering'
import { PLACES as HERB_PLACES } from './herbPlaces'
import { PLACES as ORE_PLACES } from './orePlaces'
import { BEASTS, LEATHER } from './skinning'
import { PLACES } from './skinningPlaces'
import { WOWHEAD } from './wowhead'
import { ZONES } from './zones'
import { ZONE_GLOWS } from './zoneGlows'
import { ZONE_SHAPES } from './zoneShapes'

const ids = (of: { id: string | number }[]) => of.map((x) => `${x.id}`)
const missing = (wanted: (string | number)[], have: Iterable<string | number>) => {
  const all = new Set([...have].map(String))
  return wanted.filter((x) => !all.has(`${x}`))
}
const zones = ids(ZONES)
const continentZones = ids(ZONES.filter((z) => z.continent !== 'other'))

describe('every id is used once', () => {
  test.each([
    ['zones', ids(ZONES)],
    ['fish', ids(FISH)],
    ['containers', ids(CONTAINERS)],
    ['pools', ids(POOLS)],
    ['beasts', ids(BEASTS)],
    ['ores and herbs', ids([...ORES, ...HERBS])],
  ])('%s', (_, all) => {
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([])
  })
})

describe('what is named exists', () => {
  test('zones', () => {
    const named = [
      ...CONTAINERS.flatMap((c) => c.zones ?? []),
      ...POOLS.flatMap((p) => p.zones),
      ...[...BEASTS, ...ORES, ...HERBS].flatMap((x) => Object.keys(x.zones)),
      ...Object.values({ ...MAP_IDS, ...CITY_MAP_IDS }),
      ...Object.keys({ ...ZONE_POS, ...ZONE_SHAPES, ...ZONE_GLOWS }),
    ]
    expect(missing(named, zones)).toEqual([])
  })
  test('fish', () => {
    expect(missing(CONTAINERS.flatMap((c) => c.withFish ?? []), ids(FISH))).toEqual([])
  })
  test('what ores and herbs give', () => {
    expect(missing([...ORES, ...HERBS].flatMap((n) => n.gives.map(([item]) => item)), Object.keys(GATHERED))).toEqual([])
  })
  test('leather', () => {
    expect(missing(BEASTS.flatMap((b) => b.skins.map(([leather]) => leather)), Object.keys(LEATHER))).toEqual([])
  })
})

describe('catch reports', () => {
  test('are for fish and containers of the app', () => {
    expect(missing(Object.keys(FISH_REPORTS), ids(FISH))).toEqual([])
    expect(missing(Object.keys(CONTAINER_REPORTS), ids(CONTAINERS))).toEqual([])
  })
  test('are in zones with fishing', () => {
    const reported = [...Object.values(FISH_REPORTS), ...Object.values(CONTAINER_REPORTS)].flatMap((r) => Object.keys(r))
    expect(missing(reported, ids(ZONES.filter((z) => z.fishing)))).toEqual([])
  })
  test('never count more of an item than was caught in all', () => {
    const reports = [...Object.values(FISH_REPORTS), ...Object.values(CONTAINER_REPORTS)].flatMap((r) => Object.values(r))
    expect(reports.filter(([catches, total]) => catches <= 0 || catches > total)).toEqual([])
  })
})

describe('maps', () => {
  test('each zone of a continent can be clicked', () => {
    expect(missing(continentZones, Object.keys(ZONE_POS))).toEqual([])
    expect(missing(continentZones, Object.keys(ZONE_SHAPES))).toEqual([])
    expect(missing(continentZones, Object.keys(ZONE_GLOWS))).toEqual([])
  })
  test('each zone has its own, in both languages', () => {
    const images = Object.keys(import.meta.glob('/public/maps/zones/*/*.webp')).map((path) => path.replace('/public/maps/zones/', ''))
    expect(missing(Object.values(MAP_IDS).flatMap((id) => [`en/${id}.webp`, `fr/${id}.webp`]), images)).toEqual([])
  })
  test.each([
    ['ore', ORES, ORE_PLACES],
    ['herb', HERBS, HERB_PLACES],
  ])('each %s has places in its zones, on the map', (_, nodes, all) => {
    for (const n of nodes)
      for (const [zone, [total, seen, worth]] of Object.entries(n.zones)) {
        const places = all[n.id]?.[zone]
        const counts = places?.map((p) => p.length / 4)
        expect(counts, `${n.name} in ${zone}`).toEqual([total - seen, seen])
        expect(worth, `${n.name} in ${zone}`).toBeLessThanOrEqual(total)
        for (const d of places.join('').match(/../g) ?? []) expect(parseInt(d, 36), `${n.name} in ${zone}`).toBeLessThanOrEqual(1000)
      }
  })
  test('each beast has places in its zones, on the map', () => {
    for (const b of BEASTS)
      for (const [zone, counts] of Object.entries(b.zones)) {
        const places = PLACES[b.id]?.[zone]
        expect(places?.map((p) => p.length / 4), `${b.name} in ${zone}`).toEqual(counts)
        for (const n of places.join('').match(/../g) ?? []) expect(parseInt(n, 36), `${b.name} in ${zone}`).toBeLessThanOrEqual(1000)
      }
  })
})

test('every icon is there for ores, herbs and what they give', () => {
  const items = [...Object.values(GATHERED), ...[...ORES, ...HERBS].map((n) => n.item)]
  expect(missing(items, Object.keys(WOWHEAD))).toEqual([])
})

describe('French', () => {
  test('zone names', () => {
    expect(missing(zones, Object.keys(ZONE_NAMES_FR))).toEqual([])
  })
  test('item names', () => {
    const items = [
      ...FISH.map((f) => f.name),
      ...CONTAINERS.flatMap((c) => [c.name, ...c.contents]),
      ...POOLS.flatMap((p) => p.loot),
      ...Object.values(LEATHER),
      ...Object.values(GATHERED),
      ...[...ORES, ...HERBS].map((n) => n.item),
    ]
    // One item, or else a group of them, whose name is translated by hand.
    const untranslated = items.filter((name) => (WOWHEAD[name] ? !ITEM_NAMES_FR[WOWHEAD[name][0]] : itemName(name, 'fr') === name))
    expect(untranslated).toEqual([])
  })
  test('notes and other names', () => {
    const noted = (of: { id: string; note?: string }[]) => ids(of.filter((x) => x.note))
    expect(missing(noted(FISH), Object.keys(FISH_NOTES_FR))).toEqual([])
    expect(missing(noted(CONTAINERS), Object.keys(CONTAINER_NOTES_FR))).toEqual([])
    expect(missing(noted(POOLS), Object.keys(POOL_NOTES_FR))).toEqual([])
    expect(missing(noted(ZONES), Object.keys(ZONE_NOTES_FR))).toEqual([])
    expect(missing(ids(ZONES.filter((z) => z.fishing?.note)), Object.keys(FISHING_NOTES_FR))).toEqual([])
    expect(missing(ids(POOLS), Object.keys(POOL_NAMES_FR))).toEqual([])
    expect(missing(CONTAINERS.map((c) => c.kind), Object.keys(CONTAINER_KINDS_FR))).toEqual([])
  })
})
