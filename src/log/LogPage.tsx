import { useEffect, useRef, useState, type ReactNode } from 'react'
import { SidePanel } from '../components/SidePanel'
import { zoneName } from '../i18n/names'
import { useLang } from '../i18n/useLang'
import { zoneById, type Selection } from '../lib/selection'
import { LogWorld, LogZone } from './LogMaps'
import { LogPanel } from './LogPanel'
import { LOG_KINDS, type LogKind } from './readLog'
import { isOf, type Pick } from './spots'
import { useLog } from './useLog'

const ADDON = 'https://github.com/MrTraan/fisher-map-friends/tree/main/tools/FishLog'
const REPLAY = { steps: 160, every: 40 } // in milliseconds: about six seconds in all

/** Where the game saves the log. */
function FilePath() {
  const { t } = useLang()
  const path = ['C:', 'Program Files (x86)', 'World of Warcraft', '_forever_', 'WTF', 'Account', `<${t.log.account}>`, 'SavedVariables', 'FishLog.lua']
  return <code className="log-path">{path.join('\\')}</code>
}

/** Plays entries back in the order they were logged: how many to show, and the controls. */
function useReplay(total: number, key: string) {
  const [state, setState] = useState({ key, shown: total, playing: false })
  // Another zone, filter or log shows everything again.
  const current = state.key === key
  const shown = current ? Math.min(state.shown, total) : total
  const playing = current && state.playing && shown < total
  useEffect(() => {
    if (!playing) return
    const step = Math.max(1, Math.round(total / REPLAY.steps))
    const timer = setInterval(() => setState((s) => ({ ...s, shown: Math.min(total, s.shown + step) })), REPLAY.every)
    return () => clearInterval(timer)
  }, [playing, total])
  return {
    shown,
    playing,
    toggle: () => setState({ key, shown: shown < total ? shown : 0, playing: !playing }),
    seek: (n: number) => setState({ key, shown: n, playing: false }),
  }
}

function FileButton({ onFile, children }: { onFile: (f: File) => void; children: ReactNode }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <button type="button" className="button" onClick={() => input.current?.click()}>
        {children}
      </button>
      <input
        ref={input}
        type="file"
        accept=".lua"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onFile(file)
          e.target.value = '' // so that the same file can be picked again
        }}
      />
    </>
  )
}

/** What the player gathered, from the Fish Log addon. */
export function LogPage({ selection, onSelect }: { selection: Selection | null; onSelect: (s: Selection | null) => void }) {
  const { lang, t } = useLang()
  const { log, problem, open, forget } = useLog()
  const [kind, setKind] = useState<'all' | LogKind>('all')
  const [picked, setPicked] = useState<Pick | null>(null)
  const zone = selection?.type === 'zone' ? zoneById.get(selection.id) : undefined

  const kinds = LOG_KINDS.filter((k) => log?.some((e) => e.kind === k))
  const entries = (log ?? []).filter((e) => (kind === 'all' || e.kind === kind) && (!zone || e.zone === zone.id))
  const replay = useReplay(entries.length, `${kind} ${zone?.id} ${entries.length}`)
  const soFar = entries.slice(0, replay.shown)
  // What was picked may not be in another zone.
  const pick = picked && entries.some(isOf(picked)) ? picked : null
  const onMap = pick ? soFar.filter(isOf(pick)) : soFar

  // The file can be dropped anywhere on the page.
  const openRef = useRef(open)
  useEffect(() => {
    openRef.current = open
  })
  useEffect(() => {
    const over = (e: DragEvent) => e.preventDefault()
    const drop = (e: DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer?.files[0]
      if (file) void openRef.current(file)
    }
    window.addEventListener('dragover', over)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragover', over)
      window.removeEventListener('drop', drop)
    }
  }, [])

  const trouble = problem && <p className="log-problem" role="alert">{t.log.problems[problem]}</p>
  if (!log)
    return (
      <section className="log-start">
        <h2>{t.log.startTitle}</h2>
        <p>{t.log.startText}</p>
        <ol>
          <li>{t.log.startSave}</li>
          <li>
            {t.log.startOpen}
            <FilePath />
          </li>
        </ol>
        <p>
          <FileButton onFile={open}>{t.log.choose}</FileButton>
        </p>
        {trouble}
        <p className="muted small">{t.log.private}</p>
        <p className="muted small">
          {t.log.noAddon} <a href={ADDON}>{t.log.getAddon}</a>
        </p>
      </section>
    )

  const last = soFar[soFar.length - 1] ?? entries[0]
  return (
    <>
      <div className="map-wrap">
        <div className="zone-map-bar">
          {zone && (
            <button type="button" onClick={() => onSelect(null)}>
              ‹ {t.worldMap}
            </button>
          )}
          {zone && <h2>{zoneName(zone, lang)}</h2>}
          <div className="mode-toggle" role="group" aria-label={t.log.show}>
            {(['all', ...kinds] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k !== 'all' && <i className={`log-key ${k}`} aria-hidden="true" />}
                {t.log.kinds[k]}
              </button>
            ))}
          </div>
        </div>
        {zone ? <LogZone zone={zone} entries={onMap} /> : <LogWorld entries={onMap} onZone={(id) => onSelect({ type: 'zone', id })} />}
        {entries.length > 1 && (
          <div className="log-replay">
            <button type="button" className="button" onClick={replay.toggle}>
              {replay.playing ? t.log.pause : t.log.replay}
            </button>
            <input
              type="range"
              min={0}
              max={entries.length}
              value={replay.shown}
              aria-label={t.log.replayLabel}
              onChange={(e) => replay.seek(Number(e.target.value))}
            />
            <span>{new Date(last.time * 1000).toLocaleDateString(lang, { day: 'numeric', month: 'short' })}</span>
          </div>
        )}
        <p className="muted small">{t.log.note}</p>
        <div className="log-file">
          <FileButton onFile={open}>{t.log.update}</FileButton>
          <button type="button" className="button" onClick={forget}>
            {t.log.forget}
          </button>
          <span className="muted small">{t.log.kept}</span>
        </div>
        {trouble}
        <p className="muted small">
          {t.log.updateHow} <FilePath />
        </p>
      </div>
      <SidePanel selection={selection} onClose={() => onSelect(null)}>
        <LogPanel entries={soFar} kinds={kinds} zone={zone} pick={pick} onPick={setPicked} onSelect={onSelect} />
      </SidePanel>
    </>
  )
}
