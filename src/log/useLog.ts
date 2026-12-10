import { useState } from 'react'
import { forget as forgetSaved, load, save } from '../lib/saved'
import { readLog, type LogEntry } from './readLog'

const KEY = 'fishlog-1' // the number changes when what is saved does

function loadLog(): LogEntry[] | null {
  try {
    const saved: unknown = JSON.parse(load(KEY) ?? 'null')
    return Array.isArray(saved) ? (saved as LogEntry[]) : null
  } catch {
    return null
  }
}

/** The player's own log. It is read in the browser and kept there; it is never sent anywhere. */
export function useLog() {
  const [log, setLog] = useState(loadLog)
  const [problem, setProblem] = useState<'unreadable' | 'empty' | null>(null)
  const open = async (file: File) => {
    try {
      const entries = readLog(await file.text())
      if (entries.length === 0) return setProblem('empty')
      setLog(entries)
      save(KEY, JSON.stringify(entries))
      setProblem(null)
    } catch {
      setProblem('unreadable')
    }
  }
  const forget = () => {
    setLog(null)
    setProblem(null)
    forgetSaved(KEY)
  }
  return { log, problem, open, forget }
}
