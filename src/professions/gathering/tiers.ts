/** Without a skill entered, a zone's colour is the skill needed for half of what it has. */
export const SKILL_TIERS = [1, 50, 100, 150, 200, 250]

/** With a skill entered, it is how good the zone is next to the best one. */
export const WORTH_TIERS = [
  { id: 'some', from: 0, tier: 0 },
  { id: 'good', from: 0.33, tier: 2 },
  { id: 'best', from: 0.66, tier: 4 },
] as const
