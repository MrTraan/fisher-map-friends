import { BarRow } from '../components/BarRow'
import { ItemIcon } from '../components/ItemIcon'
import { ZoneLink } from '../components/ZoneLink'
import type { Zone } from '../data/types'
import { zoneName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import { zoneById, type Selection } from '../lib/selection'
import { itemKey, logItemName, logZoneName } from './names'
import type { LogEntry } from './readLog'
import { tallyBeasts, tallyItems, type Pick, type Tally } from './spots'

const samePick = (a: Pick, b: Pick | null) => b !== null && JSON.stringify(a) === JSON.stringify(b)

/** Things from the log and how many. Clicking one shows only its places on the map. */
function TallyList({ title, tally, pick, onPick }: { title: string; tally: Tally[]; pick: Pick | null; onPick: (p: Pick | null) => void }) {
  const { lang } = useLang()
  if (tally.length === 0) return null
  return (
    <section>
      <h3>{title}</h3>
      <ul className="rows bands tally">
        {tally.map((l) => {
          const picked = samePick(l.pick, pick)
          const icon = itemKey(l)
          return (
            <li key={JSON.stringify(l.pick)} className={picked ? 'picked' : undefined}>
              <button type="button" className="link" aria-pressed={picked} onClick={() => onPick(picked ? null : l.pick)}>
                {'item' in l.pick && (icon ? <ItemIcon name={icon} /> : <span className="item-icon none" aria-hidden="true" />)}
                {logItemName(l, lang)}
              </button>
              <span>{l.count.toLocaleString(lang)}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

interface Props {
  /** Those of the zone, if one is picked. */
  entries: LogEntry[]
  zone?: Zone
  pick: Pick | null
  onPick: (p: Pick | null) => void
  onSelect: (s: Selection) => void
}

export function LogPanel({ entries, zone, pick, onPick, onSelect }: Props) {
  const { lang, t } = useLang()
  const catches = entries.filter((e) => e.kind === 'catch')
  const skins = entries.filter((e) => e.kind === 'skin')
  const date = (e: LogEntry) => new Date(e.time * 1000).toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' })
  const days = new Set(entries.map(date))

  const byZone = new Map<string, LogEntry[]>()
  for (const e of entries) byZone.set(e.zone, [...(byZone.get(e.zone) ?? []), e])
  const zones = [...byZone].sort((a, b) => b[1].length - a[1].length)
  return (
    <>
      <p className="kind">{t.log.tab}</p>
      <h2>{zone ? zoneName(zone, lang) : t.log.everywhere}</h2>
      <div className="stats">
        <div className="stat">
          <span className="stat-label">{t.log.catchesLabel}</span>
          <span className="stat-value">{catches.length.toLocaleString(lang)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{t.log.skinsLabel}</span>
          <span className="stat-value">{skins.length.toLocaleString(lang)}</span>
        </div>
      </div>
      <p className="muted small">
        {entries.length === 0 ? t.log.nothingHere : days.size === 1 ? date(entries[0]) : t.log.days(days.size, date(entries[0]), date(entries[entries.length - 1]))}
      </p>
      {!zone && zones.length > 0 && (
        <section>
          <h3>{t.log.zones}</h3>
          <ul className="share-list">
            {zones.map(([id, here]) => {
              const known = zoneById.get(id)
              const caught = here.filter((e) => e.kind === 'catch').length
              return (
                <BarRow
                  key={id}
                  name={known ? <ZoneLink zone={known} onSelect={onSelect} /> : logZoneName(id, lang)}
                  value={here.length.toLocaleString(lang)}
                  bar={here.length / zones[0][1].length}
                  detail={[caught > 0 && t.log.catches(caught, lang), caught < here.length && t.log.skins(here.length - caught, lang)]
                    .filter(Boolean)
                    .join(' · ')}
                />
              )
            })}
          </ul>
        </section>
      )}
      <TallyList title={t.log.caught} tally={tallyItems(catches)} pick={pick} onPick={onPick} />
      <TallyList title={t.log.skinned} tally={tallyBeasts(skins)} pick={pick} onPick={onPick} />
      <TallyList title={t.log.leather} tally={tallyItems(skins)} pick={pick} onPick={onPick} />
    </>
  )
}
