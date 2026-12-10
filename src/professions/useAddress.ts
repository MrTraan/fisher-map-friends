// The open tab and what is picked in it live in the page's address, so that they can be linked
// to and gone back from: #skinning, #skinning/zone/ashenvale, #skinning/beast/3816/ashenvale.

import { useCallback, useEffect, useState } from 'react'
import { PROFESSIONS } from '.'
import { isSource, zoneById, type Selection } from '../lib/selection'
import type { Profession, ProfessionId, TabId } from './types'

const professionById = new Map<TabId, Profession>(PROFESSIONS.map((p) => [p.id, p]))

export function addressOf(tab: TabId, sel: Selection | null): string {
  const parts: string[] = [tab]
  if (sel) parts.push(sel.type, String(sel.type === 'loot' ? sel.name : sel.id))
  const zone = isSource(sel)?.zone
  if (zone) parts.push(zone)
  return `#${parts.map(encodeURIComponent).join('/')}`
}

function selectionFrom(type: string | undefined, id: string | undefined, zone: string | undefined): Selection | null {
  if (!id) return null
  switch (type) {
    case 'zone':
    case 'fish':
    case 'container':
      return { type, id }
    case 'loot':
      return { type, name: id }
    case 'beast':
    case 'node':
      return { type, id: Number(id), zone: zone || undefined }
    default:
      return null
  }
}

/** What an address points at. Whatever it names that the app doesn't know is ignored. */
export function parse(hash: string): { tab: TabId; selection: Selection | null } {
  let parts: string[] = []
  try {
    parts = hash.slice(1).split('/').map(decodeURIComponent)
  } catch {
    // Not an address of the app's making.
  }
  const [tab, type, id, zone] = parts
  const selection = selectionFrom(type, id, zone)
  if (tab === 'log') return { tab, selection: selection?.type === 'zone' && zoneById.has(selection.id) ? selection : null }
  const profession = professionById.get(tab as ProfessionId)
  if (!profession) return { tab: PROFESSIONS[0].id, selection: null }
  return { tab: profession.id, selection: selection && profession.knows(selection) ? selection : null }
}

interface Visit {
  tab: TabId
  /** Each tab keeps its own selection. */
  selections: Partial<Record<TabId, Selection | null>>
}

function visit(selections: Visit['selections']): Visit {
  const { tab, selection } = parse(window.location.hash)
  return { tab, selections: { ...selections, [tab]: selection } }
}

/** The open tab, what is picked in it, and the address of each tab as it was left. */
export function useAddress() {
  const [{ tab, selections }, setVisit] = useState(() => visit({}))
  useEffect(() => {
    const onHash = () => setVisit((last) => visit(last.selections))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const setSelection = useCallback(
    (sel: Selection | null) => {
      window.location.hash = addressOf(tab, sel)
    },
    [tab],
  )
  const tabAddress = (id: TabId) => addressOf(id, selections[id] ?? null)
  /** Unset in the log's tab. */
  const profession = professionById.get(tab)
  return { tab, profession, selection: selections[tab] ?? null, setSelection, tabAddress }
}
