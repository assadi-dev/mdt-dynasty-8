import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"
import { PropertiesPageClient } from "./components/properties-page-client"
import { getPropertyAbilities } from "./services/properties.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.manageProperties.label,
    description: APP_PAGES.manageProperties.description,
  })
}

// La liste des biens (maquette `ohrcM`). Elle calcule ce que l'utilisateur peut faire, pour masquer
// « Ajouter » s'il est refusé (l'API refuse vraiment).
export default async function PropertiesPage() {
  return <PropertiesPageClient abilities={await getPropertyAbilities()} />
}
