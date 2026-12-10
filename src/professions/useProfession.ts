import { useEffect, useState } from 'react'
import { PROFESSIONS } from '.'

const fromHash = () => PROFESSIONS.find((p) => `#${p.id}` === window.location.hash) ?? PROFESSIONS[0]

/** The open tab. It lives in the address (#skinning), so it can be linked to and gone back from. */
export function useProfession() {
  const [profession, setProfession] = useState(fromHash)
  useEffect(() => {
    const onHash = () => setProfession(fromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return profession
}
