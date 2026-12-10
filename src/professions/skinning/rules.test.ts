import { expect, test } from 'vitest'
import { levelForSkill, orangePerPoint, skillForLevel } from './rules'

test('the skill a beast needs', () => {
  expect([1, 10, 11, 20, 21, 60].map(skillForLevel)).toEqual([1, 1, 10, 100, 105, 300])
})

test('a beast can be skinned at the skill that its level needs', () => {
  for (let skill = 1; skill <= 300; skill++) {
    const level = levelForSkill(skill)
    expect(skillForLevel(level), `level ${level} at ${skill}`).toBeLessThanOrEqual(skill)
    expect(skillForLevel(level + 1), `level ${level + 1} at ${skill}`).toBeGreaterThan(skill)
  }
})

test('points take longer as skill goes up', () => {
  expect([1, 74, 75, 150, 225, 300].map(orangePerPoint)).toEqual([1, 1, 2, 4, 8, 8])
})
