import { useMemo, useState } from 'react'
import { useLang } from '../i18n/useLang'
import { search, type SearchEntry, type Selection } from '../lib/catalog'
import { ItemIcon } from './ItemIcon'

export function SearchBar({ onSelect }: { onSelect: (s: Selection | null) => void }) {
  const { lang, t } = useLang()
  const kinds: Record<SearchEntry['kind'], string> = {
    fish: t.kindFish,
    container: t.kindContainer,
    loot: t.kindLoot,
    zone: t.kindZone,
  }
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const results = useMemo(() => search(query, lang), [query, lang])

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
        placeholder={t.searchPlaceholder}
        aria-label={t.searchPlaceholder}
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
              key={r.kind + r.label}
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
                {r.kind !== 'zone' && <ItemIcon name={r.english} />}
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
