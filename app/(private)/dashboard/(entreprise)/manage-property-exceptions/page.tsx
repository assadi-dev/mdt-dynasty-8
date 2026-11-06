import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { FeaturedPropertiesPageClient } from "./components/featured-properties-page-client"
import { getFeaturedPropertiesAbilities } from "./services/featured-properties.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.managePropertyExceptions.label,
    description: APP_PAGES.managePropertyExceptions.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell. Les biens se chargent côté navigateur (route API +
// TanStack Query) ; la page ne calcule que ce que l'utilisateur peut faire, pour masquer les contrôles refusés (l'API refuse
// vraiment).
export default async function ManagePropertyExceptionsPage() {
  return (
    <FeaturedPropertiesPageClient
      abilities={await getFeaturedPropertiesAbilities()}
    />
  )
}
