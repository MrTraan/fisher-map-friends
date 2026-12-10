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
  nothingFound: 'Nothing found',
  crash: {
    title: 'This could not be shown',
    text: 'Something went wrong. Reloading the page usually helps.',
    reload: 'Reload the page',
  },
  kindFish: 'Fish',
  kindContainer: 'Crate or chest',
  kindLoot: 'Loot',
  kindBeast: 'Beast',
  kindZone: 'Zone',

  // What differs from one profession's tab to another's
  professions: 'Professions',
  // The player's own log
  log: {
    tab: 'My log',
    tagline: 'Where you fished and skinned',
    startTitle: 'See where you fished and skinned',
    startText: 'Open the log kept by the Fish Log addon, and every catch and every beast you skinned goes on the map.',
    startSave: 'In the game, type /reload or log out, so that the addon saves its log.',
    startOpen: 'Choose FishLog.lua below, or drop it on this page. It is usually here: ',
    account: 'your account',
    updateHow: 'To add what you logged since, type /reload in the game, then pick FishLog.lua again. It is usually here:',
    choose: 'Choose FishLog.lua',
    private: 'Your log stays in this browser. It is not uploaded anywhere.',
    noAddon: 'No addon yet?',
    getAddon: 'Get Fish Log',
    problems: {
      unreadable: 'That file could not be read. Is it the FishLog.lua in SavedVariables?',
      empty: 'That log is empty. Fish or skin a bit, then type /reload in the game.',
    },
    show: 'Show',
    kinds: { all: 'All', catch: 'Fishing', skin: 'Skinning' },
    replay: '▶ Replay',
    pause: '❚❚ Pause',
    replayLabel: 'How much of the log to show',
    note: 'Only what you logged, fishing schools included, so it won’t match the other tabs. Bigger marks mean more of them.',
    update: 'Update log',
    forget: 'Forget log',
    kept: 'Kept in this browser only.',
    noMap: 'There is no map of this place yet.',
    everywhere: 'Everywhere',
    nothingHere: 'Nothing logged here.',
    catchesLabel: 'Catches',
    skinsLabel: 'Beasts skinned',
    catches: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'catch' : 'catches'}`,
    skins: (n: number, lang: Lang) => `${n.toLocaleString(lang)} skinned`,
    entries: (n: number, lang: Lang) => `${n.toLocaleString(lang)} logged`,
    days: (n: number, from: string, to: string) => `${n} days, from ${from} to ${to}`,
    zones: 'Zones',
    caught: 'What you caught',
    skinned: 'What you skinned',
    leather: 'Leather',
  },

  fishing: {
    tab: 'Fishing',
    tagline: 'Fishing in WoW Forever',
    searchPlaceholder: 'Search a fish, crate or item…',
    mySkill: 'My fishing skill',
    skillPlaceholder: 'e.g. 150',
    lockedHint: 'Faded zones need more skill than yours to cast.',
  },
  skinning: {
    tab: 'Skinning',
    tagline: 'Skinning in WoW Forever',
    searchPlaceholder: 'Search a zone, beast or leather…',
    mySkill: 'My skinning skill',
    skillPlaceholder: 'e.g. 120',
    lockedHint: 'Faded zones have nothing that would raise your skill.',

    // Map
    legend: 'Skill for most beasts',
    legendHint: 'The skill needed to skin half of a zone’s beasts. Hover a zone for its name and its beasts’ levels.',
    legendAt: (skill: number) => `Skill-ups at ${skill}`,
    legendAtHint: 'How many beasts give points at your skill, next to the best zone.',
    worth: { some: 'Some', good: 'Good', best: 'Best' },
    levels: ([from, to]: [number, number]) => `levels ${from}–${to}`,
    noBeasts: 'no beasts known',
    noPoints: 'no more points here',
    footnote:
      ': beasts, their levels and where they are. Places marked “Classic data” have not been seen in Forever yet. ' +
      'When a beast changes color and how often it gives a point are estimates from Classic; they go by your skill without bonuses.',

    // Guide
    guideTitle: 'Level skinning',
    guideText: 'Enter your skinning skill at the top to light up the best zones for it, or pick a zone or a step below.',
    maxed: 'You are at 300: there is nothing left to level.',
    bestAt: (skill: number) => `Best zones at ${skill}`,
    perPoint: (n: number) =>
      n === 1 ? 'Every orange beast should give a point.' : `Expect a point every ${n} orange beasts or so.`,
    pathHeading: 'From 1 to 300',
    beastsOfLevel: (levels: string) => `level ${levels} beasts`,
    groups: { alliance: 'Alliance', horde: 'Horde', both: 'Both' },
    ranks: { journeyman: 'Journeyman', expert: 'Expert', artisan: 'Artisan' },
    train: (at: number, rank: string, cap: number) => `At ${at}, learn ${rank} from a trainer, or you stop at ${cap}.`,

    // Zones and beasts
    sides: { alliance: 'Alliance home zone', horde: 'Horde home zone' },
    beastLevels: 'Beast levels',
    skillNeeded: 'Skill needed',
    levelLabel: 'Level',
    beastsHeading: 'Beasts',
    noBeastsYet: 'No beasts to skin known here.',
    stripKey: 'The bars show when a beast gives points, from skill 1 to 300.',
    stripKeyAt: 'The bars show when a beast gives points, from skill 1 to 300. The white mark is you.',
    atSkill: (skill: number) => `At ${skill}:`,
    nothingForYou: 'nothing here gives points.',
    elite: 'Elite',
    eliteBeast: 'Elite beast',
    level: (levels: string) => `level ${levels}`,
    skillFromTo: (from: number, to: number) => (to <= 300 ? `skill ${from}, grey at ${to}` : `skill ${from}`),
    places: (n: number) => `${n} known places`,
    classicData: 'Classic data',
    pointsHeading: 'Gives points',

    // Leather
    leatherKind: 'Leather',
    leatherHeading: 'Leather',
    leatherNote: 'How often a skin gives it in Classic. Forever may differ.',
    leatherGuess: 'A guess, from what other beasts of its level give in Classic.',
    leatherZones: (n: number) => `Where to get it (${n} ${n === 1 ? 'zone' : 'zones'})`,
    leatherZonesNote: 'How many skins would give it if you skinned the beast at every known place once.',
    leatherBeasts: 'Beasts that give it most often',
    ofSkins: (percent: string) => `${percent} of skins there`,
    leatherWhere: 'Where to get leather',
    leatherMore: 'Search at the top for hides and scales.',

    // Map of one zone
    worldMap: 'World map',
    showAll: 'Show all beasts of the zone',
    seenPlace: 'Seen in Forever',
    classicPlace: 'Classic data only',
    fadedPlaces: 'Faded: no points for you',
    fadedOthers: 'Faded: other beasts',
    placesNote: 'Places are approximate: beasts roam, and there may be more.',
    spotsAt: (skill: number) => `Best spots at ${skill}`,
    spotsHint: 'Enter your skill at the top to see the best spots.',
    spotPlace: 'Coordinates on the zone’s map',
    andMore: (n: number) => `and ${n} more`,

    whereHeading: (n: number) => `Where to find it (${n} ${n === 1 ? 'zone' : 'zones'})`,
    colours: { red: 'Too hard', orange: 'Orange', yellow: 'Yellow', green: 'Green', grey: 'Grey' },
    /** After a number of beasts. */
    coloursMany: { red: 'too hard', orange: 'orange', yellow: 'yellow', green: 'green', grey: 'grey' },
  },

  // Map
  zonesAs: 'Zones as',
  zonesAsLabel: 'How zones are drawn',
  modes: { glow: 'Glow', shapes: 'Shapes', dots: 'Dots' },
  legend: 'Skill for no getaways',
  legendHover: 'Hover a zone for its name and "skill to cast / skill for no getaways".',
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
  nothingFound: 'Aucun résultat',
  crash: {
    title: 'Affichage impossible',
    text: 'Un problème est survenu. Recharger la page suffit en général.',
    reload: 'Recharger la page',
  },
  kindFish: 'Poisson',
  kindContainer: 'Caisse ou coffre',
  kindLoot: 'Butin',
  kindBeast: 'Bête',
  kindZone: 'Zone',

  professions: 'Métiers',
  log: {
    tab: 'Mon journal',
    tagline: 'Où vous avez pêché et dépecé',
    startTitle: 'Voyez où vous avez pêché et dépecé',
    startText: 'Ouvrez le journal de l’addon Fish Log : chaque prise et chaque bête dépecée apparaît sur la carte.',
    startSave: 'Dans le jeu, tapez /reload ou déconnectez-vous, pour que l’addon enregistre son journal.',
    startOpen: 'Choisissez FishLog.lua ci-dessous, ou déposez-le sur cette page. Il se trouve en général ici : ',
    account: 'votre compte',
    updateHow: 'Pour ajouter ce que vous avez noté depuis, tapez /reload dans le jeu, puis choisissez à nouveau FishLog.lua. Il se trouve en général ici :',
    choose: 'Choisir FishLog.lua',
    private: 'Votre journal reste dans ce navigateur. Il n’est envoyé nulle part.',
    noAddon: 'Pas encore l’addon ?',
    getAddon: 'Obtenir Fish Log',
    problems: {
      unreadable: 'Ce fichier n’a pas pu être lu. Est-ce bien le FishLog.lua de SavedVariables ?',
      empty: 'Ce journal est vide. Pêchez ou dépecez un peu, puis tapez /reload dans le jeu.',
    },
    show: 'Montrer',
    kinds: { all: 'Tout', catch: 'Pêche', skin: 'Dépeçage' },
    replay: '▶ Revoir',
    pause: '❚❚ Pause',
    replayLabel: 'Quelle partie du journal montrer',
    note: 'Seulement ce que vous avez noté, bancs de poissons compris : les autres onglets donnent d’autres chiffres. Plus une marque est grande, plus il y en a.',
    update: 'Mettre à jour',
    forget: 'Oublier le journal',
    kept: 'Gardé dans ce navigateur seulement.',
    noMap: 'Pas encore de carte de cet endroit.',
    everywhere: 'Partout',
    nothingHere: 'Rien de noté ici.',
    catchesLabel: 'Prises',
    skinsLabel: 'Bêtes dépecées',
    catches: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'prise' : 'prises'}`,
    skins: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'dépecée' : 'dépecées'}`,
    entries: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'note' : 'notes'}`,
    days: (n: number, from: string, to: string) => `${n} jours, du ${from} au ${to}`,
    zones: 'Zones',
    caught: 'Ce que vous avez pêché',
    skinned: 'Ce que vous avez dépecé',
    leather: 'Cuir',
  },

  fishing: {
    tab: 'Pêche',
    tagline: 'La pêche dans WoW Forever',
    searchPlaceholder: 'Chercher un poisson, une caisse ou un objet…',
    mySkill: 'Ma compétence de pêche',
    skillPlaceholder: 'ex. 150',
    lockedHint: 'Les zones pâles demandent plus de compétence que la vôtre pour pêcher.',
  },
  skinning: {
    tab: 'Dépeçage',
    tagline: 'Le dépeçage dans WoW Forever',
    searchPlaceholder: 'Chercher une zone, une bête ou un cuir…',
    mySkill: 'Ma compétence de dépeçage',
    skillPlaceholder: 'ex. 120',
    lockedHint: 'Les zones pâles n’ont rien qui augmente votre compétence.',

    legend: 'Compétence pour la plupart des bêtes',
    legendHint: 'La compétence nécessaire pour dépecer la moitié des bêtes d’une zone. Survolez une zone pour voir son nom et le niveau de ses bêtes.',
    legendAt: (skill: number) => `Points à gagner à ${skill}`,
    legendAtHint: 'Le nombre de bêtes qui donnent des points à votre compétence, par rapport à la meilleure zone.',
    worth: { some: 'Peu', good: 'Bien', best: 'Idéal' },
    levels: ([from, to]: [number, number]) => `niveaux ${from}–${to}`,
    noBeasts: 'aucune bête connue',
    noPoints: 'plus de points ici',
    footnote:
      ' : les bêtes, leurs niveaux et leurs emplacements. Les emplacements « données de Classic » n’ont pas encore été vus dans Forever. ' +
      'Les changements de couleur et les chances de gagner un point sont estimés d’après Classic ; ils dépendent de votre compétence sans bonus.',

    guideTitle: 'Monter le dépeçage',
    guideText: 'Entrez votre compétence de dépeçage en haut pour éclairer les meilleures zones, ou choisissez une zone ou une étape ci-dessous.',
    maxed: 'Vous êtes à 300 : il n’y a plus rien à monter.',
    bestAt: (skill: number) => `Meilleures zones à ${skill}`,
    perPoint: (n: number) =>
      n === 1 ? 'Chaque bête orange devrait donner un point.' : `Comptez environ un point toutes les ${n} bêtes orange.`,
    pathHeading: 'De 1 à 300',
    beastsOfLevel: (levels: string) => `bêtes de niveau ${levels}`,
    groups: { alliance: 'Alliance', horde: 'Horde', both: 'Les deux' },
    ranks: { journeyman: 'Compagnon', expert: 'Expert', artisan: 'Artisan' },
    train: (at: number, rank: string, cap: number) => `À ${at}, apprenez le rang ${rank} chez un maître, sinon vous bloquez à ${cap}.`,

    sides: { alliance: 'Zone de l’Alliance', horde: 'Zone de la Horde' },
    beastLevels: 'Niveau des bêtes',
    skillNeeded: 'Compétence requise',
    levelLabel: 'Niveau',
    beastsHeading: 'Bêtes',
    noBeastsYet: 'Aucune bête à dépecer connue ici.',
    stripKey: 'Les barres montrent quand une bête donne des points, de 1 à 300.',
    stripKeyAt: 'Les barres montrent quand une bête donne des points, de 1 à 300. Le trait blanc, c’est vous.',
    atSkill: (skill: number) => `À ${skill} :`,
    nothingForYou: 'rien ici ne donne de points.',
    elite: 'Élite',
    eliteBeast: 'Bête élite',
    level: (levels: string) => `niveau ${levels}`,
    skillFromTo: (from: number, to: number) => (to <= 300 ? `compétence ${from}, gris à ${to}` : `compétence ${from}`),
    places: (n: number) => `${n} emplacements connus`,
    classicData: 'données de Classic',
    pointsHeading: 'Donne des points',

    leatherKind: 'Cuir',
    leatherHeading: 'Cuir',
    leatherNote: 'Part des dépeçages qui en donnent dans Classic. Forever peut différer.',
    leatherGuess: 'Estimation, d’après ce que donnent d’autres bêtes de son niveau dans Classic.',
    leatherZones: (n: number) => `Où en trouver (${n} ${n === 1 ? 'zone' : 'zones'})`,
    leatherZonesNote: 'Le nombre de dépeçages qui en donneraient en dépeçant une fois la bête de chaque emplacement connu.',
    leatherBeasts: 'Bêtes qui en donnent le plus souvent',
    ofSkins: (percent: string) => `${percent} des dépeçages`,
    leatherWhere: 'Où trouver du cuir',
    leatherMore: 'Cherchez les peaux et les écailles en haut de la page.',

    worldMap: 'Carte du monde',
    showAll: 'Montrer toutes les bêtes de la zone',
    seenPlace: 'Vu dans Forever',
    classicPlace: 'Données de Classic seulement',
    fadedPlaces: 'Pâle : aucun point pour vous',
    fadedOthers: 'Pâle : autres bêtes',
    placesNote: 'Les emplacements sont approximatifs : les bêtes se déplacent, et il peut y en avoir d’autres.',
    spotsAt: (skill: number) => `Meilleurs endroits à ${skill}`,
    spotsHint: 'Entrez votre compétence en haut pour voir les meilleurs endroits.',
    spotPlace: 'Coordonnées sur la carte de la zone',
    andMore: (n: number) => `et ${n} de plus`,

    whereHeading: (n: number) => `Où la trouver (${n} ${n === 1 ? 'zone' : 'zones'})`,
    colours: { red: 'Trop difficile', orange: 'Orange', yellow: 'Jaune', green: 'Vert', grey: 'Gris' },
    coloursMany: { red: 'trop difficiles', orange: 'orange', yellow: 'jaunes', green: 'vertes', grey: 'grises' },
  },

  zonesAs: 'Zones en',
  zonesAsLabel: 'Affichage des zones',
  modes: { glow: 'Halo', shapes: 'Formes', dots: 'Points' },
  legend: 'Compétence sans perte',
  legendHover: 'Survolez une zone pour voir son nom et « compétence pour pêcher / pour ne plus perdre de poisson ».',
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
