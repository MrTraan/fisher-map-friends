import type { ComponentType } from 'react'
import type { Zone } from '../data/types'
import type { Lang } from '../i18n/names'
import type { Strings } from '../i18n/strings'
import type { SearchEntry } from '../lib/search'
import type { Selection } from '../lib/selection'

export type ProfessionId = 'fishing' | 'skinning'

/** How the map draws a zone. */
export interface ZoneLook {
  /** Colour step, from 0 (lightest) to 5 (darkest). */
  tier: number
  /** Faded: nothing there for the player's skill. */
  locked: boolean
  /** Short text shown under the zone's name. */
  label: string
  /** The zone in words, for screen readers. */
  description: string
}

export interface PanelProps {
  selection: Selection | null
  /** The player's skill, if they entered one. */
  skill: number | null
  onSelect: (s: Selection) => void
}

/** One tab of the app. The map, search box, skill box and side panel are shared; this fills them in. */
export interface Profession {
  id: ProfessionId
  /** The zones on its map. */
  zones: Zone[]
  maxSkill: number
  zoneLook: (zone: Zone, skill: number | null, lang: Lang, t: Strings) => ZoneLook
  /** The zones to light up for what is picked. */
  zonesForSelection: (selection: Selection | null) => Set<string>
  search: (query: string, lang: Lang) => SearchEntry[]
  Legend: ComponentType<{ skill: number | null }>
  Panel: ComponentType<PanelProps>
  Footnote: ComponentType
}
