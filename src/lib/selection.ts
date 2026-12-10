import type { Zone } from '../data/types'
import { ZONES } from '../data/zones'

/** What the side panel shows. A zone can be picked in every profession, the rest in one. */
export type Selection =
  | { type: 'zone'; id: string }
  | { type: 'fish'; id: string }
  | { type: 'container'; id: string }
  | { type: 'loot'; name: string }
  /** With a zone, the beast as found there. */
  | { type: 'beast'; id: number; zone?: string }

export const zoneById = new Map<string, Zone>(ZONES.map((z) => [z.id, z]))
