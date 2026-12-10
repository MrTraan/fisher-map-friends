import { useMemo, useState } from 'react'
import { GameMap, MapLabel } from '../../components/GameMap'
import { MAP_HEIGHT, MAP_WIDTH } from '../../data/mapArt'
import type { PlacesById } from '../../data/types'
import { sourceName, zoneName } from '../../i18n/names'
import type { ZoneMapProps } from '../types'
import { range, type Source } from './catalog'
import { useGathering } from './context'
import { Difficulty } from './Difficulty'
import { merge, placesIn, type Place } from './places'
import { colourAt, levelingSkill, USEFUL, type Colour } from './rules'
import { bestSpots, SPOT_RADIUS } from './spots'

const NAMED = 3 // sources named for each spot

/** The colours, the best first. */
const BEST_FIRST: (Colour | null)[] = [...USEFUL, 'grey', 'red']

interface Dot extends Place {
  key: string
  /** What it stands for: what is picked if it is there, else what is best for the player. */
  main: Source
  seen: boolean
  /** Its difficulty at the player's skill, if they entered one. */
  colour: Colour | null
  faded: boolean
}

/** The game's map of one zone, with a dot at every place where something is known to be. */
export function ZoneMap({ zone, sourceId, skill, onSelect, placesById }: ZoneMapProps & { placesById: PlacesById }) {
  const { catalog, samePlace, spotSize, lang, t, own } = useGathering()
  const [hovered, setHovered] = useState<string | null>(null)
  const at = levelingSkill(skill)
  const picked = sourceId === undefined ? undefined : catalog.sourceById.get(sourceId)

  const places = useMemo(() => {
    const all = placesIn(placesById, catalog.sourcesIn(zone.id), zone.id, samePlace)
    return catalog.type === 'node' ? merge(all) : all
  }, [placesById, catalog, zone.id, samePlace])

  const dots = useMemo(() => {
    const colourOf = (s: Source) => (at === null ? null : colourAt(s.skill, at))
    const all = places.map((p, i): Dot => {
      const best = [...p.found].sort((a, b) => BEST_FIRST.indexOf(colourOf(a.source)) - BEST_FIRST.indexOf(colourOf(b.source)))
      const { source: main, seen } = p.found.find((f) => f.source.id === sourceId) ?? best[0]
      const colour = colourOf(main)
      const faded = sourceId === undefined ? colour !== null && !USEFUL.includes(colour) : main.id !== sourceId
      return { ...p, key: `${i}`, main, seen, colour, faded }
    })
    return all.sort((a, b) => Number(b.faded) - Number(a.faded)) // the ones that matter on top
  }, [places, sourceId, at])
  // Where to go, unless one thing is picked: its few dots say that already.
  const spots = useMemo(() => (at === null || sourceId !== undefined ? [] : bestSpots(places, at, spotSize)), [places, sourceId, at, spotSize])
  const label = dots.find((d) => d.key === hovered)

  /** A dot's label: what is there, then what is worth knowing about it. */
  const linesOf = ({ found, seen }: Dot) =>
    found.flatMap(({ source }, i) => [
      sourceName(source, lang),
      [
        source.levels ? own.level(range(source.levels)) : own.skill(source.skill),
        at !== null && own.colours[colourAt(source.skill, at)],
        !seen && i === found.length - 1 && own.classicData,
      ].filter(Boolean).join(' · '),
    ])

  const name = zoneName(zone, lang)
  return (
    <>
      <div className="zone-map-bar">
        <button type="button" onClick={() => onSelect(picked ? { type: catalog.type, id: picked.id } : null)}>
          ‹ {t.worldMap}
        </button>
        <h2>
          {picked ? (
            <button type="button" className="link" title={own.showAll} onClick={() => onSelect({ type: 'zone', id: zone.id })}>
              {name}
            </button>
          ) : (
            name
          )}
          {picked && <span> › {sourceName(picked, lang)}</span>}
        </h2>
      </div>

      <GameMap zone={zone}>
        {spots.map((s, i) => (
          <circle key={i} className="spot" cx={s.x} cy={s.y} r={SPOT_RADIUS} />
        ))}
        {dots.map((d) => (
          <g
            key={d.key}
            className={['place', d.colour ?? 'plain', d.seen ? 'seen' : 'classic', d.faded ? 'faded' : ''].join(' ')}
            onMouseEnter={() => setHovered(d.key)}
            onMouseLeave={() => setHovered(null)}
            onClick={() => onSelect({ type: catalog.type, id: d.main.id, zone: zone.id })}
          >
            <circle className="halo" cx={d.x} cy={d.y} r={picked ? 16 : 10} />
            <circle className="core" cx={d.x} cy={d.y} r={d.faded ? 2.5 : picked ? 6 : 4} />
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
        {label && <MapLabel x={label.x} y={label.y} gap={13} lines={linesOf(label)} />}
      </GameMap>

      {spots.length > 0 && at !== null && (
        <section className="spots">
          <h3>{own.spotsAt(at)}</h3>
          <ol>
            {spots.map((s, i) => (
              <li key={i}>
                <b aria-hidden="true">{i + 1}</b>
                <span className="spot-place" title={own.spotPlace}>
                  {Math.round((s.x / MAP_WIDTH) * 100)}, {Math.round((s.y / MAP_HEIGHT) * 100)}
                </span>
                <span className="difficulties">
                  {USEFUL.filter((c) => s.colours[c] > 0).map((c) => (
                    <Difficulty key={c} colour={c}>
                      {s.colours[c]} {own.coloursMany[c]}
                    </Difficulty>
                  ))}
                </span>
                <span className="muted">
                  {s.sources.slice(0, NAMED).map((b) => sourceName(b, lang)).join(', ')}
                  {s.sources.length > NAMED && ` ${own.andMore(s.sources.length - NAMED)}`}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {dots.length === 0 ? (
        <p className="muted small">{own.nothingHere}</p>
      ) : (
        <div className="place-key muted small">
          <span className="difficulties">
            <span className="difficulty">
              <i className="dot filled" aria-hidden="true" />
              {own.seenPlace}
            </span>
            <span className="difficulty">
              <i className="dot hollow" aria-hidden="true" />
              {own.classicPlace}
            </span>
            {at !== null && USEFUL.map((c) => <Difficulty key={c} colour={c} />)}
            {picked ? <span>{own.fadedOthers}</span> : at !== null && <span>{own.fadedPlaces}</span>}
          </span>
          <p>
            {own.placesNote}
            {skill === null && !picked && ` ${own.spotsHint}`}
          </p>
        </div>
      )}
    </>
  )
}
