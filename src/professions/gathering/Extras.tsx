import { Legend } from '../../components/Legend'
import { useGathering } from './context'
import { levelingSkill } from './rules'
import { SKILL_TIERS, WORTH_TIERS } from './tiers'

export function GatheringLegend({ skill }: { skill: number | null }) {
  const { own } = useGathering()
  const at = levelingSkill(skill)
  if (at === null)
    return <Legend caption={own.legend} hint={own.legendHint} steps={SKILL_TIERS.map((label, tier) => ({ tier, label }))} />
  return (
    <Legend
      caption={own.legendAt(at)}
      hint={own.legendAtHint}
      steps={WORTH_TIERS.map(({ id, tier }) => ({ tier, label: own.worth[id] }))}
    />
  )
}

export function GatheringFootnote() {
  const { own } = useGathering()
  return (
    <>
      <a href="https://foreverdb.net" target="_blank" rel="noreferrer">
        Data from ForeverDB.net
      </a>
      {own.footnote}
    </>
  )
}
