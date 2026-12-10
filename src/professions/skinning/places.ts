import { PLACES } from '../../data/skinningPlaces'

// Size of the zone map images.
export const MAP_WIDTH = 1002
export const MAP_HEIGHT = 668

/** A place a beast is known at, in percent of its zone's map. */
export interface Place {
  x: number
  y: number
  /** Seen there in WoW Forever; otherwise it is only known from Classic. */
  seen: boolean
}

const decode = (text: string, seen: boolean): Place[] =>
  (text.match(/.{4}/g) ?? []).map((p) => ({ x: parseInt(p.slice(0, 2), 36) / 10, y: parseInt(p.slice(2), 36) / 10, seen }))

const NEAR = 1.5 // a Classic place this close to one seen in Forever is the same one

/** Where a beast is in a zone. */
export function placesIn(beastId: number, zoneId: string): Place[] {
  const [classicText, seenText] = PLACES[beastId]?.[zoneId] ?? ['', '']
  const seen = decode(seenText, true)
  const classic = decode(classicText, false).filter((c) => !seen.some((s) => Math.hypot(c.x - s.x, c.y - s.y) < NEAR))
  return [...classic, ...seen]
}
