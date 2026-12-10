import type { GatherNode } from '../../data/types'
import type { Source } from './catalog'

/** Ore veins or herbs, as sources. */
export const nodeSources = (nodes: GatherNode[]): Source[] =>
  nodes.map(({ zones, ...node }) => ({
    ...node,
    zones: Object.fromEntries(Object.entries(zones).map(([id, [places, seen, worth]]) => [id, { places, seen: seen > 0, worth }])),
  }))

/** What a set of sources can give, out of all items. */
export function itemsOf(sources: Source[], items: Record<number, string>): Record<number, string> {
  const given = new Set(sources.flatMap((s) => s.gives.map(([id]) => id)))
  return Object.fromEntries(Object.entries(items).filter(([id]) => given.has(Number(id))))
}
