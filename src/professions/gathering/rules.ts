// How gathering skills work. WoW Forever keeps Classic's rules, the same for skinning, mining and
// herbalism. Where a colour changes, and how often each colour gives a point, come from Classic
// server emulators and players' tests, so they are estimates.

export const MAX_SKILL = 300

/** How hard something is at some skill: red cannot be gathered, grey gives no points any more. */
export type Colour = 'red' | 'orange' | 'yellow' | 'green' | 'grey'

/** The colours that give points, in the order something goes through them. */
export const USEFUL: Colour[] = ['orange', 'yellow', 'green']

/** How likely each colour is to give a point, next to orange. */
const CHANCE: Record<Colour, number> = { red: 0, orange: 1, yellow: 0.75, green: 0.25, grey: 0 }

/** The skills at which what needs some skill can be gathered and then changes colour. */
export function steps(needed: number) {
  const base = needed === 1 ? 0 : needed
  return { orange: needed, yellow: base + 25, green: base + 50, grey: base + 100 }
}

/** The colours that give points: each one's first skill, and the next one's. */
export function bandsOf(needed: number): [colour: Colour, from: number, to: number][] {
  const s = steps(needed)
  return [
    ['orange', s.orange, s.yellow],
    ['yellow', s.yellow, s.green],
    ['green', s.green, s.grey],
  ]
}

export function colourAt(needed: number, skill: number): Colour {
  const s = steps(needed)
  return skill < s.orange ? 'red' : skill < s.yellow ? 'orange' : skill < s.green ? 'yellow' : skill < s.grey ? 'green' : 'grey'
}

export const chanceAt = (needed: number, skill: number) => CHANCE[colourAt(needed, skill)]

/** The player's skill if it still has points to gain, as the ranking uses it. */
export const levelingSkill = (skill: number | null) => (skill !== null && skill < MAX_SKILL ? Math.max(1, skill) : null)
