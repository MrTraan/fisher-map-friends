import type { ReactNode } from 'react'
import { MAP_HEIGHT, MAP_WIDTH } from '../data/mapArt'
import type { Zone } from '../data/types'
import { zoneName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import { asset } from '../lib/asset'

/** The game's map of a zone, with `children` drawn on it. */
export function GameMap({ zone, children }: { zone: Zone; children: ReactNode }) {
  const { lang, t } = useLang()
  return (
    <div className="zone-map">
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="img" aria-label={t.mapOf(zoneName(zone, lang))}>
        <image
          key={lang + zone.id}
          href={asset(`maps/zones/${lang}/${zone.id}.webp`)}
          width={MAP_WIDTH}
          height={MAP_HEIGHT}
          onError={(e) => (e.currentTarget.style.display = 'none')} // rather than a huge "broken image" sign
        />
        {children}
      </svg>
    </div>
  )
}

const FLIP = 660 // labels of places further right than this go on their left
const FIRST_LINE = 16 // from the top of the map
const LINE = 17

/** Text next to a place on a zone's map, `gap` away from its middle. The first line stands out. */
export function MapLabel({ x, y, gap, lines }: { x: number; y: number; gap: number; lines: string[] }) {
  const flip = x > FLIP
  const top = Math.min(Math.max(y, FIRST_LINE), MAP_HEIGHT - LINE * lines.length)
  return (
    <text className="place-label" y={top} textAnchor={flip ? 'end' : 'start'}>
      {lines.map((line, i) => (
        <tspan key={i} className={i > 0 ? 'place-detail' : undefined} x={x + (flip ? -gap : gap)} dy={i > 0 ? LINE : 0}>
          {line}
        </tspan>
      ))}
    </text>
  )
}
