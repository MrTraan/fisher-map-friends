import { useEffect, useRef, type ReactNode } from 'react'
import { useLang } from '../i18n/useLang'
import type { Selection } from '../lib/selection'

/** The panel beside the map, with a button to close what is picked. */
export function SidePanel({ selection, onClose, children }: { selection: Selection | null; onClose: () => void; children: ReactNode }) {
  const { t } = useLang()
  // A new selection starts at the top.
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    ref.current?.scrollTo(0, 0)
  }, [selection])
  return (
    <aside className="panel" ref={ref}>
      {selection && (
        <button type="button" className="panel-close" aria-label={t.close} title={t.close} onClick={onClose}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      )}
      {children}
    </aside>
  )
}
