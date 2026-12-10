// A small reader for the Lua tables the game writes to SavedVariables files.

export type LuaValue = string | number | boolean | null | LuaTable
export interface LuaTable {
  [key: string]: LuaValue
}

/** The variables in a SavedVariables file, by name. */
export function parseSavedVariables(text: string): Record<string, LuaValue> {
  let i = 0
  const skip = () => {
    for (;;) {
      while (i < text.length && /\s/.test(text[i])) i++
      if (text.startsWith('--', i)) while (i < text.length && text[i] !== '\n') i++
      else return
    }
  }
  const expect = (c: string) => {
    skip()
    if (text[i] !== c) throw new Error(`expected "${c}" at character ${i}`)
    i++
  }
  const name = () => {
    const m = /^[A-Za-z_]\w*/.exec(text.slice(i, i + 200))
    if (!m) throw new Error(`unexpected "${text.slice(i, i + 20)}" at character ${i}`)
    i += m[0].length
    return m[0]
  }
  const value = (): LuaValue => {
    skip()
    const c = text[i]
    if (c === '{') return table()
    if (c === '"') {
      let s = ''
      for (i++; text[i] !== '"'; i++) {
        if (i >= text.length) throw new Error('the text at the end is cut off')
        if (text[i] !== '\\') {
          s += text[i]
          continue
        }
        const e = text[++i]
        if (/\d/.test(e)) {
          const digits = /^\d{1,3}/.exec(text.slice(i))![0]
          s += String.fromCharCode(Number(digits))
          i += digits.length - 1
        } else s += e === 'n' ? '\n' : e === 't' ? '\t' : e
      }
      i++
      return s
    }
    const num = /^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(text.slice(i, i + 40))
    if (num) {
      i += num[0].length
      return Number(num[0])
    }
    const word = name()
    if (word === 'true') return true
    if (word === 'false') return false
    if (word === 'nil') return null
    throw new Error(`unexpected "${word}" at character ${i}`)
  }
  const table = (): LuaTable => {
    expect('{')
    const t: LuaTable = {}
    let n = 1
    for (;;) {
      skip()
      if (text[i] === '}') {
        i++
        return t
      }
      if (text[i] === '[') {
        i++
        const key = value()
        expect(']')
        expect('=')
        t[String(key)] = value()
      } else {
        const save = i
        const m = /^[A-Za-z_]\w*\s*=(?!=)/.exec(text.slice(i, i + 200))
        if (m) {
          const key = name()
          expect('=')
          t[key] = value()
        } else {
          i = save
          t[String(n++)] = value()
        }
      }
      skip()
      if (text[i] === ',' || text[i] === ';') i++
    }
  }
  const out: Record<string, LuaValue> = {}
  for (skip(); i < text.length; skip()) {
    const key = name()
    expect('=')
    out[key] = value()
  }
  return out
}

/** The values of a table that is a list, in order. */
export const list = (t: LuaValue | undefined): LuaTable[] =>
  t && typeof t === 'object' ? Object.keys(t).sort((a, b) => Number(a) - Number(b)).map((k) => t[k] as LuaTable) : []
