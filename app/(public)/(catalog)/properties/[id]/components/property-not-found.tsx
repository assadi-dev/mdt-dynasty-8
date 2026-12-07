import { ArrowLeft } from "lucide-react"

import {
  NotFoundLink,
  NotFoundScreen,
} from "@/app/(public)/catalog/components/not-found-screen"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"

const TEXTS = CATALOG.property.notFound

// « Bien introuvable » : la page d'un id mal formé ou inconnu, d'un bien supprimé, hors ligne ou sans photo — **le même
// contenu pour tous ces cas**, sans aucune donnée du bien (ni photo, ni nom) : rien ne laisse deviner qu'il existe hors
// du catalogue. Rendue par `not-found.tsx` (le serveur a appelé `notFound()`, réponse 404 `noindex`) et par
// `PropertyPageClient` quand la relecture d'une fiche ouverte répond 404 (le bien vient d'être retiré du catalogue).
// Sans hook : utilisable côté serveur comme côté client. La navbar et le pied de page viennent du layout `(catalog)`.
export function PropertyNotFound() {
  return (
    <NotFoundScreen
      eyebrow={TEXTS.eyebrow}
      title={TEXTS.title}
      accent={TEXTS.accent}
      description={TEXTS.description}
    >
      <NotFoundLink href={APP_PAGES.catalogProperties.path}>
        <ArrowLeft aria-hidden className="size-4 text-gold-soft" />
        {TEXTS.back}
      </NotFoundLink>
    </NotFoundScreen>
  )
}
