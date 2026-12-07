import { createContext, useContext } from 'react'
import type { Lang } from './names'
import { STRINGS, type Strings } from './strings'

export interface LangState {
  lang: Lang
  setLang: (lang: Lang) => void
  t: Strings
}

export const LangContext = createContext<LangState>({ lang: 'en', setLang: () => {}, t: STRINGS.en })

/** The chosen language, a way to change it, and the app's text in it. */
export const useLang = () => useContext(LangContext)
