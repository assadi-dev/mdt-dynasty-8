// Calendrier de l'entrée du Hero, en secondes depuis l'hydratation. Une seule séquence, moins
// de 2 s : le titre d'abord, puis ce qui l'accompagne (cf.
// maquette/decisions/accueil-catalogue.md §11).
export const HERO_ENTRANCE = {
  firstLine: 0.1,
  secondLine: 0.4,
  eyebrow: 0.7,
  subtitleFirst: 0.95,
  subtitleSecond: 1.07,
  badge: 1.25,
  scrollLabel: 1.4,
} as const

// Motion écrit l'état de départ dans le HTML du serveur : sans JavaScript, personne ne le
// lèverait et le texte resterait invisible.
export const VISIBLE_WITHOUT_JS =
  "[@media(scripting:none)]:transform-none! [@media(scripting:none)]:opacity-100!"
