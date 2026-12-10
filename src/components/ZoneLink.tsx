import type { Zone } from '../data/types'
import { zoneName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import type { Selection } from '../lib/selection'

/** A zone's name, which picks it on the map. */
export function ZoneLink({ zone, onSelect }: { zone: Zone; onSelect: (s: Selection) => void }) {
  const { lang } = useLang()
  return (
    <button type="button" className="link" onClick={() => onSelect({ type: 'zone', id: zone.id })}>
      {zoneName(zone, lang)}
    </button>
  )
}
