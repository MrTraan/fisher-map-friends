import { GATHERED, ORES } from '../../data/gathering'
import { objectUrl } from '../../data/wowhead'
import { makeCatalog } from '../gathering/catalog'
import { itemsOf, nodeSources } from '../gathering/nodes'
import { gatheringTab } from '../gathering/profession'

const veins = nodeSources(ORES)

export const mining = gatheringTab({
  id: 'mining',
  catalog: makeCatalog({
    type: 'node',
    kind: 'vein',
    sources: veins,
    items: itemsOf(veins, GATHERED),
    mainItems: ['Copper Ore', 'Tin Ore', 'Iron Ore', 'Mithril Ore', 'Thorium Ore'],
    minPercent: 0.1,
  }),
  loadPlaces: () => import('../../data/orePlaces'),
  samePlace: 0, // the script that made the data sorted that out
  spotSize: 3,
  url: objectUrl,
})
