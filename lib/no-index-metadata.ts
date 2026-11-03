import type { Metadata } from "next"

// Pages qui demandent une connexion (et création du premier Admin) : jamais indexées.
// Posé par le layout du groupe, hérité par toutes ses pages (cf. `app/robots.ts`).
// Dans son propre fichier : `lib/page-metadata.ts` valide `ENV` à l'import, ce qu'un layout
// (et son test) n'a pas à subir pour une simple constante.
export const NO_INDEX_METADATA: Metadata = {
  robots: { index: false, follow: false },
}
