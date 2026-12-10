import type { ReactNode } from 'react'

/** The map's colour key: what the steps stand for, light to dark. */
export function Legend({ caption, hint, steps }: { caption: string; hint: string; steps: { tier: number; label: ReactNode }[] }) {
  return (
    <figure className="legend" title={hint}>
      <figcaption>{caption}</figcaption>
      <ol className="legend-scale">
        {steps.map(({ tier, label }) => (
          <li key={tier}>
            <i className={`swatch tier-${tier}`} />
            {label}
          </li>
        ))}
      </ol>
    </figure>
  )
}
