import { GATHERED, HERBS } from '../../data/gathering'
import { objectUrl } from '../../data/wowhead'
import { makeCatalog } from '../gathering/catalog'
import { itemsOf, nodeSources } from '../gathering/nodes'
import { gatheringTab } from '../gathering/profession'

const herbs = nodeSources(HERBS)

export const herbalism = gatheringTab({
  id: 'herbalism',
  catalog: makeCatalog({
    type: 'node',
    kind: 'herb',
    sources: herbs,
    items: itemsOf(herbs, GATHERED),
    mainItems: [],
    minPercent: 0.1,
  }),
  loadPlaces: () => import('../../data/herbPlaces'),
  samePlace: 0, // the script that made the data sorted that out
  spotSize: 3,
  url: objectUrl,
})
