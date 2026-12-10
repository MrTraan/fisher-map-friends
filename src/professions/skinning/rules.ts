// How skinning skill works. WoW Forever keeps Classic's rules. The skill a beast needs is in
// every guide; where its colour changes, and how often each colour gives a point, come from
// Classic server emulators and players' tests, so they are estimates.

import type { Beast } from '../../data/types'

export const MAX_SKILL = 300

/** A beast's colour at some skill: red cannot be skinned, grey gives no points any more. */
export type Colour = 'red' | 'orange' | 'yellow' | 'green' | 'grey'

/** The colours that give points, in the order a beast goes through them. */
export const USEFUL: Colour[] = ['orange', 'yellow', 'green']

/** How likely a beast is to give a point, next to an orange one. */
const CHANCE: Record<Colour, number> = { red: 0, orange: 1, yellow: 0.75, green: 0.25, grey: 0 }

/** The skill needed to skin a creature of some level. */
const skillForLevel = (level: number) => (level <= 10 ? 1 : level <= 20 ? (level - 10) * 10 : level * 5)

/** The highest level that can be skinned with some skill. */
export const levelForSkill = (skill: number) => Math.floor(skill < 100 ? 10 + skill / 10 : skill / 5)

/** The skills at which a beast can be skinned (at any of its levels) and then changes colour. */
export function steps(beast: Beast) {
  const orange = skillForLevel(beast.levels[1])
  const base = orange === 1 ? 0 : orange
  return { orange, yellow: base + 25, green: base + 50, grey: base + 100 }
}

/** The colours in which a beast gives points: each one's first skill, and the next one's. */
export function bandsOf(beast: Beast): [colour: Colour, from: number, to: number][] {
  const s = steps(beast)
  return [
    ['orange', s.orange, s.yellow],
    ['yellow', s.yellow, s.green],
    ['green', s.green, s.grey],
  ]
}

export function colourAt(beast: Beast, skill: number): Colour {
  const s = steps(beast)
  return skill < s.orange ? 'red' : skill < s.yellow ? 'orange' : skill < s.green ? 'yellow' : skill < s.grey ? 'green' : 'grey'
}

export const chanceAt = (beast: Beast, skill: number) => CHANCE[colourAt(beast, skill)]

/** About how many orange beasts it takes to gain a point. */
export const orangePerPoint = (skill: number) => 2 ** Math.min(3, Math.floor(skill / 75))

/** The player's skill if it still has points to gain, as the ranking uses it. */
export const levelingSkill = (skill: number | null) => (skill !== null && skill < MAX_SKILL ? Math.max(1, skill) : null)
