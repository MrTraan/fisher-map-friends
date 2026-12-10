import { describe, expect, test } from 'vitest'
import { list, parseSavedVariables } from './lua'

describe('parseSavedVariables', () => {
  test('reads every kind of value', () => {
    const file = `
      -- a comment
      Text = "Vallée de \\"Strangleronce\\"\\n"
      Numbers = { -1.5, 2e3, .5, }
      Yes = true
    `
    expect(parseSavedVariables(file)).toEqual({
      Text: 'Vallée de "Strangleronce"\n',
      Numbers: { 1: -1.5, 2: 2000, 3: 0.5 },
      Yes: true,
    })
  })

  test('reads tables in each way the game writes them', () => {
    expect(parseSavedVariables('A = { ["key"] = 1, [7] = 2, name = 3, { nested = nil } -- [1]\n}')).toEqual({
      A: { key: 1, 7: 2, name: 3, 1: { nested: null } },
    })
  })

  test('refuses a file cut off anywhere, rather than reading on forever', () => {
    const file = 'A = { ["entries"] = { { ["zone"] = "Ashen\\"vale", ["x"] = 0.5, ["ok"] = true } } }'
    for (let length = 1; length < file.length; length++)
      expect(() => parseSavedVariables(file.slice(0, length)), file.slice(0, length)).toThrow()
  })

  test('refuses what is not Lua', () => {
    expect(() => parseSavedVariables('{"json": true}')).toThrow()
    expect(() => parseSavedVariables('<!doctype html>')).toThrow()
  })
})

test('list puts entries in number order', () => {
  expect(list({ 10: { n: 10 }, 2: { n: 2 }, 1: { n: 1 } })).toEqual([{ n: 1 }, { n: 2 }, { n: 10 }])
  expect(list(undefined)).toEqual([])
})
