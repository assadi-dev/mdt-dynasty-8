import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { CatalogPageClient } from "./components/catalog-page-client"
import { getGalleryAbilities } from "./services/gallery.abilities"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.manageCatalog.label,
    description: APP_PAGES.manageCatalog.description,
  })
}

// Le titre et le fil d'Ariane sont affichés par la topbar du shell (cf. layout). La galerie se charge côté navigateur
// (route API + TanStack Query) ; la page ne calcule que ce que l'utilisateur peut faire, pour masquer les contrôles
// refusés (l'API refuse vraiment).
export default async function ManageCatalogPage() {
  return <CatalogPageClient abilities={await getGalleryAbilities()} />
}
