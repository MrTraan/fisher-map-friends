import type { Zone } from '../../data/types'
import { zoneName } from '../../i18n/names'
import type { Profession } from '../types'
import { FISHING_ZONES, knows, search, zonesForSelection } from './catalog'
import { FishingFootnote, FishingLegend } from './FishingExtras'
import { FishingPanel } from './FishingPanel'
import { TIERS } from './tiers'

export const fishing: Profession = {
  id: 'fishing',
  zones: FISHING_ZONES,
  maxSkill: 450,
  zoneLook: (zone: Zone, skill, lang, t) => {
    const { minSkill, noGetawaySkill } = zone.fishing!
    const tier = TIERS.indexOf(noGetawaySkill)
    const locked = skill !== null && skill < minSkill
    return {
      tier: tier === -1 ? TIERS.length - 1 : tier,
      locked,
      label: locked ? t.needs(minSkill) : `${minSkill}/${noGetawaySkill}`,
      description: t.fishing.zoneLabel(zoneName(zone, lang), minSkill),
    }
  },
  knows,
  zonesForSelection,
  search,
  Legend: FishingLegend,
  Panel: FishingPanel,
  Footnote: FishingFootnote,
}
