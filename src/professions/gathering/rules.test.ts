import { expect, test } from 'vitest'
import { chanceAt, colourAt, levelingSkill } from './rules'

test('what needs some skill changes colour as skill goes up', () => {
  const colours = (needed: number, ...skills: number[]) => skills.map((s) => colourAt(needed, s))
  expect(colours(100, 99, 100, 124, 125, 149, 150, 199, 200)).toEqual([
    'red', 'orange', 'orange', 'yellow', 'yellow', 'green', 'green', 'grey',
  ])
  expect(colours(1, 1, 24, 25, 50, 100)).toEqual(['orange', 'orange', 'yellow', 'green', 'grey'])
})

test('only what gives points is worth anything', () => {
  expect([99, 100, 125, 150, 200].map((skill) => chanceAt(100, skill) > 0)).toEqual([false, true, true, true, false])
})

test('the skill used to rank zones', () => {
  expect([null, 0, 120, 299, 300, 999].map(levelingSkill)).toEqual([null, 1, 120, 299, null, null])
})
