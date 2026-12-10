import type { ReactNode } from 'react'
import { useGathering } from './context'
import type { Colour } from './rules'

/** A difficulty colour: a dot and its name, or other text in its place. */
export function Difficulty({ colour, children }: { colour: Colour; children?: ReactNode }) {
  const { own } = useGathering()
  return (
    <span className="difficulty">
      <i className={`dot ${colour}`} aria-hidden="true" />
      {children ?? own.colours[colour]}
    </span>
  )
}
