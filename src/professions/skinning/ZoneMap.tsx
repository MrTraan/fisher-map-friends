import { useMemo, useState } from 'react'
import type { Beast } from '../../data/types'
import { beastName, zoneName } from '../../i18n/names'
import { useLang } from '../../i18n/useLang'
import { asset } from '../../lib/asset'
import type { ZoneMapProps } from '../types'
import { beastById, beastsIn } from './catalog'
import { Difficulty } from './Difficulty'
import { MAP_HEIGHT, MAP_WIDTH, placesIn, type Place } from './places'
import { colourAt, levelingSkill, USEFUL, type Colour } from './rules'
import { bestSpots, SPOT_RADIUS } from './spots'

const NAMED = 3 // beasts named for each spot
const FLIP = 700 // labels of dots further right than this go on their left

interface Dot extends Place {
  key: string
  beast: Beast
  /** Its difficulty at the player's skill, if they entered one. */
  colour: Colour | null
  faded: boolean
}

/** The game's map of one zone, with a dot at every place its beasts are known at. */
export function ZoneMap({ zone, beastId, skill, onSelect }: ZoneMapProps) {
  const { lang, t } = useLang()
  const [hovered, setHovered] = useState<string | null>(null)
  const at = levelingSkill(skill)
  const beast = beastId === undefined ? undefined : beastById.get(beastId)

  const dots = useMemo(() => {
    const all = beastsIn(zone.id).flatMap((b): Dot[] => {
      const colour = at === null ? null : colourAt(b, at)
      const faded = beastId === undefined ? colour !== null && !USEFUL.includes(colour) : b.id !== beastId
      return placesIn(b.id, zone.id).map((p, i) => ({
        x: (p.x / 100) * MAP_WIDTH, y: (p.y / 100) * MAP_HEIGHT, seen: p.seen, key: `${b.id}-${i}`, beast: b, colour, faded,
      }))
    })
    return all.sort((a, b) => Number(b.faded) - Number(a.faded)) // the ones that matter on top
  }, [zone.id, beastId, at])
  // Where to go, unless one beast is picked: its few dots say that already.
  const spots = useMemo(() => (at === null || beastId !== undefined ? [] : bestSpots(zone.id, at)), [zone.id, beastId, at])
  const label = dots.find((d) => d.key === hovered)

  const name = zoneName(zone, lang)
  const flip = label !== undefined && label.x > FLIP
  return (
    <>
      <div className="zone-map-bar">
        <button type="button" onClick={() => onSelect(beast ? { type: 'beast', id: beast.id } : null)}>
          ‹ {t.skinning.worldMap}
        </button>
        <h2>
          {beast ? (
            <button type="button" className="link" title={t.skinning.showAll} onClick={() => onSelect({ type: 'zone', id: zone.id })}>
              {name}
            </button>
          ) : (
            name
          )}
          {beast && <span> › {beastName(beast, lang)}</span>}
        </h2>
      </div>

      <div className="zone-map">
        <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="img" aria-label={t.mapOf(name)}>
          <image
            key={lang + zone.id}
            href={asset(`maps/zones/${lang}/${zone.id}.webp`)}
            width={MAP_WIDTH}
            height={MAP_HEIGHT}
            onError={(e) => (e.currentTarget.style.display = 'none')} // rather than a huge "broken image" sign
          />
          {spots.map((s, i) => (
            <circle key={i} className="spot" cx={s.x} cy={s.y} r={SPOT_RADIUS} />
          ))}
          {dots.map((d) => (
            <g
              key={d.key}
              className={['place', d.colour ?? 'plain', d.seen ? 'seen' : 'classic', d.faded ? 'faded' : ''].join(' ')}
              onMouseEnter={() => setHovered(d.key)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelect({ type: 'beast', id: d.beast.id, zone: zone.id })}
            >
              <circle className="halo" cx={d.x} cy={d.y} r={beast ? 16 : 10} />
              <circle className="core" cx={d.x} cy={d.y} r={d.faded ? 2.5 : beast ? 6 : 4} />
            </g>
          ))}
          {spots.map((s, i) => (
            <g key={i} className="spot-number" transform={`translate(${s.x} ${Math.max(s.y - SPOT_RADIUS, 14)})`}>
              <circle r={12} />
              <text y={5} textAnchor="middle">
                {i + 1}
              </text>
            </g>
          ))}
          {label && (
            <text className="place-label" x={label.x + (flip ? -13 : 13)} y={Math.max(label.y, 16)} textAnchor={flip ? 'end' : 'start'}>
              {beastName(label.beast, lang)}
              <tspan className="place-detail" x={label.x + (flip ? -13 : 13)} dy={17}>
                {[
                  t.skinning.level(label.beast.levels[0] === label.beast.levels[1] ? `${label.beast.levels[0]}` : label.beast.levels.join('–')),
                  label.colour && t.skinning.colours[label.colour],
                  !label.seen && t.skinning.classicData,
                ].filter(Boolean).join(' · ')}
              </tspan>
            </text>
          )}
        </svg>
      </div>

      {spots.length > 0 && at !== null && (
        <section className="spots">
          <h3>{t.skinning.spotsAt(at)}</h3>
          <ol>
            {spots.map((s, i) => (
              <li key={i}>
                <b aria-hidden="true">{i + 1}</b>
                <span className="spot-place" title={t.skinning.spotPlace}>
                  {Math.round((s.x / MAP_WIDTH) * 100)}, {Math.round((s.y / MAP_HEIGHT) * 100)}
                </span>
                <span className="difficulties">
                  {USEFUL.filter((c) => s.colours[c] > 0).map((c) => (
                    <Difficulty key={c} colour={c}>
                      {s.colours[c]} {t.skinning.coloursMany[c]}
                    </Difficulty>
                  ))}
                </span>
                <span className="muted">
                  {s.beasts.slice(0, NAMED).map((b) => beastName(b, lang)).join(', ')}
                  {s.beasts.length > NAMED && ` ${t.skinning.andMore(s.beasts.length - NAMED)}`}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {dots.length === 0 ? (
        <p className="muted small">{t.skinning.noBeastsYet}</p>
      ) : (
        <div className="place-key muted small">
          <span className="difficulties">
            <span className="difficulty">
              <i className="dot filled" aria-hidden="true" />
              {t.skinning.seenPlace}
            </span>
            <span className="difficulty">
              <i className="dot hollow" aria-hidden="true" />
              {t.skinning.classicPlace}
            </span>
            {at !== null && USEFUL.map((c) => <Difficulty key={c} colour={c} />)}
            {beast ? <span>{t.skinning.fadedOthers}</span> : at !== null && <span>{t.skinning.fadedPlaces}</span>}
          </span>
          <p>
            {t.skinning.placesNote}
            {skill === null && !beast && ` ${t.skinning.spotsHint}`}
          </p>
        </div>
      )}
    </>
  )
}
