export type Continent = 'kalimdor' | 'eastern-kingdoms'

export interface Fish {
  id: string
  name: string
  /** Short note: what it is used for, or when and where it can be caught. */
  note?: string
}

export interface Zone {
  id: string
  name: string
  /** 'other' for zones not drawn on a continent map (cities, Zephras Isle). */
  continent: Continent | 'other'
  /** Faction whose home zone it is; unset for contested zones and those of both. */
  side?: 'alliance' | 'horde'
  /** Unset where no fishing is known. */
  fishing?: {
    /** Minimum fishing skill (lures included) to cast at all. */
    minSkill: number
    /** Skill at which fish stop getting away. */
    noGetawaySkill: number
    /** True when the skill levels are a guess from the fish caught there. */
    estimated?: boolean
    note?: string
  }
  /** Zone added in WoW Forever. */
  isNew?: boolean
  /** Position on the schematic map, in grid cells within the continent. */
  grid?: { c: number; r: number; w: number; h: number }
  note?: string
}

export interface Container {
  id: string
  name: string
  kind: 'crate' | 'trunk' | 'locked chest' | 'bloated fish' | 'other'
  /** Classic-era contents; not yet confirmed for WoW Forever. */
  contents: string[]
  /** Classic-era zones, used only when there are no Wowhead reports for this container. */
  zones?: string[]
  /** For bloated fish: caught wherever this fish is caught. */
  withFish?: string
  note?: string
}

export interface Pool {
  id: string
  name: string
  loot: string[]
  zones: string[]
  note?: string
}

/** A zone where fishing is known. */
export type FishingZone = Zone & { fishing: NonNullable<Zone['fishing']> }

/** A creature that can be skinned. */
export interface Beast {
  /** The game's creature id. */
  id: number
  name: string
  nameFr?: string
  levels: [lowest: number, highest: number]
  /** Elite in Classic. */
  elite?: boolean
  /** What skinning it gives in Classic: the leather's item id, and in how many of 100 skins. Most common first. */
  skins: [leather: number, percent: number][]
  /** Not known from Classic: what other beasts of its level give. */
  skinsGuessed?: boolean
  /** Zone id -> places it is known to stand in Classic, and places players saw it in WoW Forever. */
  zones: Record<string, [classic: number, seen: number]>
}
