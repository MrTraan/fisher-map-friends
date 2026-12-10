// French text written by hand: notes, pool names and loot that is not a single item.
// Game names of zones and items are generated in src/data/namesFr.ts. Place names below
// are the game's own French names (from its area table); pool names are Wowhead's
// French Forever names.

/** Fish notes, by fish id. */
export const FISH_NOTES_FR: Record<string, string> = {
  smallfish: 'Cuisine (compétence 1).',
  'mud-snapper': 'Cuisine.',
  mackerel: 'Cuisine (compétence 1).',
  catfish: 'Cuisine.',
  albacore: 'Cuisine.',
  'loch-frenzy': 'Cuisine. Loch Modan uniquement.',
  deviate: 'Délice déviant savoureux ; alchimie.',
  sagefish: 'Cuisine : nourriture de dégâts des sorts.',
  'greater-sagefish': 'Cuisine : nourriture de dégâts des sorts.',
  blackmouth: 'Alchimie : huile de bouche-noire.',
  firefin: 'Alchimie : huile de feu.',
  eel: 'Alchimie : huile de pierre-écaille. Plus fréquent la nuit.',
  trout: 'Cuisine.',
  cod: 'Cuisine.',
  yellowtail: 'Cuisine.',
  redgill: 'Cuisine.',
  nightfin: 'Cuisine : nourriture de dégâts des sorts. Plus fréquent de minuit à 6 h.',
  sunscale: 'Cuisine : nourriture de puissance d’attaque. Plus fréquent de midi à 18 h.',
  whitescale: 'Cuisine.',
  mightfish: 'Cuisine : nourriture de puissance d’attaque.',
  'large-mightfish': 'Cuisine : nourriture de puissance d’attaque.',
  'summer-bass': "En été seulement (environ du 20 mars au 22 septembre).",
  'winter-squid': 'En hiver seulement (environ du 23 septembre au 19 mars). Cuisine : nourriture de coup critique.',
  lobster: 'Cuisine.',
  'lightning-eel': 'Cuisine.',
  armorfish: 'Alchimie.',
  clam: "S'ouvre et donne de la chair de palourde piquante, parfois une perle.",
  ahi: 'Poisson de quête de Nat Pagle. La Verdantis.',
  mahi: 'Poisson de quête de Nat Pagle. Grève de Brumejonc.',
  striker: "Poisson de quête de Nat Pagle. Grève de Sar'theris.",
  sailfin: 'Poisson de quête de Nat Pagle. Côte sauvage.',
  tastyfish: 'Seulement pendant le concours de pêche de Strangleronce, dans les bancs.',
}

/** Zone notes, by zone id. */
export const ZONE_NOTES_FR: Record<string, string> = {
  riverglades: 'Nouvelle zone de niveau 35-45, à l’est des Terres ingrates et des Steppes ardentes.',
  zephras: 'Nouvelle zone de départ de niveau 1-12, une île volante accessible en dirigeable.',
}

/** Notes about fishing in a zone, by zone id. */
export const FISHING_NOTES_FR: Record<string, string> = {
  azshara:
    "La Baie des tempêtes est une sous-zone plus difficile (Classic : 330 pour pêcher, 425 pour ne plus perdre de poisson). Le grand barracuda cru et le homard Pince-noire viennent de là.",
  stv: "La côte sud (Le Rivage cruel, Ile aux jagueros) est plus difficile (Classic : 205 pour pêcher, 300 pour ne plus perdre de poisson).",
}

/** Container notes, by container id. */
export const CONTAINER_NOTES_FR: Record<string, string> = {
  'small-locked-chest': 'Crochetage 1 requis.',
  'sturdy-locked-chest': 'Crochetage 70 requis.',
  'ironbound-locked-chest': 'Crochetage 175 requis.',
  'reinforced-locked-chest': 'Crochetage 250 requis. Baie des tempêtes uniquement.',
}

/** Container kinds. */
export const CONTAINER_KINDS_FR: Record<string, string> = {
  crate: 'caisse',
  trunk: 'malle',
  'locked chest': 'coffre verrouillé',
  'bloated fish': 'poisson boursouflé',
  other: 'autre',
}

/** Pool names, by pool id. */
export const POOL_NAMES_FR: Record<string, string> = {
  'firefin-school': 'Banc de lutjans de nagefeu',
  'blackmouth-school': 'Banc de bouches-noires huileux',
  'sagefish-school': 'Banc de sagerelles',
  'eel-swarm': "Banc d'anguilles pierre-écaille",
  'oil-spill': 'Nappe de pétrole',
  'deviate-school': 'Banc de poissons déviants',
  'elemental-water': "Remous d'eau élémentaire",
}

/** Pool notes, by pool id. */
export const POOL_NOTES_FR: Record<string, string> = {
  'firefin-school': 'Eau salée.',
  'blackmouth-school': 'Eau salée.',
  'sagefish-school': 'Eau douce. Vu dans WoW Forever par un joueur.',
  'eel-swarm': 'Eau salée.',
  'deviate-school': 'Les oasis.',
  'elemental-water': 'Baie des tempêtes.',
}

/** Loot that is a group of items rather than one item; "(item level …)" is translated apart. */
export const LOOT_GROUPS_FR: Record<string, string> = {
  'Low-level buff scrolls': 'Parchemins de bas niveau',
  Recipes: 'Recettes',
  'Uncommon gear': 'Équipement peu commun',
  'Recipes and uncommon gear': 'Recettes et équipement peu commun',
  'Leather bags': 'Sacs en cuir',
  Sacks: 'Sacs',
  Cloth: 'Tissu',
  Leather: 'Cuir',
  'Uncommon rings': 'Anneaux peu communs',
  'Amulets and rings': 'Amulettes et anneaux',
  Rings: 'Anneaux',
}
