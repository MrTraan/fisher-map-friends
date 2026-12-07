import { useEffect, useMemo, useState } from 'react'
import { ArtMapView, type MapMode } from './components/ArtMapView'
import { DetailPanel } from './components/DetailPanel'
import { MapView } from './components/MapView'
import { TIERS, type MapProps } from './components/mapShared'
import { CONTINENT_ART } from './data/mapArt'
import { ZONES } from './data/zones'
import { SearchBar } from './components/SearchBar'
import { useLang } from './i18n/useLang'
import { zoneName, type Lang } from './i18n/names'
import { zonesForSelection, type Selection } from './lib/catalog'

/** True once both continent images have loaded; false if either is missing. */
function useArtAvailable() {
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    let cancelled = false
    const load = (src: string) =>
      new Promise<boolean>((resolve) => {
        const img = new Image()
        img.onload = () => resolve(true)
        img.onerror = () => resolve(false)
        img.src = src
      })
    Promise.all(Object.values(CONTINENT_ART).map((a) => load(a.src))).then((ok) => {
      if (!cancelled) setAvailable(ok.every(Boolean))
    })
    return () => {
      cancelled = true
    }
  }, [])
  return available
}

export default function App() {
  const { lang, setLang, t } = useLang()
  const [selection, setSelection] = useState<Selection | null>(null)
  const [skillText, setSkillText] = useState('')
  const artAvailable = useArtAvailable()
  const [mapMode, setMapMode] = useState<MapMode>(() => {
    try {
      const saved = localStorage.getItem('mapMode')
      return saved === 'dots' || saved === 'shapes' ? saved : 'glow'
    } catch {
      return 'glow'
    }
  })
  const chooseMapMode = (mode: MapMode) => {
    setMapMode(mode)
    try {
      localStorage.setItem('mapMode', mode)
    } catch {
      // Storage can be unavailable (private window); the choice then lasts for this visit only.
    }
  }

  const highlighted = useMemo(() => zonesForSelection(selection), [selection])
  const skill = skillText.trim() === '' || Number.isNaN(Number(skillText)) ? null : Number(skillText)

  const mapProps: MapProps = {
    highlighted,
    dimOthers: selection !== null && selection.type !== 'zone',
    selectedZone: selection?.type === 'zone' ? selection.id : null,
    skill,
    onSelect: (id) => setSelection({ type: 'zone', id }),
  }

  return (
    <div className="app">
      <header>
        <h1>Fisher Map Friends</h1>
        <SearchBar onSelect={setSelection} />
        <label className="skill">
          {t.mySkill}
          <input
            type="number"
            min={1}
            max={450}
            placeholder={t.skillPlaceholder}
            value={skillText}
            onChange={(e) => setSkillText(e.target.value)}
          />
        </label>
        <div className="mode-toggle lang-toggle" role="group" aria-label={t.language}>
          {(['en', 'fr'] as Lang[]).map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
              {l === 'en' ? 'English' : 'Français'}
            </button>
          ))}
        </div>
      </header>

      <main>
        <div className="map-wrap">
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
          {artAvailable ? <ArtMapView mode={mapMode} {...mapProps} /> : <MapView {...mapProps} />}
          <div className="legend">
            <span>{t.legend}</span>
            {TIERS.map((t, i) => (
              <span key={t} className="legend-item">
                <i className={`swatch tier-${i}`} /> {t}
              </span>
            ))}
            <span className="muted">
              {artAvailable ? t.legendHover : t.legendTiles}
            </span>
          </div>
          <div className="off-map">
            <span>{t.notOnMap}</span>
            {ZONES.filter((z) => z.continent === 'other').map((z) => (
              <button
                key={z.id}
                type="button"
                className={[
                  'off-map-zone',
                  highlighted.has(z.id) ? 'hit' : mapProps.dimOthers ? 'dim' : '',
                  skill !== null && skill < z.minSkill ? 'locked' : '',
                ].join(' ')}
                onClick={() => mapProps.onSelect(z.id)}
              >
                {zoneName(z, lang)}
              </button>
            ))}
          </div>
          <p className="muted small">{t.footnote}</p>
        </div>
        <aside className="panel">
          <DetailPanel selection={selection} onSelect={setSelection} />
        </aside>
      </main>
    </div>
  )
}
