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

/** An ore vein or an herb. */
export interface GatherNode {
  /** The game's object id. */
  id: number
  name: string
  nameFr: string
  /** The English name of what it is gathered for, which has its icon. */
  item: string
  /** The skill it needs. */
  skill: number
  /** What it gives in Classic, besides itself for an herb: the item's id, and in how many of 100. */
  gives: [item: number, percent: number][]
  /**
   * Zone id -> places it is known at, how many of them players saw it at in WoW Forever, and how many it has to
   * itself: a place that several kinds of ore share counts for a part of one.
   */
  zones: Record<string, [places: number, seen: number, worth: number]>
}

/** Id -> zone id -> places known from Classic, places seen in WoW Forever: four base-36 digits a place. */
export type PlacesById = Record<number, Record<string, [classic: string, seen: string]>>
