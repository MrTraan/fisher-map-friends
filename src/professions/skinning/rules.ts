// What is particular to skinning: the skill needed goes by the beast's level. That is in every guide;
// how many beasts a point takes is an estimate, from the same sources as in ../gathering/rules.ts.

/** The skill needed to skin a creature of some level. */
export const skillForLevel = (level: number) => (level <= 10 ? 1 : level <= 20 ? (level - 10) * 10 : level * 5)

/** The highest level that can be skinned with some skill. */
export const levelForSkill = (skill: number) => Math.floor(skill < 100 ? 10 + skill / 10 : skill / 5)

/** About how many orange beasts it takes to gain a point. */
export const orangePerPoint = (skill: number) => 2 ** Math.min(3, Math.floor(skill / 75))
