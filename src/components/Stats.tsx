import type { ReactNode } from 'react'

/** Boxes side by side, each with a label and a number under it. */
export function Stats({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <div className="stats">
      {items.map(([label, value]) => (
        <div key={label} className="stat">
          <span className="stat-label">{label}</span>
          <span className="stat-value">{value}</span>
        </div>
      ))}
    </div>
  )
}
