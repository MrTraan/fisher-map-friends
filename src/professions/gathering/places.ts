import { MAP_HEIGHT, MAP_WIDTH } from '../../data/mapArt'
import type { PlacesById } from '../../data/types'
import type { Source } from './catalog'

/** A place on a zone's map, and what is known there: several kinds of ore can come up at the same one. */
export interface Place {
  /** On the zone's map image. */
  x: number
  y: number
  found: {
    source: Source
    /** Seen there in WoW Forever; otherwise it is only known from Classic. */
    seen: boolean
  }[]
}

/** Places in text, as percents of the map. */
export const decode = (text: string) =>
  (text.match(/.{4}/g) ?? []).map((p) => ({ x: parseInt(p.slice(0, 2), 36) / 10, y: parseInt(p.slice(2), 36) / 10 }))

/** Where in a zone each of some sources is. A Classic place closer than `same` to one seen in Forever is left out. */
export function placesIn(placesById: PlacesById, sources: Source[], zoneId: string, same: number): Place[] {
  const places: Place[] = []
  for (const source of sources) {
    const [classicText, seenText] = placesById[source.id]?.[zoneId] ?? ['', '']
    const seen = decode(seenText)
    const classic = decode(classicText).filter((c) => !seen.some((s) => Math.hypot(c.x - s.x, c.y - s.y) < same))
    for (const p of [...classic, ...seen])
      places.push({ x: (p.x / 100) * MAP_WIDTH, y: (p.y / 100) * MAP_HEIGHT, found: [{ source, seen: seen.includes(p) }] })
  }
  return places
}

/** The same, with what is at exactly the same place put together. */
export function merge(places: Place[]): Place[] {
  const merged = new Map<string, Place>()
  for (const p of places) {
    const at = `${p.x} ${p.y}`
    merged.set(at, { ...p, found: [...(merged.get(at)?.found ?? []), ...p.found] })
  }
  return [...merged.values()]
}
