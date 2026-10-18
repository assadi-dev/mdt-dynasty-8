import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { PropertiesPageClient } from "./components/properties-page-client"
import { getPropertyAbilities } from "./services/properties.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.properties.label,
    description: APP_PAGES.properties.description,
  })
}

// La liste des biens. Pas encore de maquette : la page ne porte que le lien vers l'éditeur. Elle
// calcule ce que l'utilisateur peut faire, pour masquer le lien s'il est refusé (l'API refuse
// vraiment).
export default async function PropertiesPage() {
  return <PropertiesPageClient abilities={await getPropertyAbilities()} />
}
