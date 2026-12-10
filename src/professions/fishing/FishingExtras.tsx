import { Legend } from '../../components/Legend'
import { useLang } from '../../i18n/useLang'
import { TIERS } from './tiers'

export function FishingLegend({ skill }: { skill: number | null }) {
  const { t } = useLang()
  return (
    <Legend
      caption={t.legend}
      hint={[t.legendHover, skill !== null && t.fishing.lockedHint].filter(Boolean).join(' ')}
      steps={TIERS.map((label, tier) => ({ tier, label }))}
    />
  )
}

export function FishingFootnote() {
  return useLang().t.footnote
}
