import type { Fish } from './types'

// Classic-era fish, all present in WoW Forever's item data. Where each is caught is in reports.ts.
// What the cooked food gives is checked on Wowhead's Forever item pages; it differs from Classic.
// Fish that are new in WoW Forever (for example Whimsyfin) are not listed yet.
export const FISH: Fish[] = [
  { id: 'smallfish', name: 'Raw Brilliant Smallfish', note: 'Cooking (skill 1).' },
  { id: 'mud-snapper', name: 'Raw Longjaw Mud Snapper', note: 'Cooking.' },
  { id: 'mackerel', name: 'Raw Slitherskin Mackerel', note: 'Cooking (skill 1).' },
  { id: 'catfish', name: 'Raw Bristle Whisker Catfish', note: 'Cooking.' },
  { id: 'albacore', name: 'Raw Rainbow Fin Albacore', note: 'Cooking.' },
  { id: 'loch-frenzy', name: 'Raw Loch Frenzy', note: 'Cooking. Loch Modan only.' },
  { id: 'deviate', name: 'Deviate Fish', note: 'Savory Deviate Delight; alchemy.' },
  { id: 'sagefish', name: 'Raw Sagefish', note: 'Cooking: spell damage food.' },
  { id: 'greater-sagefish', name: 'Raw Greater Sagefish', note: 'Cooking: spell damage food.' },
  { id: 'blackmouth', name: 'Oily Blackmouth', note: 'Alchemy: Blackmouth Oil.' },
  { id: 'firefin', name: 'Firefin Snapper', note: 'Alchemy: Fire Oil.' },
  { id: 'eel', name: 'Stonescale Eel', note: 'Alchemy: Stonescale Oil. Better at night.' },
  { id: 'trout', name: 'Raw Mithril Head Trout', note: 'Cooking.' },
  { id: 'cod', name: 'Raw Rockscale Cod', note: 'Cooking.' },
  { id: 'yellowtail', name: 'Raw Spotted Yellowtail', note: 'Cooking.' },
  { id: 'redgill', name: 'Raw Redgill', note: 'Cooking.' },
  { id: 'nightfin', name: 'Raw Nightfin Snapper', note: 'Cooking: spell damage food. Best from midnight to 6 am.' },
  { id: 'sunscale', name: 'Raw Sunscale Salmon', note: 'Cooking: attack power food. Best from noon to 6 pm.' },
  { id: 'whitescale', name: 'Raw Whitescale Salmon', note: 'Cooking.' },
  { id: 'mightfish', name: 'Raw Glossy Mightfish', note: 'Cooking: attack power food.' },
  { id: 'large-mightfish', name: 'Large Raw Mightfish', note: 'Cooking: attack power food.' },
  { id: 'summer-bass', name: 'Raw Summer Bass', note: 'Summer only (about 20 March to 22 September).' },
  { id: 'winter-squid', name: 'Winter Squid', note: 'Winter only (about 23 September to 19 March). Cooking: critical strike food.' },
  { id: 'lobster', name: 'Darkclaw Lobster', note: 'Cooking.' },
  { id: 'lightning-eel', name: 'Lightning Eel', note: 'Cooking.' },
  { id: 'armorfish', name: 'Plated Armorfish', note: 'Alchemy.' },
  { id: 'clam', name: 'Big-mouth Clam', note: 'Opens for Zesty Clam Meat and sometimes a pearl.' },
  { id: 'ahi', name: 'Feralas Ahi', note: 'Nat Pagle quest fish. Verdantis River.' },
  { id: 'mahi', name: 'Misty Reed Mahi Mahi', note: 'Nat Pagle quest fish. Misty Reed Strand.' },
  { id: 'striker', name: "Sar'theris Striker", note: "Nat Pagle quest fish. Sar'theris Strand." },
  { id: 'sailfin', name: 'Savage Coast Blue Sailfin', note: 'Nat Pagle quest fish. Savage Coast.' },
  { id: 'tastyfish', name: 'Speckled Tastyfish', note: 'Only during the Stranglethorn Fishing Extravaganza, from pools.' },
]
