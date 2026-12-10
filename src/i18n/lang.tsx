import { useEffect, useState, type ReactNode } from 'react'
import { load, save } from '../lib/saved'
import type { Lang } from './names'
import { STRINGS } from './strings'
import { LangContext } from './useLang'

/** The saved choice, else French for a French browser, else English. */
function initialLang(): Lang {
  const saved = load('lang')
  if (saved === 'en' || saved === 'fr') return saved
  return navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en'
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  const setLang = (next: Lang) => {
    setLangState(next)
    save('lang', next)
  }
  return <LangContext.Provider value={{ lang, setLang, t: STRINGS[lang] }}>{children}</LangContext.Provider>
}
