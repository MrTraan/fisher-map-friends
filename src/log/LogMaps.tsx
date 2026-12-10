import { useState } from 'react'
import { ContinentMaps, ZoneButton } from '../components/ContinentMaps'
import { GameMap, MapLabel } from '../components/GameMap'
import { MAP_HEIGHT, MAP_WIDTH, ZONE_POS } from '../data/mapArt'
import { MAP_IDS } from '../data/mapIds'
import type { Zone } from '../data/types'
import { ZONE_SHAPES } from '../data/zoneShapes'
import { zoneName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import { zoneById } from '../lib/selection'
import { logItemName } from './names'
import type { LogEntry, LogKind } from './readLog'
import { onContinent, spotsOf, tallyItems, tallySources, type LogSpot } from './spots'

const NAMED = 4 // items in a spot's label

const zonesWithMap = new Set(Object.values(MAP_IDS))

const spotKey = (s: LogSpot) => `${s.kind} ${s.x} ${s.y}`

/** The shape of each kind, about as big as a circle of radius 1. */
const SHAPES: Record<LogKind, string> = {
  catch: 'M-1 0A1 1 0 1 1 1 0A1 1 0 1 1 -1 0Z', // circle
  skin: 'M0 -1.2L1.2 0L0 1.2L-1.2 0Z', // diamond
  mine: 'M-0.9 -0.9H0.9V0.9H-0.9Z', // square
  herb: 'M0 -1.2L1.2 0.9H-1.2Z', // triangle
}

/** A mark for what was logged at a spot, bigger the more there is. */
function Marker({ spot, scale, ...events }: { spot: LogSpot; scale: number; onMouseEnter?: () => void; onMouseLeave?: () => void }) {
  const r = scale * Math.min(26, 4 + 1.6 * Math.sqrt(spot.entries.length))
  return (
    <g className={`log-spot ${spot.kind}`} transform={`translate(${spot.x} ${spot.y}) scale(${r})`} {...events}>
      <path d={SHAPES[spot.kind]} />
    </g>
  )
}

/** The continents, with everything in the log on them. */
export function LogWorld({ entries, onZone }: { entries: LogEntry[]; onZone: (id: string) => void }) {
  const { lang, t } = useLang()
  const counts = new Map<string, number>()
  for (const e of entries) counts.set(e.zone, (counts.get(e.zone) ?? 0) + 1)
  return (
    <ContinentMaps>
      {(continent) => {
        const zones = [...counts.keys()].flatMap((id) => zoneById.get(id) ?? []).filter((z) => z.continent === continent && ZONE_POS[z.id])
        const here = new Set(zones.map((z) => z.id))
        return (
          <>
            {zones.map((z) => (
              <ZoneButton
                key={z.id}
                className="log-zone"
                label={`${zoneName(z, lang)}, ${t.log.entries(counts.get(z.id)!, lang)}`}
                onPick={() => onZone(z.id)}
              >
                <path d={ZONE_SHAPES[z.id]} fillRule="evenodd" />
              </ZoneButton>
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
          </>
        )
      }}
    </ContinentMaps>
  )
}

/** The game's map of a zone, with everything logged there on it. */
export function LogZone({ zone, entries }: { zone: Zone; entries: LogEntry[] }) {
  const { lang, t } = useLang()
  const [hovered, setHovered] = useState<string | null>(null)
  if (!zonesWithMap.has(zone.id)) return <p className="muted">{t.log.noMap}</p>

  const spots = spotsOf(entries, (e) => (e.x === undefined || e.y === undefined ? null : [e.x * MAP_WIDTH, e.y * MAP_HEIGHT]), 12)
  const label = spots.find((s) => spotKey(s) === hovered)
  const lines = label && [
    t.log.some[label.kind](label.entries.length, lang),
    ...(label.kind === 'skin' || label.kind === 'mine' ? tallySources(label.entries) : tallyItems(label.entries))
      .slice(0, NAMED)
      .map((l) => `${l.count} × ${logItemName(l, lang)}`),
  ]
  return (
    <GameMap zone={zone}>
      {spots.map((s) => (
        <Marker key={spotKey(s)} spot={s} scale={1} onMouseEnter={() => setHovered(spotKey(s))} onMouseLeave={() => setHovered(null)} />
      ))}
      {label && lines && <MapLabel x={label.x} y={label.y - 8} gap={30} lines={lines} />}
    </GameMap>
  )
}
