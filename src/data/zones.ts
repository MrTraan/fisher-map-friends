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
  { id: 'teldrassil', name: 'Teldrassil', continent: K, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 25 }, grid: { c: 0, r: 0, w: 1, h: 1 } },
  { id: 'moonglade', name: 'Moonglade', continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 }, grid: { c: 1, r: 0, w: 1, h: 1 } },
  { id: 'winterspring', name: 'Winterspring', continent: K, fishing: { minSkill: 330, noGetawaySkill: 425 }, grid: { c: 2, r: 0, w: 2, h: 1 } },
  { id: 'darkshore', name: 'Darkshore', continent: K, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 75 }, grid: { c: 0, r: 1, w: 1, h: 1 } },
  { id: 'felwood', name: 'Felwood', continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 }, grid: { c: 1, r: 1, w: 1, h: 1 } },
  {
    id: 'azshara', name: 'Azshara', continent: K,
    fishing: {
      minSkill: 205, noGetawaySkill: 300,
      note: 'The Bay of Storms is a harder sub-area (Classic: 330 to cast, 425 for no getaways). Large Raw Mightfish and Darkclaw Lobster come from there.',
    },
    grid: { c: 2, r: 1, w: 2, h: 1 },
  },
  { id: 'ashenvale', name: 'Ashenvale', continent: K, fishing: { minSkill: 55, noGetawaySkill: 150 }, grid: { c: 0, r: 2, w: 3, h: 1 } },
  {
    id: 'mount-hyjal', name: 'Mount Hyjal', continent: K, fishing: { minSkill: 330, noGetawaySkill: 425, estimated: true }, grid: { c: 3, r: 2, w: 1, h: 1 },
    isNew: true,
  },
  { id: 'stonetalon', name: 'Stonetalon Mountains', continent: K, fishing: { minSkill: 55, noGetawaySkill: 150 }, grid: { c: 0, r: 3, w: 2, h: 1 } },
  { id: 'barrens', name: 'The Barrens', continent: K, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 75 }, grid: { c: 2, r: 3, w: 1, h: 2 } },
  { id: 'durotar', name: 'Durotar', continent: K, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 25 }, grid: { c: 3, r: 3, w: 1, h: 1 } },
  { id: 'desolace', name: 'Desolace', continent: K, fishing: { minSkill: 130, noGetawaySkill: 225 }, grid: { c: 0, r: 4, w: 1, h: 1 } },
  { id: 'mulgore', name: 'Mulgore', continent: K, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 25 }, grid: { c: 1, r: 4, w: 1, h: 1 } },
  { id: 'dustwallow', name: 'Dustwallow Marsh', continent: K, fishing: { minSkill: 130, noGetawaySkill: 225 }, grid: { c: 3, r: 4, w: 1, h: 1 } },
  { id: 'feralas', name: 'Feralas', continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 }, grid: { c: 0, r: 5, w: 2, h: 1 } },
  { id: 'thousand-needles', name: 'Thousand Needles', continent: K, fishing: { minSkill: 130, noGetawaySkill: 225 }, grid: { c: 2, r: 5, w: 2, h: 1 } },
  { id: 'silithus', name: 'Silithus', continent: K, fishing: { minSkill: 330, noGetawaySkill: 425 }, grid: { c: 0, r: 6, w: 1, h: 1 } },
  { id: 'ungoro', name: "Un'Goro Crater", continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 }, grid: { c: 1, r: 6, w: 1, h: 1 } },
  { id: 'tanaris', name: 'Tanaris', continent: K, fishing: { minSkill: 205, noGetawaySkill: 300 }, grid: { c: 2, r: 6, w: 2, h: 1 } },
  { id: 'shendralas', name: "Shen'dralas", continent: K, fishing: { minSkill: 130, noGetawaySkill: 225, estimated: true }, isNew: true, grid: { c: 0, r: 7, w: 1, h: 1 } },

  // Eastern Kingdoms
  { id: 'tirisfal', name: 'Tirisfal Glades', continent: E, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 25 }, grid: { c: 0, r: 0, w: 2, h: 1 } },
  { id: 'western-plaguelands', name: 'Western Plaguelands', continent: E, fishing: { minSkill: 205, noGetawaySkill: 300 }, grid: { c: 2, r: 0, w: 1, h: 1 } },
  { id: 'eastern-plaguelands', name: 'Eastern Plaguelands', continent: E, fishing: { minSkill: 330, noGetawaySkill: 425 }, grid: { c: 3, r: 0, w: 1, h: 1 } },
  { id: 'silverpine', name: 'Silverpine Forest', continent: E, side: 'horde', fishing: { minSkill: 1, noGetawaySkill: 75 }, grid: { c: 0, r: 1, w: 1, h: 1 } },
  { id: 'alterac', name: 'Alterac Mountains', continent: E, fishing: { minSkill: 130, noGetawaySkill: 225 }, grid: { c: 1, r: 1, w: 1, h: 1 } },
  { id: 'hinterlands', name: 'The Hinterlands', continent: E, fishing: { minSkill: 205, noGetawaySkill: 300 }, grid: { c: 2, r: 1, w: 2, h: 1 } },
  { id: 'hillsbrad', name: 'Hillsbrad Foothills', continent: E, fishing: { minSkill: 55, noGetawaySkill: 150 }, grid: { c: 0, r: 2, w: 2, h: 1 } },
  { id: 'arathi', name: 'Arathi Highlands', continent: E, fishing: { minSkill: 130, noGetawaySkill: 225 }, grid: { c: 2, r: 2, w: 2, h: 1 } },
  { id: 'wetlands', name: 'Wetlands', continent: E, fishing: { minSkill: 55, noGetawaySkill: 150 }, grid: { c: 1, r: 3, w: 3, h: 1 } },
  { id: 'dun-morogh', name: 'Dun Morogh', continent: E, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 25 }, grid: { c: 0, r: 4, w: 2, h: 1 } },
  { id: 'loch-modan', name: 'Loch Modan', continent: E, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 75 }, grid: { c: 2, r: 4, w: 2, h: 1 } },
  { id: 'westfall', name: 'Westfall', continent: E, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 75 }, grid: { c: 0, r: 6, w: 1, h: 1 } },
  { id: 'elwynn', name: 'Elwynn Forest', continent: E, side: 'alliance', fishing: { minSkill: 1, noGetawaySkill: 25 }, grid: { c: 1, r: 6, w: 1, h: 1 } },
  { id: 'redridge', name: 'Redridge Mountains', continent: E, fishing: { minSkill: 55, noGetawaySkill: 150 }, grid: { c: 2, r: 6, w: 1, h: 1 } },
  {
    id: 'riverglades', name: 'Riverglades', continent: E, fishing: { minSkill: 130, noGetawaySkill: 225, estimated: true }, grid: { c: 3, r: 6, w: 1, h: 1 },
    isNew: true,
    note: 'New level 35-45 zone east of the Badlands and Burning Steppes.',
  },
  { id: 'duskwood', name: 'Duskwood', continent: E, fishing: { minSkill: 55, noGetawaySkill: 150 }, grid: { c: 1, r: 7, w: 1, h: 1 } },
  { id: 'swamp-of-sorrows', name: 'Swamp of Sorrows', continent: E, fishing: { minSkill: 130, noGetawaySkill: 225 }, grid: { c: 2, r: 7, w: 2, h: 1 } },
  {
    id: 'stv', name: 'Stranglethorn Vale', continent: E,
    fishing: {
      minSkill: 130, noGetawaySkill: 225,
      note: 'The southern coast (Wild Shore, Jaguero Isle) is harder (Classic: 205 to cast, 300 for no getaways).',
    },
    grid: { c: 0, r: 8, w: 2, h: 1 },
  },
  { id: 'deadwind-pass', name: 'Deadwind Pass', continent: E, fishing: { minSkill: 330, noGetawaySkill: 425 }, grid: { c: 2, r: 8, w: 1, h: 1 } },
  { id: 'searing-gorge', name: 'Searing Gorge', continent: E, grid: { c: 0, r: 5, w: 1, h: 1 } },
  { id: 'burning-steppes', name: 'Burning Steppes', continent: E, grid: { c: 1, r: 5, w: 1, h: 1 } },
  { id: 'badlands', name: 'Badlands', continent: E, grid: { c: 2, r: 5, w: 2, h: 1 } },
  { id: 'blasted-lands', name: 'Blasted Lands', continent: E, grid: { c: 3, r: 8, w: 1, h: 1 } },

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
