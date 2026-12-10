import { Fragment } from 'react'
import { BarRow } from '../../components/BarRow'
import { ItemIcon } from '../../components/ItemIcon'
import { Stats } from '../../components/Stats'
import { ZoneLink } from '../../components/ZoneLink'
import type { Zone } from '../../data/types'
import { sourceName, zoneName, zoneNote } from '../../i18n/names'
import { zoneById } from '../../lib/selection'
import type { PanelProps } from '../types'
import { levelRange, range, skillRange, type PathStep, type Source } from './catalog'
import { useGathering } from './context'
import { Difficulty } from './Difficulty'
import { LootDetail, LootLink, LootSection } from './Loot'
import { bandsOf, colourAt, levelingSkill, MAX_SKILL, steps, USEFUL } from './rules'

type OnSelect = PanelProps['onSelect']

const BEST = 6 // zones listed for the player's skill

/** The skills at which something gives points, on a bar from 1 to 300, with a mark at the player's. */
function SkillStrip({ needed, skill }: { needed: number; skill: number | null }) {
  const pct = (v: number) => (v === 1 ? 0 : (100 * Math.min(v, MAX_SKILL)) / MAX_SKILL)
  return (
    <div className="strip" aria-hidden="true">
      {bandsOf(needed).map(([colour, from, to]) => (
        <i key={colour} className={colour} style={{ left: `${pct(from)}%`, width: `${pct(to) - pct(from)}%` }} />
      ))}
      {skill !== null && <b style={{ left: `${pct(skill)}%` }} />}
    </div>
  )
}

/** How much of each useful colour a zone has: "● 40 orange ● 12 yellow". */
function ColourCounts({ zoneId, skill }: { zoneId: string; skill: number }) {
  const { catalog, own } = useGathering()
  const count = catalog.coloursIn(zoneId, skill)
  return (
    <span className="difficulties">
      {USEFUL.filter((c) => count[c] > 0).map((c) => (
        <Difficulty key={c} colour={c}>
          {Math.ceil(count[c])} {own.coloursMany[c]}
        </Difficulty>
      ))}
    </span>
  )
}

/** "12 known places", and whether they are all from Classic. */
function Places({ source, zoneId }: { source: Source; zoneId: string }) {
  const { own } = useGathering()
  const { places, seen } = source.zones[zoneId]
  return (
    <>
      {own.places(places)}
      {!seen && <span className="few"> · {own.classicData}</span>}
    </>
  )
}

/** One of the things that a zone has. */
function SourceRow({ source, zoneId, skill, onSelect }: { source: Source; zoneId: string; skill: number | null; onSelect: OnSelect }) {
  const { catalog, lang, own } = useGathering()
  const { grey } = steps(source.skill)
  const colour = skill === null ? null : colourAt(source.skill, skill)
  return (
    <li className={`share-row ${colour === 'red' || colour === 'grey' ? 'useless' : ''}`}>
      <div className="share-head">
        <span className="share-name">
          <button type="button" className="link" onClick={() => onSelect({ type: catalog.type, id: source.id, zone: zoneId })}>
            {source.item && <ItemIcon name={source.item} />}
            {sourceName(source, lang)}
          </button>
          {source.elite && <span className="tag">{own.elite}</span>}
        </span>
        <span className="share-value">{source.levels ? own.level(range(source.levels)) : own.skill(source.skill)}</span>
      </div>
      <SkillStrip needed={source.skill} skill={skill} />
      <div className="share-detail">
        {colour && (
          <>
            <Difficulty colour={colour} /> ·{' '}
          </>
        )}
        {source.levels ? <>{own.skillFromTo(source.skill, grey)} · </> : grey <= MAX_SKILL && <>{own.greyAt(grey)} · </>}
        <Places source={source} zoneId={zoneId} />
      </div>
    </li>
  )
}

function ZoneDetail({ zone, skill, onSelect }: { zone: Zone; skill: number | null; onSelect: OnSelect }) {
  const { catalog, lang, t, own } = useGathering()
  const sources = catalog.sourcesIn(zone.id)
  const note = zoneNote(zone, lang)
  const at = levelingSkill(skill)
  const useful = at !== null && USEFUL.some((c) => catalog.coloursIn(zone.id, at)[c] > 0)
  const beasts = sources.some((s) => s.levels)
  const needed: [string, string] = [own.skillNeeded, range(skillRange(sources))]
  const loot = <LootSection loot={sources.length > 0 ? catalog.lootIn(zone.id) : []} note={own.lootNote} onSelect={onSelect} />
  return (
    <>
      <p className="kind">{zone.isNew ? t.zoneNew : t.kinds.zone}</p>
      <h2>{zoneName(zone, lang)}</h2>
      {sources.length > 0 && (
        <Stats
          items={beasts ? [[own.beastLevels, range(levelRange(sources))], needed] : [needed, [own.knownPlaces, Math.round(catalog.amountIn(zone.id))]]}
        />
      )}
      {zone.side && <p className="muted small">{own.sides[zone.side]}</p>}
      {note && <p className="muted small">{note}</p>}
      {at !== null && sources.length > 0 && (
        <p className="small">
          {own.atSkill(at)} {useful ? <ColourCounts zoneId={zone.id} skill={at} /> : own.nothingForYou}
        </p>
      )}
      {beasts && loot}
      <section>
        <h3>{own.heading}</h3>
        {sources.length === 0 ? (
          <p className="muted">{own.nothingHere}</p>
        ) : (
          <>
            <p className="muted small strip-key">{skill === null ? own.stripKey : own.stripKeyAt}</p>
            <ul className="share-list">
              {sources.map((s) => (
                <SourceRow key={s.id} source={s} zoneId={zone.id} skill={skill} onSelect={onSelect} />
              ))}
            </ul>
          </>
        )}
      </section>
      {!beasts && loot}
    </>
  )
}

function SourceDetail({ source, skill, onSelect }: { source: Source; skill: number | null; onSelect: OnSelect }) {
  const { catalog, lang, t, own, url } = useGathering()
  const zones = catalog.zonesOf(source)
  const places = (z: Zone) => source.zones[z.id].places
  return (
    <>
      <p className="kind">{source.elite ? own.eliteBeast : t.kinds[catalog.kind]}</p>
      {source.item ? (
        <h2 className="title">
          <ItemIcon name={source.item} large />
          {sourceName(source, lang)}
        </h2>
      ) : (
        <h2>{sourceName(source, lang)}</h2>
      )}
      <a className="wowhead" href={url(source.id, lang)} target="_blank" rel="noreferrer">
        {t.viewOnWowhead}
      </a>
      <Stats
        items={[...(source.levels ? [[own.levelLabel, range(source.levels)] as [string, string]] : []), [own.skillNeeded, source.skill]]}
      />
      <section>
        <h3>{own.pointsHeading}</h3>
        <SkillStrip needed={source.skill} skill={skill} />
        <ul className="rows bands">
          {bandsOf(source.skill).filter(([, from]) => from < MAX_SKILL).map(([colour, from, to]) => (
            <li key={colour}>
              <Difficulty colour={colour} />
              <span>{range([from, Math.min(to, MAX_SKILL) - 1])}</span>
            </li>
          ))}
        </ul>
        {skill !== null && (
          <p className="small">
            {own.atSkill(skill)} <Difficulty colour={colourAt(source.skill, skill)} />
          </p>
        )}
      </section>
      <LootSection loot={catalog.lootOf(source)} note={source.givesGuessed ? own.lootGuess : own.lootNote} onSelect={onSelect} />
      <section>
        <h3>{own.whereHeading(zones.length)}</h3>
        <ul className="share-list">
          {zones.map((z) => (
            <BarRow
              key={z.id}
              name={<ZoneLink zone={z} onSelect={() => onSelect({ type: catalog.type, id: source.id, zone: z.id })} />}
              value={places(z)}
              bar={places(z) / places(zones[0])}
              detail={<Places source={source} zoneId={z.id} />}
            />
          ))}
        </ul>
      </section>
    </>
  )
}

function Step({ step, current, onSelect }: { step: PathStep; current: boolean; onSelect: OnSelect }) {
  const { catalog, lang, own, levelForSkill } = useGathering()
  const groups = (['alliance', 'horde', 'both'] as const).filter((g) => step[g].length > 0)
  return (
    <li className={current ? 'step current' : 'step'} aria-current={current ? 'step' : undefined}>
      <div className="share-head">
        <span className="step-skill">
          {step.from}–{step.to}
        </span>
        {levelForSkill && (
          <span className="muted small">
            {own.ofLevel(range([step.from === 1 ? 1 : levelForSkill(step.from), levelForSkill(step.to)]))}
          </span>
        )}
      </div>
      {!levelForSkill && (
        <p className="step-sources small">
          {step.sources.map((s, i) => (
            <Fragment key={s.id}>
              {i > 0 && ', '}
              <button type="button" className="link" onClick={() => onSelect({ type: catalog.type, id: s.id })}>
                {sourceName(s, lang)}
              </button>
              <span className="muted"> {s.skill}</span>
            </Fragment>
          ))}
        </p>
      )}
      <dl>
        {groups.map((g) => (
          <Fragment key={g}>
            {groups.length > 1 && <dt>{own.groups[g]}</dt>}
            <dd>
              {step[g].map((z, i) => (
                <Fragment key={z.id}>
                  {i > 0 && ', '}
                  <ZoneLink zone={z} onSelect={onSelect} />
                </Fragment>
              ))}
            </dd>
          </Fragment>
        ))}
      </dl>
      {step.train && <p className="trainer">{own.train(step.train.at, own.ranks[step.train.rank], step.train.cap)}</p>}
    </li>
  )
}

/** With nothing picked: the best zones for the player's skill, then the way from 1 to 300. */
function Guide({ skill, onSelect }: { skill: number | null; onSelect: OnSelect }) {
  const { catalog, own, orangePerPoint } = useGathering()
  const at = levelingSkill(skill)
  return (
    <div className="empty">
      {at !== null ? (
        <>
          <h2>{own.bestAt(at)}</h2>
          {orangePerPoint && <p className="muted small">{own.perPoint(orangePerPoint(at))}</p>}
          <ul className="share-list">
            {catalog.bestZones(at).slice(0, BEST).map(({ zone, worth }) => (
              <BarRow
                key={zone.id}
                name={<ZoneLink zone={zone} onSelect={onSelect} />}
                value={zone.side && <span className="muted small">{own.groups[zone.side]}</span>}
                bar={worth}
                detail={<ColourCounts zoneId={zone.id} skill={at} />}
              />
            ))}
          </ul>
        </>
      ) : (
        <>
          <h2>{own.guideTitle}</h2>
          <p className="muted">{skill === null ? own.guideText : own.maxed}</p>
        </>
      )}
      <section>
        <h3>{own.pathHeading}</h3>
        <ol className="path">
          {catalog.path.map((step) => (
            <Step key={step.from} step={step} current={at !== null && at >= step.from && at < step.to} onSelect={onSelect} />
          ))}
        </ol>
      </section>
      {catalog.mainItems.length > 0 && (
        <section>
          <h3>{own.lootWhere}</h3>
          <ul className="chips">
            {catalog.mainItems.map((name) => (
              <li key={name}>
                <LootLink name={name} onSelect={onSelect} />
              </li>
            ))}
          </ul>
          <p className="muted small leather-note">{own.lootMore}</p>
        </section>
      )}
    </div>
  )
}

export function GatheringPanel({ selection, skill, onSelect }: PanelProps) {
  const { catalog } = useGathering()
  if (selection?.type === 'zone') {
    const zone = zoneById.get(selection.id)
    if (zone) return <ZoneDetail zone={zone} skill={skill} onSelect={onSelect} />
  }
  if (selection?.type === catalog.type) {
    const source = catalog.sourceById.get(selection.id)
    if (source) return <SourceDetail source={source} skill={skill} onSelect={onSelect} />
  }
  if (selection?.type === 'loot') return <LootDetail name={selection.name} onSelect={onSelect} />
  return <Guide skill={skill} onSelect={onSelect} />
}
