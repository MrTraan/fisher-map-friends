import { Suspense, useMemo, useState } from 'react'
import { zoneName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import { load, save } from '../lib/saved'
import { zoneById, type Selection } from '../lib/selection'
import type { Profession } from '../professions/types'
import { ArtMapView, type MapMode } from './ArtMapView'
import type { MapProps } from './mapShared'
import { MapView } from './MapView'
import { SidePanel } from './SidePanel'

interface Props {
  profession: Profession
  selection: Selection | null
  skill: number | null
  /** Whether the continents' artwork could be loaded. */
  artAvailable: boolean
  onSelect: (s: Selection | null) => void
}

/** A profession's tab, below the header: its map and panel. */
export function ProfessionView({ profession, selection, skill, artAvailable, onSelect }: Props) {
  const { lang, t } = useLang()
  const [mapMode, setMapMode] = useState<MapMode>(() => {
    const saved = load('mapMode')
    return saved === 'dots' || saved === 'shapes' ? saved : 'glow'
  })
  const chooseMapMode = (mode: MapMode) => {
    setMapMode(mode)
    save('mapMode', mode)
  }

  const highlighted = useMemo(() => profession.zonesForSelection(selection), [profession, selection])
  const own = t[profession.id]
  const { Legend, Panel, ZoneMap, Footnote } = profession
  const mapZone = zoneById.get((selection?.type === 'zone' ? selection.id : selection?.type === 'beast' && selection.zone) || '')
  const offMap = profession.zones.filter((z) => z.continent === 'other')

  const mapProps: MapProps = {
    zones: profession.zones,
    look: (z) => profession.zoneLook(z, skill, lang, t),
    highlighted,
    dimOthers: selection !== null && selection.type !== 'zone',
    selectedZone: selection?.type === 'zone' ? selection.id : null,
    onSelect: (id) => onSelect({ type: 'zone', id }),
  }

  return (
    <>
      <div className="map-wrap">
        {ZoneMap && mapZone ? (
          <Suspense fallback={<div className="zone-map loading" />}>
            <ZoneMap
              zone={mapZone}
              beastId={selection?.type === 'beast' ? selection.id : undefined}
              skill={skill}
              onSelect={onSelect}
            />
          </Suspense>
        ) : (
          <>
            <div className="map-toolbar">
              {artAvailable && (
                <div className="mode-toggle" role="group" aria-label={t.zonesAsLabel}>
                  <span>{t.zonesAs}</span>
                  {(['glow', 'shapes', 'dots'] as MapMode[]).map((m) => (
                    <button key={m} type="button" aria-pressed={mapMode === m} onClick={() => chooseMapMode(m)}>
                      {t.modes[m]}
                    </button>
                  ))}
                </div>
              )}
              <Legend skill={skill} />
            </div>
            {artAvailable ? <ArtMapView mode={mapMode} {...mapProps} /> : <MapView {...mapProps} />}
            {skill !== null && <p className="muted small">{own.lockedHint}</p>}
            {offMap.length > 0 && (
              <div className="off-map">
                <span>{t.notOnMap}</span>
                {offMap.map((z) => (
                  <button
                    key={z.id}
                    type="button"
                    className={[
                      'off-map-zone',
                      highlighted.has(z.id) ? 'hit' : mapProps.dimOthers ? 'dim' : '',
                      mapProps.look(z).locked ? 'locked' : '',
                    ].join(' ')}
                    onClick={() => mapProps.onSelect(z.id)}
                  >
                    {zoneName(z, lang)}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <p className="muted small"><Footnote /></p>
      </div>
      <SidePanel key={profession.id} selection={selection} onClose={() => onSelect(null)}>
        <Panel selection={selection} skill={skill} onSelect={onSelect} />
      </SidePanel>
    </>
  )
}
