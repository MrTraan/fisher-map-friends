import { Suspense, useEffect, useState } from 'react'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ProfessionView } from './components/ProfessionView'
import { SearchBar } from './components/SearchBar'
import type { Lang } from './i18n/names'
import { useLang } from './i18n/useLang'
import { asset } from './lib/asset'
import { lazyPart } from './lib/lazyPart'
import { load, save } from './lib/saved'
import { PROFESSIONS } from './professions'
import type { ProfessionId, TabId } from './professions/types'
import { useAddress } from './professions/useAddress'

const LogPage = lazyPart(() => import('./log/LogPage').then((m) => m.LogPage))

const TABS: TabId[] = [...PROFESSIONS.map((p) => p.id), 'log']

export default function App() {
  const { lang, setLang, t } = useLang()
  const { tab, profession, selection, setSelection, tabAddress } = useAddress()
  // Each tab keeps its own skill.
  const [skillTexts, setSkillTexts] = useState<Partial<Record<ProfessionId, string>>>(() =>
    Object.fromEntries(PROFESSIONS.map((p) => [p.id, load(`skill-${p.id}`) ?? ''])),
  )
  const skillText = (profession && skillTexts[profession.id]) ?? ''
  const changeSkill = (id: ProfessionId, text: string) => {
    setSkillTexts({ ...skillTexts, [id]: text })
    save(`skill-${id}`, text)
  }
  // Escape closes the selection, unless it is meant for a text field.
  useEffect(() => {
    if (!selection) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement)) setSelection(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selection, setSelection])
  const skill = skillText.trim() === '' || Number.isNaN(Number(skillText)) ? null : Number(skillText)

  return (
    <div className="app">
      <header>
        <div className="brand">
          <img src={asset('favicon.svg')} alt="" width={32} height={32} />
          <div>
            <h1>Fisher Map Friends</h1>
            <p>{t[tab].tagline}</p>
          </div>
        </div>
        <nav className="tabs" aria-label={t.professions}>
          {TABS.map((id) => (
            <a key={id} href={tabAddress(id)} aria-current={id === tab ? 'page' : undefined}>
              {t[id].tab}
            </a>
          ))}
        </nav>
        {profession && (
          <>
            <SearchBar key={profession.id} profession={profession} onSelect={setSelection} />
            <label className="skill">
              {t[profession.id].mySkill}
              <input
                type="number"
                min={1}
                max={profession.maxSkill}
                placeholder={t[profession.id].skillPlaceholder}
                value={skillText}
                onChange={(e) => changeSkill(profession.id, e.target.value)}
              />
            </label>
          </>
        )}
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
        <ErrorBoundary address={tabAddress(tab)}>
          {profession ? (
            <ProfessionView
              profession={profession}
              selection={selection}
              skill={skill}
              onSelect={setSelection}
            />
          ) : (
            <Suspense fallback={null}>
              <LogPage selection={selection} onSelect={setSelection} />
            </Suspense>
          )}
        </ErrorBoundary>
      </main>
    </div>
  )
}
