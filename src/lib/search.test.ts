import { expect, test } from 'vitest'
import { rank, type SearchEntry } from './search'

const entry = (label: string, more: Partial<SearchEntry> = {}): SearchEntry => ({
  label,
  english: label,
  kind: 'fish',
  selection: { type: 'loot', name: label },
  ...more,
})
const find = (entries: SearchEntry[], query: string) => rank(entries, query, 'en').map((e) => e.label)

test('names that start with the query come first, then words that do', () => {
  expect(find([entry('Rathen'), entry('Old Hen'), entry('Hen')], 'hen')).toEqual(['Hen', 'Old Hen', 'Rathen'])
})

test('every word has to match, in any order', () => {
  expect(find([entry('Raw Redgill'), entry('Raw Trout')], 'redgill raw')).toEqual(['Raw Redgill'])
})

test('accents, capitals and punctuation do not matter', () => {
  const entries = [entry('Désolace'), entry("Cratère d'Un'Goro")]
  expect(find(entries, 'DESOLACE')).toEqual(['Désolace'])
  expect(find(entries, 'ungoro')).toEqual(["Cratère d'Un'Goro"])
})

test('English names are found too', () => {
  expect(find([entry('Orneval', { english: 'Ashenvale' })], 'ashen')).toEqual(['Orneval'])
})

test('on a tie, entries marked first win', () => {
  expect(find([entry('Raw Alpha'), entry('Raw Beta', { first: true })], 'raw')).toEqual(['Raw Beta', 'Raw Alpha'])
})

test('an empty query finds nothing, and a long list is cut', () => {
  const many = Array.from({ length: 30 }, (_, i) => entry(`Fish ${i}`))
  expect(find(many, '  ')).toEqual([])
  expect(find(many, 'fish')).toHaveLength(12)
})
