// The app's own text in each language.

import type { Lang } from './names'

/** A share of catches: "62%", "0.4%" or "under 0.1%"; compact, "<0.1%" for the last. */
export function share(pct: number, lang: Lang, compact = false) {
  const number = (digits: number) => pct.toLocaleString(lang, { maximumFractionDigits: digits, minimumFractionDigits: digits })
  if (lang === 'fr')
    return pct >= 1 ? `${number(0)} %` : pct >= 0.1 ? `${number(1)} %` : compact ? '< 0,1 %' : 'moins de 0,1 %'
  return pct >= 1 ? `${number(0)}%` : pct >= 0.1 ? `${number(1)}%` : compact ? '<0.1%' : 'under 0.1%'
}

/** What the gathering tabs say the same way. */
const enGathering = {
  skillPlaceholder: 'e.g. 120',
  lockedHint: 'Faded zones have nothing that would raise your skill.',

  // Map
  legendAt: (skill: number) => `Skill-ups at ${skill}`,
  worth: { some: 'Some', good: 'Good', best: 'Best' },
  levels: (levels: string) => `levels ${levels}`,
  skills: (skills: string) => `skill ${skills}`,
  noPoints: 'no more points here',

  // Guide
  maxed: 'You are at 300: there is nothing left to level.',
  bestAt: (skill: number) => `Best zones at ${skill}`,
  pathHeading: 'From 1 to 300',
  groups: { alliance: 'Alliance', horde: 'Horde', both: 'Both' },
  ranks: { journeyman: 'Journeyman', expert: 'Expert', artisan: 'Artisan' },
  train: (at: number, rank: string, cap: number) => `At ${at}, learn ${rank} from a trainer, or you stop at ${cap}.`,

  // Zones and what they have
  sides: { alliance: 'Alliance home zone', horde: 'Horde home zone' },
  skillNeeded: 'Skill needed',
  knownPlaces: 'Known places',
  levelLabel: 'Level',
  atSkill: (skill: number) => `At ${skill}:`,
  nothingForYou: 'nothing here gives points.',
  elite: 'Elite',
  level: (levels: string) => `level ${levels}`,
  skill: (skills: number | string) => `skill ${skills}`,
  skillFromTo: (from: number, to: number) => (to <= 300 ? `skill ${from}, grey at ${to}` : `skill ${from}`),
  greyAt: (skill: number) => `grey at ${skill}`,
  places: (n: number) => `${n} known places`,
  classicData: 'Classic data',
  pointsHeading: 'Gives points',
  whereHeading: (n: number) => `Where to find it (${n} ${n === 1 ? 'zone' : 'zones'})`,

  // What it gives
  lootZones: (n: number) => `Where to get it (${n} ${n === 1 ? 'zone' : 'zones'})`,

  // Map of one zone
  seenPlace: 'Seen in Forever',
  classicPlace: 'Classic data only',
  fadedPlaces: 'Faded: no points for you',
  spotsAt: (skill: number) => `Best spots at ${skill}`,
  spotsHint: 'Enter your skill at the top to see the best spots.',
  spotPlace: 'Coordinates on the zone’s map',
  andMore: (n: number) => `and ${n} more`,

  colours: { red: 'Too hard', orange: 'Orange', yellow: 'Yellow', green: 'Green', grey: 'Grey' },
  /** After a number of them. */
  coloursMany: { red: 'too hard', orange: 'orange', yellow: 'yellow', green: 'green', grey: 'grey' },

  // Only skinning's
  ofLevel: (levels: string) => `level ${levels} beasts`,
  beastLevels: 'Beast levels',
  eliteBeast: 'Elite beast',
  perPoint: (n: number) =>
    n === 1 ? 'Every orange beast should give a point.' : `Expect a point every ${n} orange beasts or so.`,
  lootGuess: 'A guess, from what other beasts of its level give in Classic.',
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
  kinds: { fish: 'Fish', container: 'Crate or chest', loot: 'Loot', beast: 'Beast', vein: 'Ore vein', herb: 'Herb', zone: 'Zone' },

  // What differs from one profession's tab to another's
  professions: 'Professions',
  // The player's own log
  log: {
    tab: 'My log',
    tagline: 'Where you fished and gathered',
    startTitle: 'See where you fished and gathered',
    startText: 'Open the log kept by the Fish Log addon, and everything you fished up, skinned, mined and picked goes on the map.',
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
      empty: 'That log is empty. Fish or gather a bit, then type /reload in the game.',
    },
    show: 'Show',
    kinds: { all: 'All', catch: 'Fishing', skin: 'Skinning', mine: 'Mining', herb: 'Herbalism' },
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
    labels: { catch: 'Catches', skin: 'Beasts skinned', mine: 'Times mined', herb: 'Herbs picked' },
    some: {
      catch: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'catch' : 'catches'}`,
      skin: (n: number, lang: Lang) => `${n.toLocaleString(lang)} skinned`,
      mine: (n: number, lang: Lang) => `mined ${n === 1 ? 'once' : `${n.toLocaleString(lang)} times`}`,
      herb: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'herb' : 'herbs'}`,
    },
    entries: (n: number, lang: Lang) => `${n.toLocaleString(lang)} logged`,
    days: (n: number, from: string, to: string) => `${n} days, from ${from} to ${to}`,
    zones: 'Zones',
    caught: 'What you caught',
    skinned: 'What you skinned',
    leather: 'Leather',
    mined: 'Veins you mined',
    ore: 'Ore and stones',
    picked: 'Herbs you picked',
  },

  fishing: {
    tab: 'Fishing',
    tagline: 'Fishing in WoW Forever',
    searchPlaceholder: 'Search a fish, crate or item…',
    skillPlaceholder: 'e.g. 150',
    lockedHint: 'Faded zones need more skill than yours to cast.',

    // Map
    legend: 'Skill for no getaways',
    legendHover: 'Hover a zone for its name and "skill to cast / skill for no getaways".',
    footnote:
      'Where fish and crates are caught comes from the "Fished in" catch reports in Wowhead\'s WoW Forever database. ' +
      'Skill levels, pools and crate contents are still Classic-era data, and fish new in Forever are missing.',
    zoneLabel: (name: string, skill: number) => `${name}, skill ${skill} to cast`,

    // Details
    pickTitle: 'Pick a zone or search',
    tryThese: 'For example',
    pickText:
      'Click a zone to see its fish, pools and crates. Search for a fish, a crate, or an item such as ' +
      '"Aquamarine" to light up every zone where you can get it.',
    classicOnly: 'Classic data, not confirmed in Forever',
    reports: (catches: number, pct: number, lang: Lang) =>
      `${catches.toLocaleString(lang)} ${catches === 1 ? 'catch' : 'catches'}${catches < 10 ? ' (few)' : ''} · ${share(pct, lang)} of all catches here`,
    skillShort: (cast: number, noGetaway: number, estimated?: boolean) =>
      `cast at ${cast}, no getaways at ${noGetaway}${estimated ? ' (estimated)' : ''}`,
    fewReports: 'few reports',
    castFrom: 'Cast from',
    noGetawayFrom: 'No getaways from',
    skillEstimatedNote: 'Skill levels estimated from the fish caught here.',
    noReports: 'No catches reported in WoW Forever yet.',
    fishHeading: 'Fish',
    noCatch: 'No catch recorded yet.',
    poolsHeading: 'Pools (Classic data)',
    containersHeading: 'Crates, chests and bloated fish',
    canContain: 'Can contain',
    whereToCatch: (n: number) => `Where to catch it (${n} zones)`,
    bloatedHeading: 'Rare bloated version',
    /** Text around a fish name. */
    rareCatchWith: ['A rare catch wherever you catch ', '.'] as [string, string],
    canContainClassic: 'Can contain (Classic data)',
    whereToFish: (n: number) => `Where to fish it up (${n} zones)`,
    foundInside: 'Found inside',
    rareCatchWithShort: (fish: string) => `Rare catch with ${fish}`,
    fromPools: 'Fished from pools',
  },
  skinning: {
    ...enGathering,
    tab: 'Skinning',
    tagline: 'Skinning in WoW Forever',
    searchPlaceholder: 'Search a zone, beast or leather…',
    legend: 'Skill for most beasts',
    legendHint: 'The skill needed to skin half of a zone’s beasts. Hover a zone for its name and its beasts’ levels.',
    legendAtHint: 'How many beasts give points at your skill, next to the best zone.',
    nothingKnown: 'no beasts known',
    footnote:
      ': beasts, their levels and where they are. Places marked “Classic data” have not been seen in Forever yet. ' +
      'When a beast changes color and how often it gives a point are estimates from Classic; they go by your skill without bonuses.',
    guideTitle: 'Level skinning',
    guideText: 'Enter your skinning skill at the top to light up the best zones for it, or pick a zone or a step below.',
    heading: 'Beasts',
    nothingHere: 'No beasts to skin known here.',
    stripKey: 'The bars show when a beast gives points, from skill 1 to 300.',
    stripKeyAt: 'The bars show when a beast gives points, from skill 1 to 300. The white mark is you.',
    lootKind: 'Leather',
    lootHeading: 'Leather',
    lootNote: 'How often a skin gives it in Classic. Forever may differ.',
    lootZonesNote: 'How many skins would give it if you skinned the beast at every known place once.',
    lootSources: 'Beasts that give it most often',
    ofAll: (percent: string) => `${percent} of skins there`,
    lootWhere: 'Where to get leather',
    lootMore: 'Search at the top for hides and scales.',
    showAll: 'Show all beasts of the zone',
    fadedOthers: 'Faded: other beasts',
    placesNote: 'Places are approximate: beasts roam, and there may be more.',
  },
  mining: {
    ...enGathering,
    tab: 'Mining',
    tagline: 'Mining in WoW Forever',
    searchPlaceholder: 'Search a zone, vein or ore…',
    legend: 'Skill for most veins',
    legendHint: 'The skill needed to mine half of a zone’s veins. Hover a zone for its name and the skill its veins need.',
    legendAtHint: 'How many veins give points at your skill, next to the best zone.',
    nothingKnown: 'no ore known',
    footnote:
      ': the veins that players have seen in Forever. The other places are Classic’s, from pfQuest, and so is what veins give, ' +
      'from CMaNGOS. Forever may differ, and ore that is new in it is missing. Colors go by your skill without bonuses.',
    guideTitle: 'Level mining',
    guideText: 'Enter your mining skill at the top to light up the best zones for it, or pick a zone or a step below.',
    heading: 'Veins',
    nothingHere: 'No ore known here.',
    stripKey: 'The bars show when a vein gives points, from skill 1 to 300.',
    stripKeyAt: 'The bars show when a vein gives points, from skill 1 to 300. The white mark is you.',
    lootKind: 'From mining',
    lootHeading: 'Ore and stones',
    lootNote: 'How often you get it each time you mine, in Classic. Forever may differ.',
    lootZonesNote: 'How many veins would give it if you mined once at every known place.',
    lootSources: 'Veins that give it most often',
    ofAll: (percent: string) => `${percent} of veins there`,
    lootWhere: 'Where to get ore',
    lootMore: 'Search at the top for other ore, stones and gems.',
    showAll: 'Show all veins of the zone',
    fadedOthers: 'Faded: other veins',
    placesNote: 'There isn’t always a vein, and several kinds can come up at the same place.',
  },
  herbalism: {
    ...enGathering,
    tab: 'Herbalism',
    tagline: 'Herbalism in WoW Forever',
    searchPlaceholder: 'Search a zone or herb…',
    legend: 'Skill for most herbs',
    legendHint: 'The skill needed to pick half of a zone’s herbs. Hover a zone for its name and the skill its herbs need.',
    legendAtHint: 'How many herbs give points at your skill, next to the best zone.',
    nothingKnown: 'no herbs known',
    footnote:
      ': the herbs that players have seen in Forever. The other places are Classic’s, from pfQuest. Forever may differ, ' +
      'and herbs that are new in it are missing. Colors go by your skill without bonuses.',
    guideTitle: 'Level herbalism',
    guideText: 'Enter your herbalism skill at the top to light up the best zones for it, or pick a zone or a step below.',
    heading: 'Herbs',
    nothingHere: 'No herbs known here.',
    stripKey: 'The bars show when an herb gives points, from skill 1 to 300.',
    stripKeyAt: 'The bars show when an herb gives points, from skill 1 to 300. The white mark is you.',
    lootKind: 'Found with herbs',
    lootHeading: 'Sometimes also gives',
    lootNote: 'How often, in Classic. Forever may differ.',
    lootZonesNote: 'How many herbs would give it if you picked the one at every known place once.',
    lootSources: 'Herbs that give it most often',
    ofAll: (percent: string) => `${percent} of herbs there`,
    lootWhere: '',
    lootMore: '',
    showAll: 'Show all herbs of the zone',
    fadedOthers: 'Faded: other herbs',
    placesNote: 'There isn’t always an herb at each of these places.',
  },

  // Map
  zonesAs: 'Zones as',
  zonesAsLabel: 'How zones are drawn',
  modes: { glow: 'Glow', shapes: 'Shapes', dots: 'Dots' },
  notOnMap: 'Not on the map:',
  mySkill: 'My skill',
  worldMap: 'World map',
  mapOf: (name: string) => `Map of ${name}`,
  needs: (skill: number) => `needs ${skill}`,

  // Panel
  viewOnWowhead: 'View on Wowhead ↗',
  zoneNew: 'Zone · new in Forever',
}

export type Strings = typeof en
/** The text of a gathering profession's tab. */
export type GatheringStrings = Strings['skinning']

const frGathering: typeof enGathering = {
  skillPlaceholder: 'ex. 120',
  lockedHint: 'Les zones pâles n’ont rien qui augmente votre compétence.',

  legendAt: (skill: number) => `Points à gagner à ${skill}`,
  worth: { some: 'Peu', good: 'Bien', best: 'Idéal' },
  levels: (levels: string) => `niveaux ${levels}`,
  skills: (skills: string) => `compétence ${skills}`,
  noPoints: 'plus de points ici',

  maxed: 'Vous êtes à 300 : il n’y a plus rien à monter.',
  bestAt: (skill: number) => `Meilleures zones à ${skill}`,
  pathHeading: 'De 1 à 300',
  groups: { alliance: 'Alliance', horde: 'Horde', both: 'Les deux' },
  ranks: { journeyman: 'Compagnon', expert: 'Expert', artisan: 'Artisan' },
  train: (at: number, rank: string, cap: number) => `À ${at}, apprenez le rang ${rank} chez un maître, sinon vous bloquez à ${cap}.`,

  sides: { alliance: 'Zone de l’Alliance', horde: 'Zone de la Horde' },
  skillNeeded: 'Compétence requise',
  knownPlaces: 'Emplacements connus',
  levelLabel: 'Niveau',
  atSkill: (skill: number) => `À ${skill} :`,
  nothingForYou: 'rien ici ne donne de points.',
  elite: 'Élite',
  level: (levels: string) => `niveau ${levels}`,
  skill: (skills: number | string) => `compétence ${skills}`,
  skillFromTo: (from: number, to: number) => (to <= 300 ? `compétence ${from}, gris à ${to}` : `compétence ${from}`),
  greyAt: (skill: number) => `gris à ${skill}`,
  places: (n: number) => `${n} emplacements connus`,
  classicData: 'données de Classic',
  pointsHeading: 'Donne des points',
  whereHeading: (n: number) => `Où la trouver (${n} ${n === 1 ? 'zone' : 'zones'})`,

  lootZones: (n: number) => `Où en trouver (${n} ${n === 1 ? 'zone' : 'zones'})`,

  seenPlace: 'Vu dans Forever',
  classicPlace: 'Données de Classic seulement',
  fadedPlaces: 'Pâle : aucun point pour vous',
  spotsAt: (skill: number) => `Meilleurs endroits à ${skill}`,
  spotsHint: 'Entrez votre compétence en haut pour voir les meilleurs endroits.',
  spotPlace: 'Coordonnées sur la carte de la zone',
  andMore: (n: number) => `et ${n} de plus`,

  colours: { red: 'Trop difficile', orange: 'Orange', yellow: 'Jaune', green: 'Vert', grey: 'Gris' },
  coloursMany: { red: 'trop difficiles', orange: 'orange', yellow: 'jaunes', green: 'vertes', grey: 'grises' },

  ofLevel: (levels: string) => `bêtes de niveau ${levels}`,
  beastLevels: 'Niveau des bêtes',
  eliteBeast: 'Bête élite',
  perPoint: (n: number) =>
    n === 1 ? 'Chaque bête orange devrait donner un point.' : `Comptez environ un point toutes les ${n} bêtes orange.`,
  lootGuess: 'Estimation, d’après ce que donnent d’autres bêtes de son niveau dans Classic.',
}

const fr: Strings = {
  language: 'Langue',
  close: 'Fermer (Échap)',
  nothingFound: 'Aucun résultat',
  crash: {
    title: 'Affichage impossible',
    text: 'Un problème est survenu. Recharger la page suffit en général.',
    reload: 'Recharger la page',
  },
  kinds: { fish: 'Poisson', container: 'Caisse ou coffre', loot: 'Butin', beast: 'Bête', vein: 'Filon', herb: 'Plante', zone: 'Zone' },

  professions: 'Métiers',
  log: {
    tab: 'Mon journal',
    tagline: 'Vos lieux de pêche et de récolte',
    startTitle: 'Voyez où vous avez pêché et récolté',
    startText: 'Ouvrez le journal de l’addon Fish Log : tout ce que vous avez pêché, dépecé, miné et cueilli apparaît sur la carte.',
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
      empty: 'Ce journal est vide. Pêchez ou récoltez un peu, puis tapez /reload dans le jeu.',
    },
    show: 'Montrer',
    kinds: { all: 'Tout', catch: 'Pêche', skin: 'Dépeçage', mine: 'Minage', herb: 'Herboristerie' },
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
    labels: { catch: 'Prises', skin: 'Bêtes dépecées', mine: 'Coups de pioche', herb: 'Plantes cueillies' },
    some: {
      catch: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'prise' : 'prises'}`,
      skin: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'dépecée' : 'dépecées'}`,
      mine: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'coup' : 'coups'} de pioche`,
      herb: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'plante' : 'plantes'}`,
    },
    entries: (n: number, lang: Lang) => `${n.toLocaleString(lang)} ${n === 1 ? 'note' : 'notes'}`,
    days: (n: number, from: string, to: string) => `${n} jours, du ${from} au ${to}`,
    zones: 'Zones',
    caught: 'Ce que vous avez pêché',
    skinned: 'Ce que vous avez dépecé',
    leather: 'Cuir',
    mined: 'Filons que vous avez minés',
    ore: 'Minerais et pierres',
    picked: 'Plantes que vous avez cueillies',
  },

  fishing: {
    tab: 'Pêche',
    tagline: 'La pêche dans WoW Forever',
    searchPlaceholder: 'Chercher un poisson, une caisse ou un objet…',
    skillPlaceholder: 'ex. 150',
    lockedHint: 'Les zones pâles demandent plus de compétence que la vôtre pour pêcher.',

    legend: 'Compétence sans perte',
    legendHover: 'Survolez une zone pour voir son nom et « compétence pour pêcher / pour ne plus perdre de poisson ».',
    footnote:
      'Les lieux de pêche des poissons et des caisses viennent des relevés « Pêché dans » de la base WoW Forever de Wowhead. ' +
      'Les niveaux de compétence, les bancs et le contenu des caisses sont encore des données de Classic, et les poissons ' +
      'nouveaux dans Forever manquent.',
    zoneLabel: (name: string, skill: number) => `${name}, compétence ${skill} pour pêcher`,
    pickTitle: 'Choisissez une zone ou cherchez',
    tryThese: 'Par exemple',
    pickText:
      'Cliquez sur une zone pour voir ses poissons, ses bancs et ses caisses. Cherchez un poisson, une caisse ou un objet ' +
      'comme « Aigue-marine » pour éclairer toutes les zones où l’obtenir.',
    classicOnly: 'Données de Classic, non confirmées dans Forever',
    reports: (catches: number, pct: number, lang: Lang) =>
      `${catches.toLocaleString(lang)} ${catches === 1 ? 'prise' : 'prises'}${catches < 10 ? ' (peu)' : ''} · ${share(pct, lang)} des prises ici`,
    skillShort: (cast: number, noGetaway: number, estimated?: boolean) =>
      `pêche à ${cast}, plus de poisson perdu à ${noGetaway}${estimated ? ' (estimé)' : ''}`,
    fewReports: 'peu de relevés',
    castFrom: 'Pêche dès',
    noGetawayFrom: 'Sans perte dès',
    skillEstimatedNote: 'Compétences estimées d’après les poissons pêchés ici.',
    noReports: 'Aucune prise signalée dans WoW Forever pour l’instant.',
    fishHeading: 'Poissons',
    noCatch: 'Aucune prise enregistrée pour l’instant.',
    poolsHeading: 'Bancs (données de Classic)',
    containersHeading: 'Caisses, coffres et poissons boursouflés',
    canContain: 'Peut contenir',
    whereToCatch: (n: number) => `Où le pêcher (${n} zones)`,
    bloatedHeading: 'Version boursouflée rare',
    rareCatchWith: ['Une prise rare partout où l’on pêche : ', '.'],
    canContainClassic: 'Peut contenir (données de Classic)',
    whereToFish: (n: number) => `Où le pêcher (${n} zones)`,
    foundInside: 'Se trouve dans',
    rareCatchWithShort: (fish: string) => `Prise rare avec : ${fish}`,
    fromPools: 'Pêché dans les bancs',
  },
  skinning: {
    ...frGathering,
    tab: 'Dépeçage',
    tagline: 'Le dépeçage dans WoW Forever',
    searchPlaceholder: 'Chercher une zone, une bête ou un cuir…',
    legend: 'Compétence pour la plupart des bêtes',
    legendHint: 'La compétence nécessaire pour dépecer la moitié des bêtes d’une zone. Survolez une zone pour voir son nom et le niveau de ses bêtes.',
    legendAtHint: 'Le nombre de bêtes qui donnent des points à votre compétence, par rapport à la meilleure zone.',
    nothingKnown: 'aucune bête connue',
    footnote:
      ' : les bêtes, leurs niveaux et leurs emplacements. Les emplacements « données de Classic » n’ont pas encore été vus dans Forever. ' +
      'Les changements de couleur et les chances de gagner un point sont estimés d’après Classic ; ils dépendent de votre compétence sans bonus.',
    guideTitle: 'Monter le dépeçage',
    guideText: 'Entrez votre compétence de dépeçage en haut pour éclairer les meilleures zones, ou choisissez une zone ou une étape ci-dessous.',
    heading: 'Bêtes',
    nothingHere: 'Aucune bête à dépecer connue ici.',
    stripKey: 'Les barres montrent quand une bête donne des points, de 1 à 300.',
    stripKeyAt: 'Les barres montrent quand une bête donne des points, de 1 à 300. Le trait blanc, c’est vous.',
    lootKind: 'Cuir',
    lootHeading: 'Cuir',
    lootNote: 'Part des dépeçages qui en donnent dans Classic. Forever peut différer.',
    lootZonesNote: 'Le nombre de dépeçages qui en donneraient en dépeçant une fois la bête de chaque emplacement connu.',
    lootSources: 'Bêtes qui en donnent le plus souvent',
    ofAll: (percent: string) => `${percent} des dépeçages`,
    lootWhere: 'Où trouver du cuir',
    lootMore: 'Cherchez les peaux et les écailles en haut de la page.',
    showAll: 'Montrer toutes les bêtes de la zone',
    fadedOthers: 'Pâle : autres bêtes',
    placesNote: 'Les emplacements sont approximatifs : les bêtes se déplacent, et il peut y en avoir d’autres.',
  },
  mining: {
    ...frGathering,
    tab: 'Minage',
    tagline: 'Le minage dans WoW Forever',
    searchPlaceholder: 'Chercher une zone, un filon ou un minerai…',
    legend: 'Compétence pour la plupart des filons',
    legendHint: 'La compétence nécessaire pour miner la moitié des filons d’une zone. Survolez une zone pour voir son nom et la compétence que demandent ses filons.',
    legendAtHint: 'Le nombre de filons qui donnent des points à votre compétence, par rapport à la meilleure zone.',
    nothingKnown: 'aucun filon connu',
    footnote:
      ' : les filons que des joueurs ont vus dans Forever. Les autres emplacements sont ceux de Classic, d’après pfQuest, et ce que ' +
      'donnent les filons aussi, d’après CMaNGOS. Forever peut différer, et ses nouveaux minerais manquent. Les couleurs dépendent de votre compétence sans bonus.',
    guideTitle: 'Monter le minage',
    guideText: 'Entrez votre compétence de minage en haut pour éclairer les meilleures zones, ou choisissez une zone ou une étape ci-dessous.',
    heading: 'Filons',
    nothingHere: 'Aucun filon connu ici.',
    stripKey: 'Les barres montrent quand un filon donne des points, de 1 à 300.',
    stripKeyAt: 'Les barres montrent quand un filon donne des points, de 1 à 300. Le trait blanc, c’est vous.',
    lootKind: 'Trouvé en minant',
    lootHeading: 'Minerais et pierres',
    lootNote: 'À chaque fois que vous minez, les chances d’en obtenir dans Classic. Forever peut différer.',
    lootZonesNote: 'Le nombre de filons qui en donneraient en minant une fois à chaque emplacement connu.',
    lootSources: 'Filons qui en donnent le plus souvent',
    ofAll: (percent: string) => `${percent} des filons`,
    lootWhere: 'Où trouver du minerai',
    lootMore: 'Cherchez les autres minerais, les pierres et les gemmes en haut de la page.',
    showAll: 'Montrer tous les filons de la zone',
    fadedOthers: 'Pâle : autres filons',
    placesNote: 'Il n’y a pas toujours de filon, et plusieurs sortes peuvent apparaître au même endroit.',
    whereHeading: (n: number) => `Où le trouver (${n} ${n === 1 ? 'zone' : 'zones'})`,
    coloursMany: { red: 'trop difficiles', orange: 'orange', yellow: 'jaunes', green: 'verts', grey: 'gris' },
  },
  herbalism: {
    ...frGathering,
    tab: 'Herboristerie',
    tagline: 'L’herboristerie dans WoW Forever',
    searchPlaceholder: 'Chercher une zone ou une plante…',
    legend: 'Compétence pour la plupart des plantes',
    legendHint: 'La compétence nécessaire pour cueillir la moitié des plantes d’une zone. Survolez une zone pour voir son nom et la compétence que demandent ses plantes.',
    legendAtHint: 'Le nombre de plantes qui donnent des points à votre compétence, par rapport à la meilleure zone.',
    nothingKnown: 'aucune plante connue',
    footnote:
      ' : les plantes que des joueurs ont vues dans Forever. Les autres emplacements sont ceux de Classic, d’après pfQuest. Forever peut ' +
      'différer, et ses nouvelles plantes manquent. Les couleurs dépendent de votre compétence sans bonus.',
    guideTitle: 'Monter l’herboristerie',
    guideText: 'Entrez votre compétence d’herboristerie en haut pour éclairer les meilleures zones, ou choisissez une zone ou une étape ci-dessous.',
    heading: 'Plantes',
    nothingHere: 'Aucune plante connue ici.',
    stripKey: 'Les barres montrent quand une plante donne des points, de 1 à 300.',
    stripKeyAt: 'Les barres montrent quand une plante donne des points, de 1 à 300. Le trait blanc, c’est vous.',
    lootKind: 'Trouvé avec des plantes',
    lootHeading: 'Donne parfois aussi',
    lootNote: 'À quelle fréquence, dans Classic. Forever peut différer.',
    lootZonesNote: 'Le nombre de plantes qui en donneraient en cueillant une fois celle de chaque emplacement connu.',
    lootSources: 'Plantes qui en donnent le plus souvent',
    ofAll: (percent: string) => `${percent} des plantes`,
    lootWhere: '',
    lootMore: '',
    showAll: 'Montrer toutes les plantes de la zone',
    fadedOthers: 'Pâle : autres plantes',
    placesNote: 'Il n’y a pas toujours une plante à chacun de ces endroits.',
  },

  zonesAs: 'Zones en',
  zonesAsLabel: 'Affichage des zones',
  modes: { glow: 'Halo', shapes: 'Formes', dots: 'Points' },
  notOnMap: 'Hors carte :',
  mySkill: 'Ma compétence',
  worldMap: 'Carte du monde',
  mapOf: (name: string) => `Carte : ${name}`,
  needs: (skill: number) => `requiert ${skill}`,

  viewOnWowhead: 'Voir sur Wowhead ↗',
  zoneNew: 'Zone · nouvelle dans Forever',
}

export const STRINGS: Record<Lang, Strings> = { en, fr }
