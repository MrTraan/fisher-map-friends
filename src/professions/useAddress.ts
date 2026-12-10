// The open tab and what is picked in it live in the page's address, so that they can be linked
// to and gone back from: #skinning, #skinning/zone/ashenvale, #skinning/beast/3816/ashenvale.

import { useCallback, useEffect, useState } from 'react'
import { PROFESSIONS } from '.'
import type { Selection } from '../lib/selection'
import type { Profession, ProfessionId } from './types'

export function addressOf(tab: ProfessionId, sel: Selection | null): string {
  const parts: string[] = [tab]
  if (sel) parts.push(sel.type, String(sel.type === 'loot' ? sel.name : sel.id))
  if (sel?.type === 'beast' && sel.zone) parts.push(sel.zone)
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
      return { type, id: Number(id), zone: zone || undefined }
    default:
      return null
  }
}

/** What an address points at. Whatever it names that the app doesn't know is ignored. */
function parse(hash: string): { profession: Profession; selection: Selection | null } {
  let parts: string[] = []
  try {
    parts = hash.slice(1).split('/').map(decodeURIComponent)
  } catch {
    // Not an address of the app's making.
  }
  const [tab, type, id, zone] = parts
  const profession = PROFESSIONS.find((p) => p.id === tab)
  if (!profession) return { profession: PROFESSIONS[0], selection: null }
  const selection = selectionFrom(type, id, zone)
  return { profession, selection: selection && profession.knows(selection) ? selection : null }
}

interface Visit {
  profession: Profession
  /** Each tab keeps its own selection. */
  selections: Partial<Record<ProfessionId, Selection | null>>
}

function visit(selections: Visit['selections']): Visit {
  const { profession, selection } = parse(window.location.hash)
  return { profession, selections: { ...selections, [profession.id]: selection } }
}

/** The open tab, what is picked in it, and the address of each tab as it was left. */
export function useAddress() {
  const [{ profession, selections }, setVisit] = useState(() => visit({}))
  useEffect(() => {
    const onHash = () => setVisit((last) => visit(last.selections))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const setSelection = useCallback(
    (sel: Selection | null) => {
      window.location.hash = addressOf(profession.id, sel)
    },
    [profession.id],
  )
  const tabAddress = (tab: ProfessionId) => addressOf(tab, selections[tab] ?? null)
  return { profession, selection: selections[profession.id] ?? null, setSelection, tabAddress }
}
