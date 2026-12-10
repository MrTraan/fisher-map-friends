import { useState } from 'react'
import { CONTINENT_ART, ZONE_POS } from '../data/mapArt'
import { MAP_IDS } from '../data/mapIds'
import type { Continent, Zone } from '../data/types'
import { ZONE_SHAPES } from '../data/zoneShapes'
import { continentName, zoneName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import { asset } from '../lib/asset'
import { zoneById } from '../lib/selection'
import { logItemName } from './names'
import type { LogEntry } from './readLog'
import { onContinent, spotsOf, tallyBeasts, tallyItems, type LogSpot } from './spots'

const WIDTH = 1002, HEIGHT = 668 // of the zone map images
const FLIP = 660 // labels of spots further right than this go on their left
const NAMED = 4 // items in a spot's label

const zonesWithMap = new Set(Object.values(MAP_IDS))

const spotKey = (s: LogSpot) => `${s.kind} ${s.x} ${s.y}`

/** A circle for catches, a diamond for skinned beasts, bigger the more of them there are. */
function Marker({ spot, scale, ...events }: { spot: LogSpot; scale: number; onMouseEnter?: () => void; onMouseLeave?: () => void }) {
  const r = scale * Math.min(26, 4 + 1.6 * Math.sqrt(spot.entries.length))
  return (
    <g className={`log-spot ${spot.kind}`} transform={`translate(${spot.x} ${spot.y})`} {...events}>
      {spot.kind === 'catch' ? <circle r={r} /> : <path d={`M0 ${-r * 1.2}L${r * 1.2} 0L0 ${r * 1.2}L${-r * 1.2} 0Z`} />}
    </g>
  )
}

/** The continents, with everything in the log on them. */
export function LogWorld({ entries, onZone }: { entries: LogEntry[]; onZone: (id: string) => void }) {
  const { lang, t } = useLang()
  const counts = new Map<string, number>()
  for (const e of entries) counts.set(e.zone, (counts.get(e.zone) ?? 0) + 1)
  return (
    <div className="art-maps">
      {(Object.keys(CONTINENT_ART) as Continent[]).map((continent) => {
        const art = CONTINENT_ART[continent]
        const title = continentName(continent, art.name, lang)
        const zones = [...counts.keys()].flatMap((id) => zoneById.get(id) ?? []).filter((z) => z.continent === continent && ZONE_POS[z.id])
        const here = new Set(zones.map((z) => z.id))
        return (
          <figure key={continent}>
            <figcaption>{title}</figcaption>
            <svg className="map art" viewBox={art.crop.join(' ')} role="group" aria-label={t.mapOf(title)}>
              <image
                href={asset(art.src)}
                width={art.width}
                height={art.height}
                onError={(e) => (e.currentTarget.style.display = 'none')} // rather than a huge "broken image" sign
              />
              {zones.map((z) => (
                <g
                  key={z.id}
                  className="log-zone"
                  tabIndex={0}
                  role="button"
                  aria-label={`${zoneName(z, lang)}, ${t.log.entries(counts.get(z.id)!, lang)}`}
                  onClick={() => onZone(z.id)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter' && e.key !== ' ') return
                    e.preventDefault()
                    onZone(z.id)
                  }}
                >
                  <path d={ZONE_SHAPES[z.id]} fillRule="evenodd" />
                </g>
              ))}
              <g className="log-overlay">
                {spotsOf(entries.filter((e) => here.has(e.zone)), onContinent, 5).map((s, i) => (
                  <Marker key={i} spot={s} scale={0.5} />
                ))}
                {zones.map((z) => (
                  <text key={z.id} className="log-label" x={ZONE_POS[z.id][0]} y={ZONE_POS[z.id][1]} textAnchor="middle">
                    {zoneName(z, lang)}
                    <tspan x={ZONE_POS[z.id][0]} dy={13}>
                      {counts.get(z.id)!.toLocaleString(lang)}
                    </tspan>
                  </text>
                ))}
              </g>
            </svg>
          </figure>
        )
      })}
    </div>
  )
}

/** The game's map of a zone, with everything logged there on it. */
export function LogZone({ zone, entries }: { zone: Zone; entries: LogEntry[] }) {
  const { lang, t } = useLang()
  const [hovered, setHovered] = useState<string | null>(null)
  if (!zonesWithMap.has(zone.id)) return <p className="muted">{t.log.noMap}</p>

  const spots = spotsOf(entries, (e) => (e.x === undefined || e.y === undefined ? null : [e.x * WIDTH, e.y * HEIGHT]), 12)
  const label = spots.find((s) => spotKey(s) === hovered)
  const flip = label !== undefined && label.x > FLIP
  const lines = label && [
    label.kind === 'catch' ? t.log.catches(label.entries.length, lang) : t.log.skins(label.entries.length, lang),
    ...(label.kind === 'catch' ? tallyItems(label.entries) : tallyBeasts(label.entries))
      .slice(0, NAMED)
      .map((l) => `${l.count} × ${logItemName(l, lang)}`),
  ]
  return (
    <div className="zone-map">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={t.mapOf(zoneName(zone, lang))}>
        <image
          key={lang + zone.id}
          href={asset(`maps/zones/${lang}/${zone.id}.webp`)}
          width={WIDTH}
          height={HEIGHT}
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
        {spots.map((s) => (
          <Marker key={spotKey(s)} spot={s} scale={1} onMouseEnter={() => setHovered(spotKey(s))} onMouseLeave={() => setHovered(null)} />
        ))}
        {label && lines && (
          <text className="place-label" y={Math.min(Math.max(label.y - 8, 16), HEIGHT - 17 * lines.length)} textAnchor={flip ? 'end' : 'start'}>
            {lines.map((line, i) => (
              <tspan key={i} className={i > 0 ? 'place-detail' : undefined} x={label.x + (flip ? -30 : 30)} dy={i > 0 ? 17 : 0}>
                {line}
              </tspan>
            ))}
          </text>
        )}
      </svg>
    </div>
  )
}
