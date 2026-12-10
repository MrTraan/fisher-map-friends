import type { ReactNode } from 'react'

/** One line of a ranked list: a name, a value with a bar (0 to 1) under it, and a detail below. */
export function BarRow({ name, value, bar, detail, title }: {
  name: ReactNode
  value: ReactNode
  /** Unset draws the bar empty. */
  bar?: number
  detail: ReactNode
  title?: string
}) {
  return (
    <li className="share-row" title={title}>
      <div className="share-head">
        <span className="share-name">{name}</span>
        <span className="share-value">{value}</span>
      </div>
      <div className="share-bar" aria-hidden="true">
        {bar !== undefined && <i style={{ width: `${Math.max(2, 100 * bar)}%` }} />}
      </div>
      <div className="share-detail">{detail}</div>
    </li>
  )
}
