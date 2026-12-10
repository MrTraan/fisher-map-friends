import { BarRow } from '../components/BarRow'
import { ItemIcon } from '../components/ItemIcon'
import { Stats } from '../components/Stats'
import { ZoneLink } from '../components/ZoneLink'
import type { Zone } from '../data/types'
import { zoneName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import { zoneById, type Selection } from '../lib/selection'
import { itemKey, logItemName, logZoneName } from './names'
import type { LogEntry, LogKind } from './readLog'
import { tallyItems, tallySources, type Pick, type Tally } from './spots'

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
                {!('npc' in l.pick) && (icon ? <ItemIcon name={icon} /> : <span className="item-icon none" aria-hidden="true" />)}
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
  /** The kinds that the whole log has. */
  kinds: LogKind[]
  zone?: Zone
  pick: Pick | null
  onPick: (p: Pick | null) => void
  onSelect: (s: Selection) => void
}

export function LogPanel({ entries, kinds, zone, pick, onPick, onSelect }: Props) {
  const { lang, t } = useLang()
  const of = (kind: LogKind, from = entries) => from.filter((e) => e.kind === kind)
  const date = (e: LogEntry) => new Date(e.time * 1000).toLocaleDateString(lang, { day: 'numeric', month: 'short', year: 'numeric' })
  const days = new Set(entries.map(date))

  const byZone = new Map<string, LogEntry[]>()
  for (const e of entries) byZone.set(e.zone, [...(byZone.get(e.zone) ?? []), e])
  const zones = [...byZone].sort((a, b) => b[1].length - a[1].length)
  const tallies: [title: string, tally: Tally[]][] = [
    [t.log.caught, tallyItems(of('catch'))],
    [t.log.skinned, tallySources(of('skin'))],
    [t.log.leather, tallyItems(of('skin'))],
    [t.log.mined, tallySources(of('mine'))],
    [t.log.ore, tallyItems(of('mine'))],
    [t.log.picked, tallyItems(of('herb'))],
  ]
  return (
    <>
      <p className="kind">{t.log.tab}</p>
      <h2>{zone ? zoneName(zone, lang) : t.log.everywhere}</h2>
      <Stats items={kinds.map((k) => [t.log.labels[k], of(k).length.toLocaleString(lang)])} />
      <p className="muted small">
        {entries.length === 0 ? t.log.nothingHere : days.size === 1 ? date(entries[0]) : t.log.days(days.size, date(entries[0]), date(entries[entries.length - 1]))}
      </p>
      {!zone && zones.length > 0 && (
        <section>
          <h3>{t.log.zones}</h3>
          <ul className="share-list">
            {zones.map(([id, here]) => {
              const known = zoneById.get(id)
              return (
                <BarRow
                  key={id}
                  name={known ? <ZoneLink zone={known} onSelect={onSelect} /> : logZoneName(id, lang)}
                  value={here.length.toLocaleString(lang)}
                  bar={here.length / zones[0][1].length}
                  detail={kinds.flatMap((k) => {
                    const n = of(k, here).length
                    return n > 0 ? [t.log.some[k](n, lang)] : []
                  }).join(' · ')}
                />
              )
            })}
          </ul>
        </section>
      )}
      {tallies.map(([title, tally]) => (
        <TallyList key={title} title={title} tally={tally} pick={pick} onPick={onPick} />
      ))}
    </>
  )
}
