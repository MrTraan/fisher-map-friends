import { CONTAINERS } from '../data/containers'
import type { Report } from '../data/reports'
import type { Container, Zone } from '../data/types'
import { useLang } from '../i18n/useLang'
import { containerKind, containerNote, fishNote, itemName, poolName, poolNote, zoneName, zoneNote } from '../i18n/names'
import { ItemIcon, WowheadLink } from './ItemIcon'
import {
  containerById,
  containerReports,
  containersForZone,
  fishById,
  fishForZone,
  fishReports,
  poolsForZone,
  sourcesForLoot,
  zoneById,
  zonesForContainer,
  zonesForFish,
  type Selection,
} from '../lib/catalog'

interface Props {
  selection: Selection | null
  onSelect: (s: Selection) => void
}

/** How well a catch is backed: Wowhead's Forever reports, or Classic data only. */
function ReportsLabel({ reports }: { reports: Report | undefined }) {
  const { lang, t } = useLang()
  if (reports === undefined) return t.classicOnly
  const [catches, total] = reports
  return t.reports(catches, (100 * catches) / total, lang)
}

/** Item name behind a selection (its English name in the data), used to find its icon. Zones have none. */
function itemKey(sel: Selection): string | undefined {
  switch (sel.type) {
    case 'fish':
      return fishById.get(sel.id)?.name
    case 'container':
      return containerById.get(sel.id)?.name
    case 'loot':
      return sel.name
    case 'zone':
      return undefined
  }
}

/** A link to a fish, container, item or zone, showing its name in the chosen language. */
function Link({ to, onSelect }: { to: Selection; onSelect: Props['onSelect'] }) {
  const { lang } = useLang()
  const key = itemKey(to)
  const zone = to.type === 'zone' ? zoneById.get(to.id) : undefined
  return (
    <button type="button" className="link" onClick={() => onSelect(to)}>
      {key && <ItemIcon name={key} />}
      {key ? itemName(key, lang) : zone ? zoneName(zone, lang) : null}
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

/** Zones for a fish or container. With `reports`, the most reported zones come first. */
function ZoneList({ zones, onSelect, reports }: { zones: Zone[]; onSelect: Props['onSelect']; reports?: (z: Zone) => Report | undefined }) {
  const { lang, t } = useLang()
  if (zones.length === 0) return <p className="muted">{t.noReports}</p>
  const count = (z: Zone) => reports?.(z)?.[0] ?? -1
  const sorted = [...zones].sort((a, b) =>
    reports
      ? count(b) - count(a) || a.minSkill - b.minSkill
      : a.minSkill - b.minSkill || zoneName(a, lang).localeCompare(zoneName(b, lang), lang),
  )
  return (
    <ul className="rows">
      {sorted.map((z) => (
        <li key={z.id}>
          <Link to={{ type: 'zone', id: z.id }} onSelect={onSelect} />
          {reports && <span className="muted"> · <ReportsLabel reports={reports(z)} /></span>}
          <div className="muted small">{t.skillShort(z.minSkill, z.noGetawaySkill, z.skillEstimated)}</div>
        </li>
      ))}
    </ul>
  )
}

function Contents({ c, onSelect }: { c: Container; onSelect: Props['onSelect'] }) {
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

function ZoneDetail({ zone, onSelect }: { zone: Zone; onSelect: Props['onSelect'] }) {
  const { lang, t } = useLang()
  const catches = fishForZone(zone.id)
  const containers = containersForZone(zone.id)
  const pools = poolsForZone(zone.id)
  const [beforeCast, beforeNoGetaway, after] = t.zoneSkill(zone.skillEstimated)
  const note = zoneNote(zone, lang)
  return (
    <>
      <p className="kind">{zone.isNew ? t.zoneNew : t.zone}</p>
      <h2>{zoneName(zone, lang)}</h2>
      <p>
        {beforeCast}<strong>{zone.minSkill}</strong>{beforeNoGetaway}<strong>{zone.noGetawaySkill}</strong>{after}
      </p>
      {note && <p className="muted">{note}</p>}

      <section>
        <h3>{t.fishHeading}</h3>
        {catches.length === 0 && <p className="muted">{t.noCatch}</p>}
        <ul className="rows">
          {catches.map(({ fish, reports }) => (
            <li key={fish.id}>
              <Link to={{ type: 'fish', id: fish.id }} onSelect={onSelect} />
              <span className="muted small"> · <ReportsLabel reports={reports} /></span>
            </li>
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
                  <span className="muted"> · {p.loot.map((n) => itemName(n, lang)).join(', ')}{note ? ` · ${note}` : ''}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {containers.length > 0 && (
        <section>
          <h3>{t.containersHeading}</h3>
          {containers.map((c) => (
            <div key={c.id} className="container-card">
              <Link to={{ type: 'container', id: c.id }} onSelect={onSelect} />
              <span className="muted small">
                {' '}· {containerKind(c, lang)} · <ReportsLabel reports={containerReports(c.id, zone.id)} />
              </span>
              <Contents c={c} onSelect={onSelect} />
            </div>
          ))}
        </section>
      )}
    </>
  )
}

function FishDetail({ id, onSelect }: { id: string; onSelect: Props['onSelect'] }) {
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

function ContainerDetail({ id, onSelect }: { id: string; onSelect: Props['onSelect'] }) {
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

function LootDetail({ name, onSelect }: { name: string; onSelect: Props['onSelect'] }) {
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

export function DetailPanel({ selection, onSelect }: Props) {
  const { t } = useLang()
  if (!selection) {
    return (
      <div className="empty">
        <h2>{t.pickTitle}</h2>
        <p className="muted">{t.pickText}</p>
      </div>
    )
  }
  switch (selection.type) {
    case 'zone': {
      const zone = zoneById.get(selection.id)
      return zone ? <ZoneDetail zone={zone} onSelect={onSelect} /> : null
    }
    case 'fish':
      return <FishDetail id={selection.id} onSelect={onSelect} />
    case 'container':
      return <ContainerDetail id={selection.id} onSelect={onSelect} />
    case 'loot':
      return <LootDetail name={selection.name} onSelect={onSelect} />
  }
}
