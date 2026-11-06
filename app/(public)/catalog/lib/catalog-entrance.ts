import type { CSSProperties } from "react"

// Calendrier de l'entrée des pages du catalogue public (`/properties`, `/decorators`), en secondes depuis le premier
// affichage. Une seule cascade, dans l'ordre de lecture : l'eyebrow, les deux moitiés du titre, le compteur, le panneau de
// filtres (`/properties` seulement), puis les cartes. Un
// écart de 0,1 s entre deux éléments : assez pour que l'ordre se lise, assez court pour que la première carte parte
// avant la demi-seconde (c'est le contenu qu'on vient voir). Le rythme est celui des en-têtes de section de l'accueil
// (`SectionHeader`), un peu resserré. Amplitudes et durées : `components/catalog-motion.module.css`.
export const CATALOG_ENTRANCE = {
  eyebrow: 0,
  title: 0.1,
  accent: 0.2,
  count: 0.3,
  panel: 0.38,
  cards: 0.48,
  // Une page sans panneau de filtres (`/decorators`) : les cartes suivent le compteur au même pas de 0,1 s. Avec `cards`
  // (0,48), le compteur et la première carte étaient séparés de 0,18 s, un trou mesuré à l'écran (≈ 185 ms entre leurs
  // apparitions, contre 100 ms entre le panneau et les cartes de `/properties`).
  cardsWithoutPanel: 0.4,
} as const

// Écart entre deux cartes qui entrent ensemble (une rangée) : 0,06 s, soit 0,18 s entre la première et la quatrième.
export const CARD_STAGGER = 0.06
// Au-delà du 5ᵉ rang, les cartes partent ensemble : le décalage est borné à 4 × 0,06 = 0,24 s, quelle que soit la taille
// du lot (les 12 cartes d'une page, deux rangées qui arrivent d'un coup à l'écran). Il ne s'accumule jamais d'une page à
// l'autre : chaque lot repart de zéro.
export const CARD_STAGGER_MAX_RANK = 4

// Le délai d'une carte selon son rang dans le lot qui entre en même temps.
export function cardDelay(rank: number) {
  return Math.min(rank, CARD_STAGGER_MAX_RANK) * CARD_STAGGER
}

// Le délai d'un élément, en variable CSS (lue par les animations du module CSS). Arrondi au centième : le même texte
// côté serveur et navigateur.
export function enterDelay(seconds: number): CSSProperties {
  return {
    "--enter-delay": `${Math.round(seconds * 100) / 100}s`,
  } as CSSProperties
}
