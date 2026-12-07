// Calendrier de l'entrée du Hero, en secondes depuis le premier affichage. Une seule séquence, moins
// de 2 s : le titre d'abord, puis ce qui l'accompagne (cf.
// maquette/decisions/accueil-catalogue.md §11). Le mouvement lui-même est dans `hero-entrance.module.css`.
export const HERO_ENTRANCE = {
  firstLine: 0.1,
  secondLine: 0.4,
  eyebrow: 0.7,
  subtitleFirst: 0.95,
  subtitleSecond: 1.07,
  scrollLabel: 1.4,
} as const
