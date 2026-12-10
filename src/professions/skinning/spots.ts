// Finds where in a zone to level skinning: the circles with the most beasts that give points.

import { MAP_HEIGHT, MAP_WIDTH } from '../../data/mapArt'
import type { Beast } from '../../data/types'
import { beastsIn } from './catalog'
import { placesIn } from './places'
import { chanceAt, colourAt, type Colour } from './rules'

export const SPOT_RADIUS = 45 // on the zone's map image
const MOST = 3 // spots in a zone
const MIN_PLACES = 5 // fewer than this is not worth a circle
const MIN_SHARE = 0.5 // nor is a spot with less than this share of the best one's worth

export interface Spot {
  /** Its middle, on the zone's map image. */
  x: number
  y: number
  /** How many places in it have beasts of each colour. */
  colours: Record<Colour, number>
  /** The beasts there, the one that should give the most points first. */
  beasts: Beast[]
}

interface Point {
  x: number
  y: number
  beast: Beast
  worth: number
}

const worthOf = (points: Point[]) => points.reduce((sum, p) => sum + p.worth, 0)

/** The best spots of a zone at some skill, best first. Elite beasts don't count: they take a group. */
export function bestSpots(zoneId: string, skill: number): Spot[] {
  let points = beastsIn(zoneId).flatMap((beast): Point[] => {
    const worth = beast.elite ? 0 : chanceAt(beast, skill)
    if (worth === 0) return []
    return placesIn(beast.id, zoneId).map((p) => ({ x: (p.x / 100) * MAP_WIDTH, y: (p.y / 100) * MAP_HEIGHT, beast, worth }))
  })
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
    if (inside.length < MIN_PLACES || worthOf(inside) < bestWorth * MIN_SHARE) break
    const mean = (of: (p: Point) => number) => inside.reduce((sum, p) => sum + of(p) * p.worth, 0) / worthOf(inside)
    const centre = { x: mean((p) => p.x), y: mean((p) => p.y) }
    const apart = spots.every((s) => Math.hypot(s.x - centre.x, s.y - centre.y) >= 2 * SPOT_RADIUS)
    if (apart && worthOf(around(centre)) >= worthOf(inside)) [middle, inside] = [centre, around(centre)]

    const colours: Spot['colours'] = { red: 0, orange: 0, yellow: 0, green: 0, grey: 0 }
    const worths = new Map<Beast, number>()
    for (const p of inside) {
      colours[colourAt(p.beast, skill)]++
      worths.set(p.beast, (worths.get(p.beast) ?? 0) + p.worth)
    }
    spots.push({ x: middle.x, y: middle.y, colours, beasts: [...worths].sort((a, b) => b[1] - a[1]).map(([b]) => b) })
    bestWorth ||= worthOf(inside)
    points = points.filter((p) => !inside.includes(p))
  }
  return spots
}
