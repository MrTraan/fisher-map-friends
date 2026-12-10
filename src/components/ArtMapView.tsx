import { CONTINENT_ART, ZONE_POS } from '../data/mapArt'
import type { Zone } from '../data/types'
import { ZONE_GLOWS, glowUrl } from '../data/zoneGlows'
import { ZONE_SHAPES } from '../data/zoneShapes'
import { zoneName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import type { ZoneLook } from '../professions/types'
import { ContinentMaps, ZoneButton } from './ContinentMaps'

export type MapMode = 'glow' | 'shapes' | 'dots'

export interface MapProps {
  mode: MapMode
  /** The zones to draw. */
  zones: Zone[]
  look: (zone: Zone) => ZoneLook
  highlighted: Set<string>
  /** True when the highlight comes from a fish, beast or item, so other zones are dimmed. */
  dimOthers: boolean
  selectedZone: string | null
  onSelect: (zoneId: string) => void
}

/**
 * Continent artwork with every zone clickable, drawn as the game's own soft highlight
 * ('glow'), as a traced outline filled with colour ('shapes') or as one marker ('dots').
 */
export function ArtMapView({ mode, zones: allZones, look, highlighted, dimOthers, selectedZone, onSelect }: MapProps) {
  const { lang } = useLang()
  return (
    <ContinentMaps>
      {(continent) => {
        const [left, , width] = CONTINENT_ART[continent].crop
        // Draw highlighted zones last so their outlines and labels sit on top.
        const zones = allZones.filter((z) => z.continent === continent && ZONE_POS[z.id]).sort(
          (a, b) => Number(highlighted.has(a.id)) - Number(highlighted.has(b.id)),
        )
        return zones.map((z) => {
          const [x, y] = ZONE_POS[z.id]
          const { tier, locked, label, description } = look(z)
          const hit = highlighted.has(z.id)
          // A zone the tracing script found no outline for falls back to a marker.
          const shape = mode === 'dots' ? undefined : ZONE_SHAPES[z.id]
          const glow = mode === 'glow' && shape ? ZONE_GLOWS[z.id] : undefined
          const cls = [
            glow ? 'glow' : shape ? 'shape' : 'pin',
            `tier-${tier}`,
            hit ? 'hit' : dimOthers ? 'dim' : '',
            selectedZone === z.id ? 'selected' : '',
            locked ? 'locked' : '',
          ].join(' ')
          const name = zoneName(z, lang)
          // Keep marker labels inside the picture near the right edge.
          const flip = x > left + width - 160
          return (
            <ZoneButton key={z.id} className={cls} label={description} onPick={() => onSelect(z.id)}>
              {shape ? (
                <>
                  {glow && (
                    <>
                      <mask id={`glow-${z.id}`} maskUnits="userSpaceOnUse" x={glow[0]} y={glow[1]} width={glow[2]} height={glow[3]}>
                        <image href={glowUrl(z.id)} x={glow[0]} y={glow[1]} width={glow[2]} height={glow[3]} preserveAspectRatio="none" />
                      </mask>
                      <rect x={glow[0]} y={glow[1]} width={glow[2]} height={glow[3]} mask={`url(#glow-${z.id})`} />
                    </>
                  )}
                  {/* In glow mode the traced outline is invisible and only catches the mouse. */}
                  <path d={shape} fillRule="evenodd" />
                  <text className="pin-label" x={x} y={y + 4} textAnchor="middle">
                    {name}
                    <tspan className="pin-skill" x={x} dy={12}>{label}</tspan>
                  </text>
                </>
              ) : (
                <>
                  <circle cx={x} cy={y} r={hit ? 10 : 8} />
                  <text className="pin-label" x={flip ? x - 13 : x + 13} y={y + 4} textAnchor={flip ? 'end' : 'start'}>
                    {name}
                    <tspan className="pin-skill"> {label}</tspan>
                  </text>
                </>
              )}
            </ZoneButton>
          )
        })
      }}
    </ContinentMaps>
  )
}
