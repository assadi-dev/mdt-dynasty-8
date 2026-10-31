import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { PropertiesPageClient } from "../../(entreprise)/manage-properties/components/properties-page-client"
import { getAvailablePropertyAbilities } from "../../(entreprise)/manage-properties/services/properties.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.availableProperties.label,
    description: APP_PAGES.availableProperties.description,
  })
}

// Les biens disponibles : la gestion de la disponibilité. C'est la liste de la page Biens (tableau ou cartes, mêmes
// recherche et filtres, `?vue=`) : **tous** les biens, disponibles ou non, sans la colonne « En ligne », sans actions, sans
// sélection ni « Ajouter ».
// Les composants sont ceux de la page Biens (`scope="available"`), pas une copie. La colonne « Disponible » ne
// s'affiche qu'avec `available-properties:update-availability` ou `property:update-availability`. L'API
// (`GET /api/v1/available-properties`) vérifie `available-properties:read`.
export default async function AvailablePropertiesPage() {
  return (
    <PropertiesPageClient
      abilities={await getAvailablePropertyAbilities()}
      scope="available"
    />
  )
}
