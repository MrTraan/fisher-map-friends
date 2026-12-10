import type { Zone } from '../data/types'
import type { ZoneLook } from '../professions/types'

export interface MapProps {
  /** The zones to draw. */
  zones: Zone[]
  look: (zone: Zone) => ZoneLook
  highlighted: Set<string>
  /** True when the highlight comes from a fish, beast or item, so other zones are dimmed. */
  dimOthers: boolean
  selectedZone: string | null
  onSelect: (zoneId: string) => void
}
