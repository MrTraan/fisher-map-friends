import { createElement, type ComponentType } from 'react'
import { zoneName } from '../../i18n/names'
import type { GatheringStrings } from '../../i18n/strings'
import { lazyPart } from '../../lib/lazyPart'
import type { Profession, ZoneLook, ZoneMapProps } from '../types'
import { levelRange, range, skillRange, type Source } from './catalog'
import { GatheringContext, type Gathering } from './context'
import { GatheringFootnote, GatheringLegend } from './Extras'
import { GatheringPanel } from './Panel'
import { levelingSkill, MAX_SKILL } from './rules'
import { SKILL_TIERS, WORTH_TIERS } from './tiers'

/** What a zone's beasts, or else its veins or herbs, are like in a few words. */
const briefly = (sources: Source[], own: GatheringStrings) =>
  sources[0].levels ? own.levels(range(levelRange(sources))) : own.skills(range(skillRange(sources)))

/** The tab of a gathering profession. */
export function gatheringTab(gathering: Gathering): Profession {
  const { id, catalog } = gathering
  const inContext =
    <P extends object>(Part: ComponentType<P>): ComponentType<P> =>
    (props) =>
      createElement(GatheringContext, { value: gathering }, createElement(Part, props))

  const ZoneMap = lazyPart<ZoneMapProps>(async () => {
    const [{ ZoneMap: Map }, { PLACES }] = await Promise.all([import('./ZoneMap'), gathering.loadPlaces()])
    return (props) => createElement(Map, { ...props, placesById: PLACES })
  })

  return {
    id,
    zones: catalog.zones,
    maxSkill: MAX_SKILL,
    zoneLook: (zone, skill, lang, t) => {
      const own = t[id]
      const look = (tier: number, locked: boolean, label: string): ZoneLook => ({
        tier,
        locked,
        label,
        description: `${zoneName(zone, lang)}, ${label}`,
      })
      const sources = catalog.sourcesIn(zone.id)
      if (sources.length === 0) return look(0, true, own.nothingKnown)

      const at = levelingSkill(skill)
      if (at === null) {
        const typical = catalog.typicalSkill(zone.id)!
        return look(SKILL_TIERS.findLastIndex((s) => s <= typical), false, briefly(sources, own))
      }
      const worth = catalog.bestZones(at).find((r) => r.zone.id === zone.id)?.worth
      if (worth === undefined) {
        const [needed] = skillRange(sources)
        return look(0, true, at < needed ? t.needs(needed) : own.noPoints)
      }
      const i = WORTH_TIERS.findLastIndex((w) => worth >= w.from)
      return look(WORTH_TIERS[i].tier, false, own.worth[WORTH_TIERS[i].id])
    },
    knows: catalog.knows,
    zonesForSelection: catalog.zonesForSelection,
    search: catalog.search,
    Legend: inContext(GatheringLegend),
    Panel: inContext(GatheringPanel),
    ZoneMap: inContext(ZoneMap),
    Footnote: inContext(GatheringFootnote),
  }
}
