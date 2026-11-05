import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { ClassificationPageClient } from "./components/classification-page-client"
import { getClassificationAbilities } from "./services/classification.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.propertyTypesAndCategories.label,
    description: APP_PAGES.propertyTypesAndCategories.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). Les données se chargent
// côté navigateur (routes API + TanStack Query) ; l'API vérifie `property-type:read` et
// `property-category:read`. La page calcule ce que l'utilisateur peut faire (dont la lecture, qui demande
// aussi `manage-property-types-and-categories:read`), pour masquer les onglets et les actions refusés.
export default async function PropertyTypesAndCategoriesPage() {
  return (
    <ClassificationPageClient abilities={await getClassificationAbilities()} />
  )
}
