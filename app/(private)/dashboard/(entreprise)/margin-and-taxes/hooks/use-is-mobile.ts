"use client"

import { useMediaQuery } from "@/hooks/use-media-query"

// `sm` de Tailwind (40 rem) : dessous, la page Marges et taxes montre des cartes et un bouton flottant au lieu
// du tableau.
const SM_QUERY = "(min-width: 40rem)"

// Vrai sous `sm`. Le défaut (serveur, premier rendu, navigateur sans `matchMedia`) est le grand
// écran : le tableau, comme les autres pages ; les données se chargent côté navigateur, la bascule vers
// les cartes se fait à l'hydratation.
export function useIsMobile() {
  return !useMediaQuery(SM_QUERY, true)
}
