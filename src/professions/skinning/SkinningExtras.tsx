import { Legend } from '../../components/Legend'
import { useLang } from '../../i18n/useLang'
import { levelingSkill } from './rules'
import { SKILL_TIERS, WORTH_TIERS } from './tiers'

export function SkinningLegend({ skill }: { skill: number | null }) {
  const { t } = useLang()
  const at = levelingSkill(skill)
  if (at === null)
    return <Legend caption={t.skinning.legend} hint={t.skinning.legendHint} steps={SKILL_TIERS.map((label, tier) => ({ tier, label }))} />
  return (
    <Legend
      caption={t.skinning.legendAt(at)}
      hint={t.skinning.legendAtHint}
      steps={WORTH_TIERS.map(({ id, tier }) => ({ tier, label: t.skinning.worth[id] }))}
    />
  )
}

export function SkinningFootnote() {
  const { t } = useLang()
  return (
    <>
      <a href="https://foreverdb.net" target="_blank" rel="noreferrer">
        Data from ForeverDB.net
      </a>
      {t.skinning.footnote}
    </>
  )
}
