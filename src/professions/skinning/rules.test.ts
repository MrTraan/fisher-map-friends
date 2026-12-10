import { expect, test } from 'vitest'
import type { Beast } from '../../data/types'
import { chanceAt, colourAt, levelForSkill, levelingSkill, orangePerPoint, steps } from './rules'

const beast = (lowest: number, highest = lowest): Beast => ({ id: 1, name: 'Beast', levels: [lowest, highest], skins: [], zones: {} })

test('the skill a beast needs', () => {
  expect([1, 10, 11, 20, 21, 60].map((level) => steps(beast(level)).orange)).toEqual([1, 1, 10, 100, 105, 300])
  expect(steps(beast(15, 20)).orange).toBe(100) // whichever of its levels you meet
})

test('a beast can be skinned at the skill that its level needs', () => {
  for (let skill = 1; skill <= 300; skill++) {
    const level = levelForSkill(skill)
    expect(steps(beast(level)).orange, `level ${level} at ${skill}`).toBeLessThanOrEqual(skill)
    expect(steps(beast(level + 1)).orange, `level ${level + 1} at ${skill}`).toBeGreaterThan(skill)
  }
})

test('a beast changes colour as skill goes up', () => {
  const colours = (b: Beast, ...skills: number[]) => skills.map((s) => colourAt(b, s))
  expect(colours(beast(20), 99, 100, 124, 125, 149, 150, 199, 200)).toEqual([
    'red', 'orange', 'orange', 'yellow', 'yellow', 'green', 'green', 'grey',
  ])
  expect(colours(beast(5), 1, 24, 25, 50, 100)).toEqual(['orange', 'orange', 'yellow', 'green', 'grey'])
})

test('only beasts that give points are worth anything', () => {
  expect([99, 100, 125, 150, 200].map((skill) => chanceAt(beast(20), skill) > 0)).toEqual([false, true, true, true, false])
})

test('the skill used to rank zones', () => {
  expect([null, 0, 120, 299, 300, 999].map(levelingSkill)).toEqual([null, 1, 120, 299, null, null])
})

test('points take longer as skill goes up', () => {
  expect([1, 74, 75, 150, 225, 300].map(orangePerPoint)).toEqual([1, 1, 2, 4, 8, 8])
})
