import type { ReactNode } from 'react'
import { CONTAINERS } from '../../data/containers'
import type { Report } from '../../data/reports'
import type { Container, FishingZone } from '../../data/types'
import { share } from '../../i18n/strings'
import { useLang } from '../../i18n/useLang'
import { containerKind, containerNote, fishNote, itemName, poolName, poolNote, fishingZoneNote, zoneName } from '../../i18n/names'
import { BarRow } from '../../components/BarRow'
import { ItemIcon, WowheadLink } from '../../components/ItemIcon'
import { ZoneLink } from '../../components/ZoneLink'
import { zoneById, type Selection } from '../../lib/selection'
import type { PanelProps } from '../types'
import {
  containerById,
  containerReports,
  containersForZone,
  fishById,
  fishForZone,
  fishReports,
  poolsForZone,
  sourcesForLoot,
  zonesForContainer,
  zonesForFish,
  FISHING_ZONES,
} from './catalog'

type OnSelect = PanelProps['onSelect']

const sharePct = ([catches, total]: Report) => (100 * catches) / total
/** Under this many catches, a share is too uncertain to rank by. */
const FEW_REPORTS = 10

/**
 * One line of a list ranked by catches: a name, its share of the zone's catches with a bar,
 * and below it the number of catches behind that share (or that only Classic data has it).
 * Bars are scaled to the list's largest share, `maxPct`.
 */
function ShareRow({ name, reports, maxPct, detail }: { name: ReactNode; reports: Report | undefined; maxPct: number; detail?: ReactNode }) {
  const { lang, t } = useLang()
  const pct = reports ? sharePct(reports) : 0
  return (
    <BarRow
      name={name}
      value={reports ? share(pct, lang, true) : '–'}
      bar={reports && pct / maxPct}
      title={reports ? t.reports(reports[0], pct, lang) : t.classicOnly}
      detail={
        <>
          {reports ? t.catches(reports[0], lang) : t.classicOnly}
          {reports && reports[0] < FEW_REPORTS && <span className="few"> · {t.fewReports}</span>}
          {detail && <> · {detail}</>}
        </>
      }
    />
  )
}

/** The largest share in a list, for scaling its bars. */
const maxShare = (reports: (Report | undefined)[]) => Math.max(1e-9, ...reports.map((r) => (r ? sharePct(r) : 0)))

/** Item name behind a selection (its English name in the data), used to find its icon. Zones have none. */
function itemKey(sel: Selection): string | undefined {
  switch (sel.type) {
    case 'fish':
      return fishById.get(sel.id)?.name
    case 'container':
      return containerById.get(sel.id)?.name
    case 'loot':
      return sel.name
    default:
      return undefined
  }
}

/** A link to a fish, container, item or zone, showing its name in the chosen language. */
function Link({ to, onSelect }: { to: Selection; onSelect: OnSelect }) {
  const { lang } = useLang()
  const key = itemKey(to)
  if (to.type === 'zone') {
    const zone = zoneById.get(to.id)
    return zone ? <ZoneLink zone={zone} onSelect={onSelect} /> : null
  }
  return (
    <button type="button" className="link" onClick={() => onSelect(to)}>
      {key && <ItemIcon name={key} />}
      {key && itemName(key, lang)}
    </button>
  )
}

/** An item's name as a heading, with its icon and Wowhead link. `name` is its English name. */
function Title({ name }: { name: string }) {
  const { lang } = useLang()
  return (
    <>
      <h2 className="title">
        <ItemIcon name={name} large />
        {itemName(name, lang)}
      </h2>
      <WowheadLink name={name} />
    </>
  )
}

/**
 * Zones for a fish or container. With `reports`, the zones where it is the largest share of
 * catches come first; zones with few reports (their share is unreliable) and none go last.
 */
function ZoneList({ zones, onSelect, reports }: { zones: FishingZone[]; onSelect: OnSelect; reports?: (z: FishingZone) => Report | undefined }) {
  const { lang, t } = useLang()
  if (zones.length === 0) return <p className="muted">{t.noReports}</p>
  const rank = (z: FishingZone) => {
    const r = reports?.(z)
    if (!r) return -2
    return r[0] < FEW_REPORTS ? -1 + sharePct(r) / 100 : sharePct(r)
  }
  const sorted = [...zones].sort((a, b) =>
    reports
      ? rank(b) - rank(a) || a.fishing.minSkill - b.fishing.minSkill
      : a.fishing.minSkill - b.fishing.minSkill || zoneName(a, lang).localeCompare(zoneName(b, lang), lang),
  )
  const skill = (z: FishingZone) => t.skillShort(z.fishing.minSkill, z.fishing.noGetawaySkill, z.fishing.estimated)
  if (!reports)
    return (
      <ul className="rows">
        {sorted.map((z) => (
          <li key={z.id}>
            <ZoneLink zone={z} onSelect={onSelect} />
            <div className="share-detail">{skill(z)}</div>
          </li>
        ))}
      </ul>
    )
  const max = maxShare(sorted.map(reports))
  return (
    <ul className="share-list">
      {sorted.map((z) => (
        <ShareRow
          key={z.id}
          name={<ZoneLink zone={z} onSelect={onSelect} />}
          reports={reports(z)}
          maxPct={max}
          detail={skill(z)}
        />
      ))}
    </ul>
  )
}

function Contents({ c, onSelect }: { c: Container; onSelect: OnSelect }) {
  return (
    <ul className="chips">
      {c.contents.map((name) => (
        <li key={name}>
          <Link to={{ type: 'loot', name }} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  )
}

function ZoneDetail({ zone, onSelect }: { zone: FishingZone; onSelect: OnSelect }) {
  const { lang, t } = useLang()
  const catches = fishForZone(zone.id)
  // Most caught first; crates with only Classic data last.
  const containers = containersForZone(zone.id).sort(
    (a, b) => (containerReports(b.id, zone.id)?.[0] ?? -1) - (containerReports(a.id, zone.id)?.[0] ?? -1),
  )
  const pools = poolsForZone(zone.id)
  const note = fishingZoneNote(zone, lang)
  const maxFish = maxShare(catches.map((c) => c.reports))
  return (
    <>
      <p className="kind">{zone.isNew ? t.zoneNew : t.zone}</p>
      <h2>{zoneName(zone, lang)}</h2>
      <div className="stats">
        <div className="stat">
          <span className="stat-label">{t.castFrom}</span>
          <span className="stat-value">{zone.fishing.minSkill}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{t.noGetawayFrom}</span>
          <span className="stat-value">{zone.fishing.noGetawaySkill}</span>
        </div>
      </div>
      {zone.fishing.estimated && <p className="muted small">{t.skillEstimatedNote}</p>}
      {note && <p className="muted small">{note}</p>}

      <section>
        <h3>{t.fishHeading}</h3>
        {catches.length === 0 && <p className="muted">{t.noCatch}</p>}
        <ul className="share-list">
          {catches.map(({ fish, reports }) => (
            <ShareRow
              key={fish.id}
              name={<Link to={{ type: 'fish', id: fish.id }} onSelect={onSelect} />}
              reports={reports}
              maxPct={maxFish}
            />
          ))}
        </ul>
      </section>

      {pools.length > 0 && (
        <section>
          <h3>{t.poolsHeading}</h3>
          <ul className="rows">
            {pools.map((p) => {
              const note = poolNote(p, lang)
              return (
                <li key={p.id}>
                  {poolName(p, lang)}
                  <div className="share-detail">{p.loot.map((n) => itemName(n, lang)).join(', ')}{note ? ` · ${note}` : ''}</div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {containers.length > 0 && (
        <section>
          <h3>{t.containersHeading}</h3>
          <ul className="share-list">
            {containers.map((c) => (
              <ShareRow
                key={c.id}
                name={<Link to={{ type: 'container', id: c.id }} onSelect={onSelect} />}
                reports={containerReports(c.id, zone.id)}
                maxPct={maxShare(containers.map((k) => containerReports(k.id, zone.id)))}
                detail={containerKind(c, lang)}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

function FishDetail({ id, onSelect }: { id: string; onSelect: OnSelect }) {
  const { lang, t } = useLang()
  const fish = fishById.get(id)
  if (!fish) return null
  const zones = zonesForFish(id)
  const opens = CONTAINERS.find((c) => c.name === fish.name)
  const bloated = CONTAINERS.filter((c) => c.withFish === id)
  const note = fishNote(fish, lang)
  return (
    <>
      <p className="kind">{t.fish}</p>
      <Title name={fish.name} />
      {note && <p>{note}</p>}
      {opens && (
        <section>
          <h3>{t.canContain}</h3>
          <Contents c={opens} onSelect={onSelect} />
        </section>
      )}
      <section>
        <h3>{t.whereToCatch(zones.length)}</h3>
        <ZoneList zones={zones} onSelect={onSelect} reports={(z) => fishReports(id, z.id)} />
      </section>
      {bloated.length > 0 && (
        <section>
          <h3>{t.bloatedHeading}</h3>
          {bloated.map((c) => (
            <div key={c.id} className="container-card">
              <Link to={{ type: 'container', id: c.id }} onSelect={onSelect} />
              <Contents c={c} onSelect={onSelect} />
            </div>
          ))}
        </section>
      )}
    </>
  )
}

function ContainerDetail({ id, onSelect }: { id: string; onSelect: OnSelect }) {
  const { lang, t } = useLang()
  const c = containerById.get(id)
  if (!c) return null
  const zones = zonesForContainer(c)
  const note = containerNote(c, lang)
  const [before, after] = t.rareCatchWith
  return (
    <>
      <p className="kind">{containerKind(c, lang)}</p>
      <Title name={c.name} />
      {note && <p>{note}</p>}
      {c.withFish && (
        <p>
          {before}
          <Link to={{ type: 'fish', id: c.withFish }} onSelect={onSelect} />
          {after}
        </p>
      )}
      <section>
        <h3>{t.canContainClassic}</h3>
        <Contents c={c} onSelect={onSelect} />
      </section>
      <section>
        <h3>{t.whereToFish(zones.length)}</h3>
        <ZoneList
          zones={zones}
          onSelect={onSelect}
          reports={(z) => containerReports(c.id, z.id)}
        />
      </section>
    </>
  )
}

function LootDetail({ name, onSelect }: { name: string; onSelect: OnSelect }) {
  const { lang, t } = useLang()
  const { containers, pools } = sourcesForLoot(name)
  const fishName = (fishId: string) => {
    const fish = fishById.get(fishId)
    return fish ? itemName(fish.name, lang) : ''
  }
  return (
    <>
      <p className="kind">{t.loot}</p>
      <Title name={name} />
      {containers.length > 0 && (
        <section>
          <h3>{t.foundInside}</h3>
          <ul className="rows">
            {containers.map((c) => (
              <li key={c.id}>
                <Link to={{ type: 'container', id: c.id }} onSelect={onSelect} />
                <div className="muted small">
                  {c.withFish
                    ? t.rareCatchWithShort(fishName(c.withFish))
                    : zonesForContainer(c).map((z) => zoneName(z, lang)).join(', ')}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {pools.length > 0 && (
        <section>
          <h3>{t.fromPools}</h3>
          <ul className="rows">
            {pools.map((p) => {
              const note = poolNote(p, lang)
              return (
                <li key={p.id}>
                  {poolName(p, lang)}
                  <div className="muted small">
                    {p.zones.flatMap((z) => {
                      const zone = zoneById.get(z)
                      return zone ? [zoneName(zone, lang)] : []
                    }).join(', ')}
                    {note ? ` · ${note}` : ''}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}

/** One of each kind of thing the panel shows, offered before anything is picked. */
const EXAMPLES: Exclude<Selection, { type: 'beast' }>[] = [
  { type: 'zone', id: 'stv' },
  { type: 'fish', id: 'blackmouth' },
  { type: 'container', id: 'mithril-bound-trunk' },
  { type: 'loot', name: 'Aquamarine' },
]

export function FishingPanel({ selection, onSelect }: PanelProps) {
  const { t } = useLang()
  if (!selection) {
    const kinds = { zone: t.kindZone, fish: t.kindFish, container: t.kindContainer, loot: t.kindLoot }
    return (
      <div className="empty">
        <h2>{t.pickTitle}</h2>
        <p className="muted">{t.pickText}</p>
        <section>
          <h3>{t.tryThese}</h3>
          <ul className="examples">
            {EXAMPLES.map((example) => (
              <li key={example.type}>
                <Link to={example} onSelect={onSelect} />
                <span className="kind">{kinds[example.type]}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    )
  }
  switch (selection.type) {
    case 'zone': {
      const zone = FISHING_ZONES.find((z) => z.id === selection.id)
      return zone ? <ZoneDetail zone={zone} onSelect={onSelect} /> : null
    }
    case 'fish':
      return <FishDetail id={selection.id} onSelect={onSelect} />
    case 'container':
      return <ContainerDetail id={selection.id} onSelect={onSelect} />
    case 'loot':
      return <LootDetail name={selection.name} onSelect={onSelect} />
    default:
      return null
  }
}
