import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArtMapView, type MapMode } from './components/ArtMapView'
import { MapView } from './components/MapView'
import type { MapProps } from './components/mapShared'
import { CONTINENT_ART } from './data/mapArt'
import { SearchBar } from './components/SearchBar'
import { useLang } from './i18n/useLang'
import { zoneName, type Lang } from './i18n/names'
import { asset } from './lib/asset'
import { zoneById, type Selection } from './lib/selection'
import { PROFESSIONS } from './professions'
import type { ProfessionId } from './professions/types'
import { useProfession } from './professions/useProfession'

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
    Promise.all(Object.values(CONTINENT_ART).map((a) => load(asset(a.src)))).then((ok) => {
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
  const profession = useProfession()
  // Each tab keeps its own selection and skill.
  const [selections, setSelections] = useState<Partial<Record<ProfessionId, Selection | null>>>({})
  const selection = selections[profession.id] ?? null
  const setSelection = useCallback(
    (sel: Selection | null) => setSelections((all) => ({ ...all, [profession.id]: sel })),
    [profession.id],
  )
  const [skillTexts, setSkillTexts] = useState<Partial<Record<ProfessionId, string>>>({})
  const skillText = skillTexts[profession.id] ?? ''
  const artAvailable = useArtAvailable()
  // A new selection starts at the top of the panel.
  const panelRef = useRef<HTMLElement>(null)
  useEffect(() => {
    panelRef.current?.scrollTo(0, 0)
  }, [selection, profession])
  // Escape closes the selection, unless it is meant for a text field.
  useEffect(() => {
    if (!selection) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement)) setSelection(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selection, setSelection])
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

  const highlighted = useMemo(() => profession.zonesForSelection(selection), [profession, selection])
  const skill = skillText.trim() === '' || Number.isNaN(Number(skillText)) ? null : Number(skillText)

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
    onSelect: (id) => setSelection({ type: 'zone', id }),
  }

  return (
    <div className="app">
      <header>
        <div className="brand">
          <img src={asset('favicon.svg')} alt="" width={32} height={32} />
          <div>
            <h1>Fisher Map Friends</h1>
            <p>{own.tagline}</p>
          </div>
        </div>
        <nav className="tabs" aria-label={t.professions}>
          {PROFESSIONS.map((p) => (
            <a key={p.id} href={`#${p.id}`} aria-current={p.id === profession.id ? 'page' : undefined}>
              {t[p.id].tab}
            </a>
          ))}
        </nav>
        <SearchBar key={profession.id} profession={profession} onSelect={setSelection} />
        <label className="skill">
          {own.mySkill}
          <input
            type="number"
            min={1}
            max={profession.maxSkill}
            placeholder={own.skillPlaceholder}
            value={skillText}
            onChange={(e) => setSkillTexts({ ...skillTexts, [profession.id]: e.target.value })}
          />
        </label>
        <div className="mode-toggle lang-toggle" role="group" aria-label={t.language}>
          {(['en', 'fr'] as Lang[]).map((l) => (
            <button
              key={l}
              type="button"
              lang={l}
              aria-pressed={lang === l}
              aria-label={l === 'en' ? 'English' : 'Français'}
              title={l === 'en' ? 'English' : 'Français'}
              onClick={() => setLang(l)}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <main>
        <div className="map-wrap">
          {ZoneMap && mapZone ? (
            <Suspense fallback={<div className="zone-map loading" />}>
              <ZoneMap
                zone={mapZone}
                beastId={selection?.type === 'beast' ? selection.id : undefined}
                skill={skill}
                onSelect={setSelection}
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
        <aside className="panel" ref={panelRef}>
          {selection && (
            <button type="button" className="panel-close" aria-label={t.close} title={t.close} onClick={() => setSelection(null)}>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          )}
          <Panel selection={selection} skill={skill} onSelect={setSelection} />
        </aside>
      </main>
    </div>
  )
}
