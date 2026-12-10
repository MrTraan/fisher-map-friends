import { BarRow } from '../../components/BarRow'
import { ItemIcon, WowheadLink } from '../../components/ItemIcon'
import { ZoneLink } from '../../components/ZoneLink'
import { itemName, sourceName, zoneName } from '../../i18n/names'
import { share } from '../../i18n/strings'
import type { PanelProps } from '../types'
import { levelRange, range, type LootShare } from './catalog'
import { useGathering } from './context'

type OnSelect = PanelProps['onSelect']

const SOURCES_SHOWN = 10 // for one item

export function LootLink({ name, onSelect }: { name: string; onSelect: OnSelect }) {
  const { lang } = useGathering()
  return (
    <button type="button" className="link" onClick={() => onSelect({ type: 'loot', name })}>
      <ItemIcon name={name} />
      {itemName(name, lang)}
    </button>
  )
}

/** What gathering one thing, or all those of a zone, gives. */
export function LootSection({ loot, note, onSelect }: { loot: LootShare[]; note: string; onSelect: OnSelect }) {
  const { lang, own } = useGathering()
  if (loot.length === 0) return null
  return (
    <section>
      <h3>{own.lootHeading}</h3>
      <ul className="rows bands">
        {loot.map(({ name, percent }) => (
          <li key={name}>
            <LootLink name={name} onSelect={onSelect} />
            <span>{share(percent, lang, true)}</span>
          </li>
        ))}
      </ul>
      <p className="muted small leather-note">{note}</p>
    </section>
  )
}

/** Where to get one item. */
export function LootDetail({ name, onSelect }: { name: string; onSelect: OnSelect }) {
  const { catalog, lang, own } = useGathering()
  const zones = catalog.zonesForLoot(name)
  const sources = catalog.sourcesOfLoot(name)
  return (
    <>
      <p className="kind">{own.lootKind}</p>
      <h2 className="title">
        <ItemIcon name={name} large />
        {itemName(name, lang)}
      </h2>
      <WowheadLink name={name} />
      <section>
        <h3>{own.lootZones(zones.length)}</h3>
        <p className="muted small leather-note">{own.lootZonesNote}</p>
        <ul className="share-list">
          {zones.map((z) => (
            <BarRow
              key={z.zone.id}
              name={<ZoneLink zone={z.zone} onSelect={onSelect} />}
              value={z.amount < 1 ? '<1' : Math.round(z.amount)}
              bar={z.amount / zones[0].amount}
              detail={`${own.ofAll(share(z.percent, lang, true))} · ${
                z.sources[0].levels ? own.ofLevel(range(levelRange(z.sources))) : z.sources.map((s) => sourceName(s, lang)).join(', ')
              }`}
            />
          ))}
        </ul>
      </section>
      <section>
        <h3>{own.lootSources}</h3>
        <ul className="share-list">
          {sources.slice(0, SOURCES_SHOWN).map(({ source, percent }) => (
            <BarRow
              key={source.id}
              name={
                <button type="button" className="link" onClick={() => onSelect({ type: catalog.type, id: source.id })}>
                  {sourceName(source, lang)}
                </button>
              }
              value={share(percent, lang, true)}
              bar={percent / 100}
              detail={`${source.levels ? own.level(range(source.levels)) : own.skill(source.skill)} · ${catalog.zonesOf(source).map((z) => zoneName(z, lang)).join(', ')}`}
            />
          ))}
        </ul>
        <p className="muted small leather-note">{own.lootNote}</p>
      </section>
    </>
  )
}
