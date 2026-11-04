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

// Partagée avec les sections qui apparaissent au défilement : elle vit dans `catalog/lib/`.
export { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
