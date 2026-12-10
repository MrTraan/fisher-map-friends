import type { ReactNode } from 'react'
import { useLang } from '../../i18n/useLang'
import type { Colour } from './rules'

/** A difficulty colour: a dot and its name, or other text in its place. */
export function Difficulty({ colour, children }: { colour: Colour; children?: ReactNode }) {
  const { t } = useLang()
  return (
    <span className="difficulty">
      <i className={`dot ${colour}`} aria-hidden="true" />
      {children ?? t.skinning.colours[colour]}
    </span>
  )
}
