import type { Zone } from '../data/types'
import { ZONES } from '../data/zones'

/** What the side panel shows. A zone can be picked in every profession, the rest in one. */
export type Selection =
  | { type: 'zone'; id: string }
  | { type: 'fish'; id: string }
  | { type: 'container'; id: string }
  | { type: 'loot'; name: string }
  | { type: 'beast'; id: number }

export const zoneById = new Map<string, Zone>(ZONES.map((z) => [z.id, z]))
