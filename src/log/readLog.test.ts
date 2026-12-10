import { expect, test } from 'vitest'
import { readLog } from './readLog'

const log = (...entries: string[]) => `FishLogDB = { ["entries"] = { ${entries.map((e) => `{ ${e} },`).join('\n')} } }`

test('reads a catch', () => {
  const file = log(
    `["kind"] = "catch", ["time"] = 100, ["mapID"] = 1440, ["zone"] = "Orneval", ["x"] = 0.25, ["y"] = 0.5,
     ["character"] = "Somebody", ["items"] = { { ["id"] = 6358, ["name"] = "Oily Blackmouth", ["count"] = 2 }, { ["id"] = 6359 } }`,
  )
  // Nothing else: the character's name must not be kept.
  expect(readLog(file)).toEqual([
    {
      kind: 'catch',
      time: 100,
      zone: 'ashenvale',
      x: 0.25,
      y: 0.5,
      items: [
        { id: 6358, name: 'Oily Blackmouth', count: 2 },
        { id: 6359, name: '6359', count: 1 },
      ],
    },
  ])
})

test('reads a skinned beast', () => {
  const [entry] = readLog(log('["kind"] = "skin", ["time"] = 1, ["mapID"] = 1440, ["npcID"] = 3816, ["creature"] = "Wild Buck"'))
  expect(entry).toMatchObject({ kind: 'skin', zone: 'ashenvale', npc: 3816, creature: 'Wild Buck', items: [] })
})

test('reads ore and herbs', () => {
  const entries = readLog(
    log(
      '["kind"] = "mine", ["time"] = 1, ["mapID"] = 1440, ["objectID"] = 2055, ["object"] = "Copper Vein"',
      '["kind"] = "herb", ["time"] = 2, ["mapID"] = 1440, ["objectID"] = 999999, ["object"] = "New Herb"',
    ),
  )
  expect(entries).toMatchObject([
    { kind: 'mine', node: 1731, nodeName: 'Copper Vein' }, // another id for the same vein
    { kind: 'herb', node: 999999, nodeName: 'New Herb' },
  ])
})

test('finds the zone by its name, in either language, when its map was not showing', () => {
  const entries = readLog(
    log(
      '["kind"] = "catch", ["time"] = 1, ["mapID"] = 99999, ["zone"] = "Ashenvale", ["x"] = 0.1, ["y"] = 0.1',
      '["kind"] = "catch", ["time"] = 2, ["zone"] = "Orneval"',
      '["kind"] = "catch", ["time"] = 3, ["zone"] = "Somewhere new"',
      '["kind"] = "catch", ["time"] = 4, ["mapID"] = 1453, ["zone"] = "Hurlevent"',
    ),
  )
  expect(entries.map((e) => e.zone)).toEqual(['ashenvale', 'ashenvale', 'Somewhere new', 'stormwind'])
  expect(entries[0].x).toBeUndefined() // it is a place on some other map
})

test('sorts by time and leaves out misses', () => {
  const file = log('["kind"] = "catch", ["time"] = 2', '["kind"] = "missed", ["time"] = 1', '["kind"] = "skin", ["time"] = 1')
  expect(readLog(file).map((e) => e.kind)).toEqual(['skin', 'catch'])
})

test('tells an empty log from a file that is not one', () => {
  expect(readLog('FishLogDB = { }')).toEqual([])
  expect(() => readLog('OtherAddonDB = { }')).toThrow()
  expect(() => readLog('')).toThrow()
})
