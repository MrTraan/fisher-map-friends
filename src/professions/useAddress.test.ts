import { describe, expect, test } from 'vitest'
import type { Selection } from '../lib/selection'
import type { TabId } from './types'
import { addressOf, parse } from './useAddress'

describe('an address brings back what it was made from', () => {
  const visits: [TabId, Selection | null][] = [
    ['fishing', null],
    ['fishing', { type: 'zone', id: 'stv' }],
    ['fishing', { type: 'fish', id: 'blackmouth' }],
    ['fishing', { type: 'container', id: 'mithril-bound-trunk' }],
    ['fishing', { type: 'loot', name: 'Recipes (item level 11-31)' }],
    ['skinning', { type: 'zone', id: 'ashenvale' }],
    ['skinning', { type: 'beast', id: 3816 }],
    ['skinning', { type: 'beast', id: 3816, zone: 'ashenvale' }],
    ['skinning', { type: 'loot', name: 'Light Leather' }],
    ['mining', { type: 'node', id: 1731 }],
    ['mining', { type: 'node', id: 1731, zone: 'durotar' }],
    ['mining', { type: 'loot', name: 'Copper Ore' }],
    ['herbalism', { type: 'node', id: 1618 }],
    ['log', null],
    ['log', { type: 'zone', id: 'ashenvale' }],
  ]
  test.each(visits)('%s %o', (tab, selection) => {
    expect(parse(addressOf(tab, selection))).toEqual({ tab, selection })
  })
})

test('addresses that people may have saved keep working', () => {
  expect(parse('')).toEqual({ tab: 'fishing', selection: null })
  expect(parse('#skinning/beast/3816/ashenvale')).toEqual({ tab: 'skinning', selection: { type: 'beast', id: 3816, zone: 'ashenvale' } })
  expect(parse('#log/zone/stv')).toEqual({ tab: 'log', selection: { type: 'zone', id: 'stv' } })
})

test.each([
  ['#nowhere/zone/stv', 'fishing'],
  ['#fishing/zone/atlantis', 'fishing'],
  ['#fishing/beast/3816', 'fishing'], // of another tab
  ['#fishing/constructor/x', 'fishing'],
  ['#skinning/beast/wolf', 'skinning'],
  ['#skinning/beast/3816/stormwind', 'skinning'], // not a zone it lives in
  ['#mining/node/1618', 'mining'], // an herb
  ['#mining/beast/1731', 'mining'],
  ['#skinning/node/1731', 'skinning'],
  ['#log/fish/blackmouth', 'log'],
  ['#%E0%A4%A', 'fishing'], // not valid at all
])('%s is ignored', (address, tab) => {
  expect(parse(address)).toEqual({ tab, selection: null })
})
