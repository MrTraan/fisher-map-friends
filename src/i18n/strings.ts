// The app's own text in each language.

import type { Lang } from './names'

/** A share of catches: "62%", "0.4%" or "under 0.1%"; compact, "<0.1%" for the last. */
export function share(pct: number, lang: Lang, compact = false) {
  const number = (digits: number) => pct.toLocaleString(lang, { maximumFractionDigits: digits, minimumFractionDigits: digits })
  if (lang === 'fr')
    return pct >= 1 ? `${number(0)} %` : pct >= 0.1 ? `${number(1)} %` : compact ? '< 0,1 %' : 'moins de 0,1 %'
  return pct >= 1 ? `${number(0)}%` : pct >= 0.1 ? `${number(1)}%` : compact ? '<0.1%' : 'under 0.1%'
}

const en = {
  // Header
  language: 'Language',
  close: 'Close (Esc)',
  tagline: 'Fishing in WoW Forever',
  searchPlaceholder: 'Search a fish, crate or item…',
  nothingFound: 'Nothing found',
  kindFish: 'Fish',
  kindContainer: 'Crate or chest',
  kindLoot: 'Loot',
  kindZone: 'Zone',
  mySkill: 'My fishing skill',
  skillPlaceholder: 'e.g. 150',

  // Map
  zonesAs: 'Zones as',
  zonesAsLabel: 'How zones are drawn',
  modes: { glow: 'Glow', shapes: 'Shapes', dots: 'Dots' },
  legend: 'Skill for no getaways',
  lockedHint: 'Faded zones need more skill than yours to cast.',
  legendHover: 'Hover a zone for its name and "skill to cast / skill for no getaways".',
  legendTiles: 'Each zone shows "skill to cast / skill for no getaways".',
  notOnMap: 'Not on the map:',
  footnote:
    'Where fish and crates are caught comes from the "Fished in" catch reports in Wowhead\'s WoW Forever database. ' +
    'Skill levels, pools and crate contents are still Classic-era data, and fish new in Forever are missing.',
  schematicMap: 'Schematic map of Azeroth',
  mapOf: (name: string) => `Map of ${name}`,
  needs: (skill: number) => `needs ${skill}`,
  zoneLabel: (name: string, skill: number) => `${name}, skill ${skill} to cast`,

  // Details
  pickTitle: 'Pick a zone or search',
  tryThese: 'For example',
  pickText:
    'Click a zone to see its fish, pools and crates. Search for a fish, a crate, or an item such as ' +
    '"Aquamarine" to light up every zone where you can get it.',
  viewOnWowhead: 'View on Wowhead ↗',
  classicOnly: 'Classic data, not confirmed in Forever',
  reports: (catches: number, pct: number, lang: Lang) =>
    `${catches.toLocaleString(lang)} ${catches === 1 ? 'catch' : 'catches'}${catches < 10 ? ' (few)' : ''} · ${share(pct, lang)} of all catches here`,
  skillShort: (cast: number, noGetaway: number, estimated?: boolean) =>
    `cast at ${cast}, no getaways at ${noGetaway}${estimated ? ' (estimated)' : ''}`,
  catches: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'catch' : 'catches'}`,
  fewReports: 'few reports',
  castFrom: 'Cast from',
  noGetawayFrom: 'No getaways from',
  skillEstimatedNote: 'Skill levels estimated from the fish caught here.',
  noReports: 'No catches reported in WoW Forever yet.',
  zone: 'Zone',
  zoneNew: 'Zone · new in Forever',
  fishHeading: 'Fish',
  noCatch: 'No catch recorded yet.',
  poolsHeading: 'Pools (Classic data)',
  containersHeading: 'Crates, chests and bloated fish',
  fish: 'Fish',
  canContain: 'Can contain',
  whereToCatch: (n: number) => `Where to catch it (${n} zones)`,
  bloatedHeading: 'Rare bloated version',
  /** Text around a fish name. */
  rareCatchWith: ['A rare catch wherever you catch ', '.'] as [string, string],
  canContainClassic: 'Can contain (Classic data)',
  whereToFish: (n: number) => `Where to fish it up (${n} zones)`,
  loot: 'Loot',
  foundInside: 'Found inside',
  rareCatchWithShort: (fish: string) => `Rare catch with ${fish}`,
  fromPools: 'Fished from pools',
}

export type Strings = typeof en

const fr: Strings = {
  language: 'Langue',
  close: 'Fermer (Échap)',
  tagline: 'La pêche dans WoW Forever',
  searchPlaceholder: 'Chercher un poisson, une caisse ou un objet…',
  nothingFound: 'Aucun résultat',
  kindFish: 'Poisson',
  kindContainer: 'Caisse ou coffre',
  kindLoot: 'Butin',
  kindZone: 'Zone',
  mySkill: 'Ma compétence de pêche',
  skillPlaceholder: 'ex. 150',

  zonesAs: 'Zones en',
  zonesAsLabel: 'Affichage des zones',
  modes: { glow: 'Halo', shapes: 'Formes', dots: 'Points' },
  legend: 'Compétence sans perte',
  lockedHint: 'Les zones pâles demandent plus de compétence que la vôtre pour pêcher.',
  legendHover: 'Survolez une zone pour voir son nom et « compétence pour pêcher / pour ne plus perdre de poisson ».',
  legendTiles: 'Chaque zone indique « compétence pour pêcher / pour ne plus perdre de poisson ».',
  notOnMap: 'Hors carte :',
  footnote:
    'Les lieux de pêche des poissons et des caisses viennent des relevés « Pêché dans » de la base WoW Forever de Wowhead. ' +
    'Les niveaux de compétence, les bancs et le contenu des caisses sont encore des données de Classic, et les poissons ' +
    'nouveaux dans Forever manquent.',
  schematicMap: 'Carte schématique d’Azeroth',
  mapOf: (name: string) => `Carte : ${name}`,
  needs: (skill: number) => `requiert ${skill}`,
  zoneLabel: (name: string, skill: number) => `${name}, compétence ${skill} pour pêcher`,

  pickTitle: 'Choisissez une zone ou cherchez',
  tryThese: 'Par exemple',
  pickText:
    'Cliquez sur une zone pour voir ses poissons, ses bancs et ses caisses. Cherchez un poisson, une caisse ou un objet ' +
    'comme « Aigue-marine » pour éclairer toutes les zones où l’obtenir.',
  viewOnWowhead: 'Voir sur Wowhead ↗',
  classicOnly: 'Données de Classic, non confirmées dans Forever',
  reports: (catches: number, pct: number, lang: Lang) =>
    `${catches.toLocaleString(lang)} ${catches === 1 ? 'prise' : 'prises'}${catches < 10 ? ' (peu)' : ''} · ${share(pct, lang)} des prises ici`,
  skillShort: (cast: number, noGetaway: number, estimated?: boolean) =>
    `pêche à ${cast}, plus de poisson perdu à ${noGetaway}${estimated ? ' (estimé)' : ''}`,
  catches: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'prise' : 'prises'}`,
  fewReports: 'peu de relevés',
  castFrom: 'Pêche dès',
  noGetawayFrom: 'Sans perte dès',
  skillEstimatedNote: 'Compétences estimées d’après les poissons pêchés ici.',
  noReports: 'Aucune prise signalée dans WoW Forever pour l’instant.',
  zone: 'Zone',
  zoneNew: 'Zone · nouvelle dans Forever',
  fishHeading: 'Poissons',
  noCatch: 'Aucune prise enregistrée pour l’instant.',
  poolsHeading: 'Bancs (données de Classic)',
  containersHeading: 'Caisses, coffres et poissons boursouflés',
  fish: 'Poisson',
  canContain: 'Peut contenir',
  whereToCatch: (n: number) => `Où le pêcher (${n} zones)`,
  bloatedHeading: 'Version boursouflée rare',
  rareCatchWith: ['Une prise rare partout où l’on pêche : ', '.'],
  canContainClassic: 'Peut contenir (données de Classic)',
  whereToFish: (n: number) => `Où le pêcher (${n} zones)`,
  loot: 'Butin',
  foundInside: 'Se trouve dans',
  rareCatchWithShort: (fish: string) => `Prise rare avec : ${fish}`,
  fromPools: 'Pêché dans les bancs',
}

export const STRINGS: Record<Lang, Strings> = { en, fr }
