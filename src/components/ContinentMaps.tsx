import type { ReactNode } from 'react'
import { CONTINENT_ART } from '../data/mapArt'
import type { Continent } from '../data/types'
import { continentName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import { asset } from '../lib/asset'

const CONTINENTS: Continent[] = ['kalimdor', 'eastern-kingdoms']

/** The map of each continent, side by side, with what `children` gives drawn on it. */
export function ContinentMaps({ children }: { children: (continent: Continent) => ReactNode }) {
  const { lang, t } = useLang()
  return (
    <div className="art-maps">
      {CONTINENTS.map((continent) => {
        const art = CONTINENT_ART[continent]
        const title = continentName(continent, art.name, lang)
        return (
          <figure key={continent}>
            <figcaption>{title}</figcaption>
            <svg className="map art" viewBox={art.crop.join(' ')} role="group" aria-label={t.mapOf(title)}>
              <image
                href={asset(art.src)}
                width={art.width}
                height={art.height}
                onError={(e) => (e.currentTarget.style.display = 'none')} // rather than a huge "broken image" sign
              />
              {children(continent)}
            </svg>
          </figure>
        )
      })}
    </div>
  )
}

/** A zone on a map, to pick with the mouse or the keyboard. */
export function ZoneButton({ className, label, onPick, children }: {
  className: string
  /** In words, for screen readers. */
  label: string
  onPick: () => void
  children: ReactNode
}) {
  return (
    <g
      className={className}
      tabIndex={0}
      role="button"
      aria-label={label}
      onClick={onPick}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return
        e.preventDefault()
        onPick()
      }}
    >
      {children}
    </g>
  )
}
