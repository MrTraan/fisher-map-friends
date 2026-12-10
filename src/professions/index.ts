import { fishing } from './fishing'
import { herbalism } from './herbalism'
import { mining } from './mining'
import { skinning } from './skinning'
import type { Profession } from './types'

/** The app's tabs, in order. */
export const PROFESSIONS: Profession[] = [fishing, skinning, mining, herbalism]
