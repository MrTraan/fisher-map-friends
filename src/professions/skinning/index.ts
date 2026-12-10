import { zoneName } from '../../i18n/names'
import { lazyPart } from '../../lib/lazyPart'
import type { Profession, ZoneLook } from '../types'
import { beastsIn, bestZones, knows, levelRange, search, SKINNING_ZONES, typicalSkill, zonesForSelection } from './catalog'
import { MAX_SKILL, levelingSkill, steps } from './rules'
import { SkinningFootnote, SkinningLegend } from './SkinningExtras'
import { SkinningPanel } from './SkinningPanel'
import { SKILL_TIERS, WORTH_TIERS } from './tiers'

// Loaded when first needed: the beasts' places are a lot of data.
const ZoneMap = lazyPart(() => import('./ZoneMap').then((m) => m.ZoneMap))

export const skinning: Profession = {
  id: 'skinning',
  zones: SKINNING_ZONES,
  maxSkill: MAX_SKILL,
  zoneLook: (zone, skill, lang, t) => {
    const look = (tier: number, locked: boolean, label: string): ZoneLook => ({
      tier,
      locked,
      label,
      description: `${zoneName(zone, lang)}, ${label}`,
    })
    const beasts = beastsIn(zone.id)
    if (beasts.length === 0) return look(0, true, t.skinning.noBeasts)

    const at = levelingSkill(skill)
    if (at === null) {
      const typical = typicalSkill(zone.id)!
      return look(SKILL_TIERS.findLastIndex((s) => s <= typical), false, t.skinning.levels(levelRange(beasts)))
    }
    const worth = bestZones(at).find((r) => r.zone.id === zone.id)?.worth
    if (worth === undefined) {
      const needed = Math.min(...beasts.map((b) => steps(b).orange))
      return look(0, true, at < needed ? t.needs(needed) : t.skinning.noPoints)
    }
    const i = WORTH_TIERS.findLastIndex((w) => worth >= w.from)
    return look(WORTH_TIERS[i].tier, false, t.skinning.worth[WORTH_TIERS[i].id])
  },
  knows,
  zonesForSelection,
  search,
  Legend: SkinningLegend,
  Panel: SkinningPanel,
  ZoneMap,
  Footnote: SkinningFootnote,
}
