import { useMemo, useState } from 'react'
import { useLang } from '../i18n/useLang'
import type { SearchEntry } from '../lib/search'
import type { Selection } from '../lib/selection'
import type { Profession } from '../professions/types'
import { ItemIcon } from './ItemIcon'

/** The search box of one profession. */
export function SearchBar({ profession, onSelect }: { profession: Profession; onSelect: (s: Selection | null) => void }) {
  const { lang, t } = useLang()
  const kinds: Record<SearchEntry['kind'], string> = {
    fish: t.kindFish,
    container: t.kindContainer,
    loot: t.kindLoot,
    beast: t.kindBeast,
    zone: t.kindZone,
  }
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const results = useMemo(() => profession.search(query, lang), [profession, query, lang])

  const choose = (i: number) => {
    const hit = results[i]
    if (!hit) return
    onSelect(hit.selection)
    setQuery(hit.label)
    setOpen(false)
  }

  return (
    <div className="search">
      <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </svg>
      <input
        type="search"
        placeholder={t[profession.id].searchPlaceholder}
        aria-label={t[profession.id].searchPlaceholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          // Emptying the box (by hand or with its clear button) also drops what was picked.
          if (e.target.value === '') onSelect(null)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((a) => Math.min(a + 1, results.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((a) => Math.max(a - 1, 0))
          } else if (e.key === 'Enter') {
            choose(active)
          } else if (e.key === 'Escape') {
            setOpen(false)
          }
        }}
      />
      {open && query.trim() !== '' && (
        <ul className="results" role="listbox">
          {results.length === 0 && <li className="none">{t.nothingFound}</li>}
          {results.map((r, i) => (
            <li
              key={JSON.stringify(r.selection)}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : ''}
              // mousedown fires before the input's blur closes the list
              onMouseDown={(e) => {
                e.preventDefault()
                choose(i)
              }}
              onMouseEnter={() => setActive(i)}
            >
              <span className="result-label">
                {r.kind !== 'zone' && r.kind !== 'beast' && <ItemIcon name={r.english} />}
                {r.label}
              </span>
              <span className="result-kind">{kinds[r.kind]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
