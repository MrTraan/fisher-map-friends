// Finds where in a zone to level: the circles with the most of what gives points.

import type { Source } from './catalog'
import type { Place } from './places'
import { chanceAt, colourAt, type Colour } from './rules'

export const SPOT_RADIUS = 45 // on the zone's map image
const MOST = 3 // spots in a zone
const MIN_SHARE = 0.5 // a spot with less than this share of the best one's worth is not worth a circle

export interface Spot {
  /** Its middle, on the zone's map image. */
  x: number
  y: number
  /** How many places in it have something of each colour. */
  colours: Record<Colour, number>
  /** What is there, what should give the most points first. */
  sources: Source[]
}

interface Point extends Place {
  /** The chance that what is there gives a point. */
  worth: number
}

const worthOf = (points: Point[]) => points.reduce((sum, p) => sum + p.worth, 0)

/** The best spots among places at some skill, best first. Elite beasts don't count: they take a group. */
export function bestSpots(places: Place[], skill: number, minPlaces: number): Spot[] {
  const chance = (s: Source) => (s.elite ? 0 : chanceAt(s.skill, skill))
  let points = places
    .map((p): Point => ({ ...p, worth: p.found.reduce((sum, f) => sum + chance(f.source), 0) / p.found.length }))
    .filter((p) => p.worth > 0)
  const around = (c: { x: number; y: number }) => points.filter((p) => Math.hypot(p.x - c.x, p.y - c.y) <= SPOT_RADIUS)

  const spots: Spot[] = []
  let bestWorth = 0
  while (spots.length < MOST && points.length > 0) {
    // The best circle around any point, then moved to the middle of what is in it if that loses nothing.
    let middle: { x: number; y: number } = points[0]
    let inside: Point[] = []
    for (const p of points) {
      if (spots.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 2 * SPOT_RADIUS)) continue // would overlap
      const near = around(p)
      if (worthOf(near) > worthOf(inside)) [middle, inside] = [p, near]
    }
    if (inside.length < minPlaces || worthOf(inside) < bestWorth * MIN_SHARE) break
    const mean = (of: (p: Point) => number) => inside.reduce((sum, p) => sum + of(p) * p.worth, 0) / worthOf(inside)
    const centre = { x: mean((p) => p.x), y: mean((p) => p.y) }
    const apart = spots.every((s) => Math.hypot(s.x - centre.x, s.y - centre.y) >= 2 * SPOT_RADIUS)
    if (apart && worthOf(around(centre)) >= worthOf(inside)) [middle, inside] = [centre, around(centre)]

    const colours: Spot['colours'] = { red: 0, orange: 0, yellow: 0, green: 0, grey: 0 }
    const worths = new Map<Source, number>()
    for (const p of inside) {
      const useful = p.found.map((f) => f.source).filter((s) => chance(s) > 0).sort((a, b) => chance(b) - chance(a))
      colours[colourAt(useful[0].skill, skill)]++
      for (const s of useful) worths.set(s, (worths.get(s) ?? 0) + chance(s) / p.found.length)
    }
    spots.push({ x: middle.x, y: middle.y, colours, sources: [...worths].sort((a, b) => b[1] - a[1]).map(([s]) => s) })
    bestWorth ||= worthOf(inside)
    points = points.filter((p) => !inside.includes(p))
  }
  return spots
}
