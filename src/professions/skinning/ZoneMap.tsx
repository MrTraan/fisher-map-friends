import { useMemo, useState } from 'react'
import type { Beast } from '../../data/types'
import { beastName, zoneName } from '../../i18n/names'
import { useLang } from '../../i18n/useLang'
import { asset } from '../../lib/asset'
import type { ZoneMapProps } from '../types'
import { beastById, beastsIn } from './catalog'
import { Difficulty } from './Difficulty'
import { placesIn, type Place } from './places'
import { colourAt, levelingSkill, USEFUL, type Colour } from './rules'

const WIDTH = 1002, HEIGHT = 668 // of the zone map images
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
        x: (p.x / 100) * WIDTH, y: (p.y / 100) * HEIGHT, seen: p.seen, key: `${b.id}-${i}`, beast: b, colour, faded,
      }))
    })
    return all.sort((a, b) => Number(b.faded) - Number(a.faded)) // the ones that matter on top
  }, [zone.id, beastId, at])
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
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={t.mapOf(name)}>
          <image
            key={lang + zone.id}
            href={asset(`maps/zones/${lang}/${zone.id}.webp`)}
            width={WIDTH}
            height={HEIGHT}
            onError={(e) => (e.currentTarget.style.display = 'none')} // rather than a huge "broken image" sign
          />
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
          <p>{t.skinning.placesNote}</p>
        </div>
      )}
    </>
  )
}
