import { createContext, useContext } from 'react'
import type { PlacesById } from '../../data/types'
import type { Lang } from '../../i18n/names'
import type { GatheringStrings } from '../../i18n/strings'
import { useLang } from '../../i18n/useLang'
import type { Catalog } from './catalog'

/** A gathering profession: what makes its tab differ from the others'. */
export interface Gathering {
  id: 'skinning' | 'mining' | 'herbalism'
  catalog: Catalog
  /** Where things are, loaded when first needed: it is a lot of data. */
  loadPlaces: () => Promise<{ PLACES: PlacesById }>
  /** A Classic place this close to one seen in Forever, in percent of the map, is the same one. */
  samePlace: number
  /** Places with less than this many things around are not worth calling a spot. */
  spotSize: number
  /** Something's page on Wowhead. */
  url: (id: number, lang: Lang) => string
  /** Skinning: the highest level of beast for some skill. */
  levelForSkill?: (skill: number) => number
  /** Skinning: how many orange beasts a point takes. */
  orangePerPoint?: (skill: number) => number
}

export const GatheringContext = createContext<Gathering | null>(null)

/** The profession of the tab, and the text of it. */
export function useGathering() {
  const profession = useContext(GatheringContext)
  const { lang, t } = useLang()
  if (!profession) throw new Error('not in the tab of a gathering profession')
  const own: GatheringStrings = t[profession.id]
  return { ...profession, lang, t, own }
}
