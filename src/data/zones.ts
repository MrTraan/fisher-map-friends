import type { Zone } from './types'

// Which fish and crates each zone gives comes from src/data/reports.ts, which beasts from
// src/data/skinning.ts. Zones without `fishing` have no known fishing and stay off that map.
// Fishing skill levels are the Classic-era values, which WoW Forever guides also use; no source
// confirms them for Forever yet. Zones new in Forever have estimated skill levels.

const K = 'kalimdor' as const
const E = 'eastern-kingdoms' as const
const O = 'other' as const

export const ZONES: Zone[] = [
  // Kalimdor
  { id: 'teldrassil', name: 'Teldrassil', continent: K, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 25 } },
  { id: 'moonglade', name: 'Moonglade', continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 } },
  { id: 'winterspring', name: 'Winterspring', continent: K, fishing: { minSkill: 330, noGetawaySkill: 425 } },
  { id: 'darkshore', name: 'Darkshore', continent: K, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'felwood', name: 'Felwood', continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 } },
  {
    id: 'azshara', name: 'Azshara', continent: K,
    fishing: {
      minSkill: 205, noGetawaySkill: 300,
      note: 'The Bay of Storms is a harder sub-area (Classic: 330 to cast, 425 for no getaways). Large Raw Mightfish and Darkclaw Lobster come from there.',
    },
  },
  { id: 'ashenvale', name: 'Ashenvale', continent: K, fishing: { minSkill: 55, noGetawaySkill: 150 } },
  {
    id: 'mount-hyjal', name: 'Mount Hyjal', continent: K, fishing: { minSkill: 330, noGetawaySkill: 425, estimated: true },
    isNew: true,
  },
  { id: 'stonetalon', name: 'Stonetalon Mountains', continent: K, fishing: { minSkill: 55, noGetawaySkill: 150 } },
  { id: 'barrens', name: 'The Barrens', continent: K, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'durotar', name: 'Durotar', continent: K, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 25 } },
  { id: 'desolace', name: 'Desolace', continent: K, fishing: { minSkill: 130, noGetawaySkill: 225 } },
  { id: 'mulgore', name: 'Mulgore', continent: K, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 25 } },
  { id: 'dustwallow', name: 'Dustwallow Marsh', continent: K, fishing: { minSkill: 130, noGetawaySkill: 225 } },
  { id: 'feralas', name: 'Feralas', continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 } },
  { id: 'thousand-needles', name: 'Thousand Needles', continent: K, fishing: { minSkill: 130, noGetawaySkill: 225 } },
  { id: 'silithus', name: 'Silithus', continent: K, fishing: { minSkill: 330, noGetawaySkill: 425 } },
  { id: 'ungoro', name: "Un'Goro Crater", continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 } },
  { id: 'tanaris', name: 'Tanaris', continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 } },
  { id: 'shendralas', name: "Shen'dralas", continent: K, fishing: { minSkill: 130, noGetawaySkill: 225, estimated: true }, isNew: true },

  // Eastern Kingdoms
  { id: 'tirisfal', name: 'Tirisfal Glades', continent: E, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 25 } },
  { id: 'western-plaguelands', name: 'Western Plaguelands', continent: E, fishing: { minSkill: 205, noGetawaySkill: 300 } },
  { id: 'eastern-plaguelands', name: 'Eastern Plaguelands', continent: E, fishing: { minSkill: 330, noGetawaySkill: 425 } },
  { id: 'silverpine', name: 'Silverpine Forest', continent: E, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'alterac', name: 'Alterac Mountains', continent: E, fishing: { minSkill: 130, noGetawaySkill: 225 } },
  { id: 'hinterlands', name: 'The Hinterlands', continent: E, fishing: { minSkill: 205, noGetawaySkill: 300 } },
  { id: 'hillsbrad', name: 'Hillsbrad Foothills', continent: E, fishing: { minSkill: 55, noGetawaySkill: 150 } },
  { id: 'arathi', name: 'Arathi Highlands', continent: E, fishing: { minSkill: 130, noGetawaySkill: 225 } },
  { id: 'wetlands', name: 'Wetlands', continent: E, fishing: { minSkill: 55, noGetawaySkill: 150 } },
  { id: 'dun-morogh', name: 'Dun Morogh', continent: E, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 25 } },
  { id: 'loch-modan', name: 'Loch Modan', continent: E, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'westfall', name: 'Westfall', continent: E, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'elwynn', name: 'Elwynn Forest', continent: E, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 25 } },
  { id: 'redridge', name: 'Redridge Mountains', continent: E, fishing: { minSkill: 55, noGetawaySkill: 150 } },
  {
    id: 'riverglades', name: 'Riverglades', continent: E, fishing: { minSkill: 130, noGetawaySkill: 225, estimated: true },
    isNew: true,
    note: 'New level 35-45 zone east of the Badlands and Burning Steppes.',
  },
  { id: 'duskwood', name: 'Duskwood', continent: E, fishing: { minSkill: 55, noGetawaySkill: 150 } },
  { id: 'swamp-of-sorrows', name: 'Swamp of Sorrows', continent: E, fishing: { minSkill: 130, noGetawaySkill: 225 } },
  {
    id: 'stv', name: 'Stranglethorn Vale', continent: E,
    fishing: {
      minSkill: 130, noGetawaySkill: 225,
      note: 'The southern coast (Wild Shore, Jaguero Isle) is harder (Classic: 205 to cast, 300 for no getaways).',
    },
  },
  { id: 'deadwind-pass', name: 'Deadwind Pass', continent: E, fishing: { minSkill: 330, noGetawaySkill: 425 } },
  { id: 'searing-gorge', name: 'Searing Gorge', continent: E },
  { id: 'burning-steppes', name: 'Burning Steppes', continent: E },
  { id: 'badlands', name: 'Badlands', continent: E },
  { id: 'blasted-lands', name: 'Blasted Lands', continent: E },

  // Not on the continent maps
  {
    id: 'zephras', name: 'Zephras Isle', continent: O, fishing: { minSkill: 1, noGetawaySkill: 25, estimated: true }, isNew: true,
    note: 'New level 1-12 starting zone, a flying island reached by airship.',
  },
  { id: 'stormwind', name: 'Stormwind City', continent: O, fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'ironforge', name: 'Ironforge', continent: O, fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'darnassus', name: 'Darnassus', continent: O, fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'orgrimmar', name: 'Orgrimmar', continent: O, fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'thunder-bluff', name: 'Thunder Bluff', continent: O, fishing: { minSkill: 1, noGetawaySkill: 75 } },
  { id: 'undercity', name: 'Undercity', continent: O, fishing: { minSkill: 1, noGetawaySkill: 75 } },
]
