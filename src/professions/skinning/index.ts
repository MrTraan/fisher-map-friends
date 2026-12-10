import { BEASTS, LEATHER } from '../../data/skinning'
import { npcUrl } from '../../data/wowhead'
import { makeCatalog, type Amount, type Source } from '../gathering/catalog'
import { gatheringTab } from '../gathering/profession'
import { levelForSkill, orangePerPoint, skillForLevel } from './rules'

/** How many places a beast is known at: in Classic, or seen in WoW Forever if that is more. */
const amount = ([classic, seen]: [number, number]): Amount => {
  const places = Math.max(classic, seen)
  return { places, seen: seen > 0, worth: places }
}

export const beasts: Source[] = BEASTS.map(({ skins, skinsGuessed, zones, ...beast }) => ({
  ...beast,
  skill: skillForLevel(beast.levels[1]), // enough whichever of its levels you meet
  gives: skins,
  givesGuessed: skinsGuessed,
  zones: Object.fromEntries(Object.entries(zones).map(([id, n]) => [id, amount(n)])),
}))

export const skinning = gatheringTab({
  id: 'skinning',
  catalog: makeCatalog({
    type: 'beast',
    kind: 'beast',
    sources: beasts,
    items: LEATHER,
    mainItems: ['Light Leather', 'Medium Leather', 'Heavy Leather', 'Thick Leather', 'Rugged Leather'],
    minPercent: 1,
  }),
  loadPlaces: () => import('../../data/skinningPlaces'),
  samePlace: 1.5, // beasts roam
  spotSize: 5,
  url: npcUrl,
  levelForSkill,
  orangePerPoint,
})
