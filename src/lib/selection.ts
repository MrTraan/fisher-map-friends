import type { Zone } from '../data/types'
import { ZONES } from '../data/zones'

/** Something to gather: a beast, or an ore vein or herb. */
export type SourceType = 'beast' | 'node'

/** What the side panel shows. A zone can be picked in every profession, the rest in some. */
export type Selection =
  | { type: 'zone'; id: string }
  | { type: 'fish'; id: string }
  | { type: 'container'; id: string }
  | { type: 'loot'; name: string }
  /** With a zone, as found there. */
  | { type: SourceType; id: number; zone?: string }

export const isSource = (sel: Selection | null) => (sel?.type === 'beast' || sel?.type === 'node' ? sel : null)

export const zoneById = new Map<string, Zone>(ZONES.map((z) => [z.id, z]))
