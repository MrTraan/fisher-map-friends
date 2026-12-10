import { BarRow } from '../../components/BarRow'
import { ItemIcon, WowheadLink } from '../../components/ItemIcon'
import { ZoneLink } from '../../components/ZoneLink'
import { beastName, itemName, zoneName } from '../../i18n/names'
import { share } from '../../i18n/strings'
import { useLang } from '../../i18n/useLang'
import type { PanelProps } from '../types'
import { beastsWithLeather, levelRange, range, zonesForLeather, zonesOf, type LeatherShare } from './catalog'

type OnSelect = PanelProps['onSelect']

const BEASTS_SHOWN = 10 // for one kind of leather

export function LeatherLink({ name, onSelect }: { name: string; onSelect: OnSelect }) {
  const { lang } = useLang()
  return (
    <button type="button" className="link" onClick={() => onSelect({ type: 'loot', name })}>
      <ItemIcon name={name} />
      {itemName(name, lang)}
    </button>
  )
}

/** What skinning a beast, or all those of a zone, gives. */
export function LeatherSection({ leather, note, onSelect }: { leather: LeatherShare[]; note: string; onSelect: OnSelect }) {
  const { lang, t } = useLang()
  return (
    <section>
      <h3>{t.skinning.leatherHeading}</h3>
      <ul className="rows bands">
        {leather.map(({ name, percent }) => (
          <li key={name}>
            <LeatherLink name={name} onSelect={onSelect} />
            <span>{share(percent, lang, true)}</span>
          </li>
        ))}
      </ul>
      <p className="muted small leather-note">{note}</p>
    </section>
  )
}

/** Where to get one kind of leather. */
export function LeatherDetail({ name, onSelect }: { name: string; onSelect: OnSelect }) {
  const { lang, t } = useLang()
  const zones = zonesForLeather(name)
  const beasts = beastsWithLeather(name)
  return (
    <>
      <p className="kind">{t.skinning.leatherKind}</p>
      <h2 className="title">
        <ItemIcon name={name} large />
        {itemName(name, lang)}
      </h2>
      <WowheadLink name={name} />
      <section>
        <h3>{t.skinning.leatherZones(zones.length)}</h3>
        <p className="muted small leather-note">{t.skinning.leatherZonesNote}</p>
        <ul className="share-list">
          {zones.map((z) => (
            <BarRow
              key={z.zone.id}
              name={<ZoneLink zone={z.zone} onSelect={onSelect} />}
              value={z.amount < 1 ? '<1' : Math.round(z.amount)}
              bar={z.amount / zones[0].amount}
              detail={`${t.skinning.ofSkins(share(z.percent, lang, true))} · ${t.skinning.beastsOfLevel(range(levelRange(z.beasts)))}`}
            />
          ))}
        </ul>
      </section>
      <section>
        <h3>{t.skinning.leatherBeasts}</h3>
        <ul className="share-list">
          {beasts.slice(0, BEASTS_SHOWN).map(({ beast, percent }) => (
            <BarRow
              key={beast.id}
              name={
                <button type="button" className="link" onClick={() => onSelect({ type: 'beast', id: beast.id })}>
                  {beastName(beast, lang)}
                </button>
              }
              value={share(percent, lang, true)}
              bar={percent / 100}
              detail={`${t.skinning.level(range(beast.levels))} · ${zonesOf(beast).map((z) => zoneName(z, lang)).join(', ')}`}
            />
          ))}
        </ul>
        <p className="muted small leather-note">{t.skinning.leatherNote}</p>
      </section>
    </>
  )
}
