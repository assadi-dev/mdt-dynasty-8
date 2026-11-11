import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { PropertyNotFound } from "./components/property-not-found"

// Quand la page appelle `notFound()`, Next résout les métadonnées de ce fichier, pas celles de la page : le titre générique
// de la fiche (« Fiche du bien », le libellé du registre, qui ne dépend pas de l'id), sans rien du bien demandé.
export function generateMetadata(): Metadata {
  const page = APP_PAGES.catalogProperty("")
  return generateTitleMetadata({
    title: page.label,
    description: page.description,
  })
}

// La page « introuvable » de la fiche d'un bien : `page.tsx` appelle `notFound()` quand le service lève `NotFound` (id mal
// formé ou inconnu, bien supprimé, hors ligne ou sans photo). La lecture du bien a lieu **avant tout flux** (aucun
// `loading.tsx` ni `Suspense` au-dessus d'elle) : la réponse est un vrai 404, et Next y ajoute `noindex`.
//
// Next 16 sert alors une coquille HTML vide (`<html id="__next_error__">`) avec le flux RSC de cette page, que le
// navigateur affiche : le contenu n'est pas dans le HTML du serveur (cf. decisions/fiche-du-bien.md).
export default function NotFound() {
  return <PropertyNotFound />
}
