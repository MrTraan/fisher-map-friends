import { Fragment, type ReactNode } from 'react'
import { BarRow } from '../../components/BarRow'
import { ZoneLink } from '../../components/ZoneLink'
import type { Beast, Zone } from '../../data/types'
import { npcUrl } from '../../data/wowhead'
import { beastName, zoneName, zoneNote } from '../../i18n/names'
import { useLang } from '../../i18n/useLang'
import { zoneById } from '../../lib/selection'
import type { PanelProps } from '../types'
import { beastById, beastsIn, bestZones, coloursIn, leatherIn, leatherOf, LEATHERS, levelRange, PATH, places, range, seenInForever, zonesOf, type PathStep } from './catalog'
import { Difficulty } from './Difficulty'
import { LeatherDetail, LeatherLink, LeatherSection } from './Leather'
import { colourAt, levelingSkill, MAX_SKILL, orangePerPoint, steps, USEFUL, type Colour } from './rules'

type OnSelect = PanelProps['onSelect']

const BEST = 6 // zones listed for the player's skill

/** The skills at which a beast gives points, on a bar from 1 to 300, with a mark at the player's. */
function SkillStrip({ beast, skill }: { beast: Beast; skill: number | null }) {
  const s = steps(beast)
  const pct = (v: number) => (100 * Math.min(v, MAX_SKILL)) / MAX_SKILL
  const bands: [Colour, number, number][] = [
    ['orange', s.orange === 1 ? 0 : s.orange, s.yellow],
    ['yellow', s.yellow, s.green],
    ['green', s.green, s.grey],
  ]
  return (
    <div className="strip" aria-hidden="true">
      {bands.map(([colour, from, to]) => (
        <i key={colour} className={colour} style={{ left: `${pct(from)}%`, width: `${pct(to) - pct(from)}%` }} />
      ))}
      {skill !== null && <b style={{ left: `${pct(skill)}%` }} />}
    </div>
  )
}

/** How many beasts of each useful colour a zone has: "● 40 orange ● 12 yellow". */
function ColourCounts({ zoneId, skill }: { zoneId: string; skill: number }) {
  const { t } = useLang()
  const count = coloursIn(zoneId, skill)
  return (
    <span className="difficulties">
      {USEFUL.filter((c) => count[c] > 0).map((c) => (
        <Difficulty key={c} colour={c}>
          {count[c]} {t.skinning.coloursMany[c]}
        </Difficulty>
      ))}
    </span>
  )
}

function Stats({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <div className="stats">
      {items.map(([label, value]) => (
        <div key={label} className="stat">
          <span className="stat-label">{label}</span>
          <span className="stat-value">{value}</span>
        </div>
      ))}
    </div>
  )
}

function BeastRow({ beast, zoneId, skill, onSelect }: { beast: Beast; zoneId: string; skill: number | null; onSelect: OnSelect }) {
  const { lang, t } = useLang()
  const s = steps(beast)
  const colour = skill === null ? null : colourAt(beast, skill)
  return (
    <li className={`share-row ${colour === 'red' || colour === 'grey' ? 'useless' : ''}`}>
      <div className="share-head">
        <span className="share-name">
          <button type="button" className="link" onClick={() => onSelect({ type: 'beast', id: beast.id, zone: zoneId })}>
            {beastName(beast, lang)}
          </button>
          {beast.elite && <span className="tag">{t.skinning.elite}</span>}
        </span>
        <span className="share-value">{t.skinning.level(range(beast.levels))}</span>
      </div>
      <SkillStrip beast={beast} skill={skill} />
      <div className="share-detail">
        {colour && (
          <>
            <Difficulty colour={colour} /> ·{' '}
          </>
        )}
        {t.skinning.skillFromTo(s.orange, s.grey)} · {t.skinning.places(places(beast, zoneId))}
        {!seenInForever(beast, zoneId) && <span className="few"> · {t.skinning.classicData}</span>}
      </div>
    </li>
  )
}

function ZoneDetail({ zone, skill, onSelect }: { zone: Zone; skill: number | null; onSelect: OnSelect }) {
  const { lang, t } = useLang()
  const beasts = beastsIn(zone.id)
  const note = zoneNote(zone, lang)
  const at = levelingSkill(skill)
  const useful = at !== null && USEFUL.some((c) => coloursIn(zone.id, at)[c] > 0)
  return (
    <>
      <p className="kind">{zone.isNew ? t.zoneNew : t.zone}</p>
      <h2>{zoneName(zone, lang)}</h2>
      {beasts.length > 0 && (
        <Stats
          items={[
            [t.skinning.beastLevels, range(levelRange(beasts))],
            [t.skinning.skillNeeded, range([Math.min(...beasts.map((b) => steps(b).orange)), Math.max(...beasts.map((b) => steps(b).orange))])],
          ]}
        />
      )}
      {zone.side && <p className="muted small">{t.skinning.sides[zone.side]}</p>}
      {note && <p className="muted small">{note}</p>}
      {at !== null && beasts.length > 0 && (
        <p className="small">
          {t.skinning.atSkill(at)} {useful ? <ColourCounts zoneId={zone.id} skill={at} /> : t.skinning.nothingForYou}
        </p>
      )}
      {beasts.length > 0 && <LeatherSection leather={leatherIn(zone.id)} note={t.skinning.leatherNote} onSelect={onSelect} />}
      <section>
        <h3>{t.skinning.beastsHeading}</h3>
        {beasts.length === 0 ? (
          <p className="muted">{t.skinning.noBeastsYet}</p>
        ) : (
          <>
            <p className="muted small strip-key">{skill === null ? t.skinning.stripKey : t.skinning.stripKeyAt}</p>
            <ul className="share-list">
              {beasts.map((b) => (
                <BeastRow key={b.id} beast={b} zoneId={zone.id} skill={skill} onSelect={onSelect} />
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  )
}

function BeastDetail({ beast, skill, onSelect }: { beast: Beast; skill: number | null; onSelect: OnSelect }) {
  const { lang, t } = useLang()
  const s = steps(beast)
  const zones = zonesOf(beast)
  const bands: [Colour, number, number][] = [
    ['orange', s.orange, s.yellow],
    ['yellow', s.yellow, s.green],
    ['green', s.green, s.grey],
  ]
  return (
    <>
      <p className="kind">{beast.elite ? t.skinning.eliteBeast : t.kindBeast}</p>
      <h2>{beastName(beast, lang)}</h2>
      <a className="wowhead" href={npcUrl(beast.id, lang)} target="_blank" rel="noreferrer">
        {t.viewOnWowhead}
      </a>
      <Stats items={[[t.skinning.levelLabel, range(beast.levels)], [t.skinning.skillNeeded, s.orange]]} />
      <section>
        <h3>{t.skinning.pointsHeading}</h3>
        <SkillStrip beast={beast} skill={skill} />
        <ul className="rows bands">
          {bands.filter(([, from]) => from < MAX_SKILL).map(([colour, from, to]) => (
            <li key={colour}>
              <Difficulty colour={colour} />
              <span>{range([from, Math.min(to, MAX_SKILL) - 1])}</span>
            </li>
          ))}
        </ul>
        {skill !== null && (
          <p className="small">
            {t.skinning.atSkill(skill)} <Difficulty colour={colourAt(beast, skill)} />
          </p>
        )}
      </section>
      <LeatherSection
        leather={leatherOf(beast)}
        note={beast.skinsGuessed ? t.skinning.leatherGuess : t.skinning.leatherNote}
        onSelect={onSelect}
      />
      <section>
        <h3>{t.skinning.whereHeading(zones.length)}</h3>
        <ul className="share-list">
          {zones.map((z) => (
            <BarRow
              key={z.id}
              name={<ZoneLink zone={z} onSelect={() => onSelect({ type: 'beast', id: beast.id, zone: z.id })} />}
              value={places(beast, z.id)}
              bar={places(beast, z.id) / places(beast, zones[0].id)}
              detail={
                <>
                  {t.skinning.places(places(beast, z.id))}
                  {!seenInForever(beast, z.id) && <span className="few"> · {t.skinning.classicData}</span>}
                </>
              }
            />
          ))}
        </ul>
      </section>
    </>
  )
}

function Step({ step, current, onSelect }: { step: PathStep; current: boolean; onSelect: OnSelect }) {
  const { t } = useLang()
  const groups = (['alliance', 'horde', 'both'] as const).filter((g) => step[g].length > 0)
  return (
    <li className={current ? 'step current' : 'step'} aria-current={current ? 'step' : undefined}>
      <div className="share-head">
        <span className="step-skill">
          {step.from}–{step.to}
        </span>
        <span className="muted small">{t.skinning.beastsOfLevel(range(step.levels))}</span>
      </div>
      <dl>
        {groups.map((g) => (
          <Fragment key={g}>
            {groups.length > 1 && <dt>{t.skinning.groups[g]}</dt>}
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
      {step.train && <p className="trainer">{t.skinning.train(step.train.at, t.skinning.ranks[step.train.rank], step.train.cap)}</p>}
    </li>
  )
}

/** With nothing picked: the best zones for the player's skill, then the way from 1 to 300. */
function Guide({ skill, onSelect }: { skill: number | null; onSelect: OnSelect }) {
  const { t } = useLang()
  const at = levelingSkill(skill)
  return (
    <div className="empty">
      {at !== null ? (
        <>
          <h2>{t.skinning.bestAt(at)}</h2>
          <p className="muted small">{t.skinning.perPoint(orangePerPoint(at))}</p>
          <ul className="share-list">
            {bestZones(at).slice(0, BEST).map(({ zone, worth }) => (
              <BarRow
                key={zone.id}
                name={<ZoneLink zone={zone} onSelect={onSelect} />}
                value={zone.side && <span className="muted small">{t.skinning.groups[zone.side]}</span>}
                bar={worth}
                detail={<ColourCounts zoneId={zone.id} skill={at} />}
              />
            ))}
          </ul>
        </>
      ) : (
        <>
          <h2>{t.skinning.guideTitle}</h2>
          <p className="muted">{skill === null ? t.skinning.guideText : t.skinning.maxed}</p>
        </>
      )}
      <section>
        <h3>{t.skinning.pathHeading}</h3>
        <ol className="path">
          {PATH.map((step) => (
            <Step key={step.from} step={step} current={at !== null && at >= step.from && at < step.to} onSelect={onSelect} />
          ))}
        </ol>
      </section>
      <section>
        <h3>{t.skinning.leatherWhere}</h3>
        <ul className="chips">
          {LEATHERS.slice(0, 5).map((name) => (
            <li key={name}>
              <LeatherLink name={name} onSelect={onSelect} />
            </li>
          ))}
        </ul>
        <p className="muted small leather-note">{t.skinning.leatherMore}</p>
      </section>
    </div>
  )
}

export function SkinningPanel({ selection, skill, onSelect }: PanelProps) {
  if (selection?.type === 'zone') {
    const zone = zoneById.get(selection.id)
    if (zone) return <ZoneDetail zone={zone} skill={skill} onSelect={onSelect} />
  }
  if (selection?.type === 'beast') {
    const beast = beastById.get(selection.id)
    if (beast) return <BeastDetail beast={beast} skill={skill} onSelect={onSelect} />
  }
  if (selection?.type === 'loot') return <LeatherDetail name={selection.name} onSelect={onSelect} />
  return <Guide skill={skill} onSelect={onSelect} />
}
