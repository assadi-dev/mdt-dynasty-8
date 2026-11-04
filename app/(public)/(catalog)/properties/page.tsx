import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(public)/catalog/components/page-placeholder"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalogProperties.label,
    description: APP_PAGES.catalogProperties.description,
  })
}

// Le catalogue complet des biens (`/properties`). **Page vide pour l'instant** : un titre et un texte (`PagePlaceholder`),
// là où mène « Tout voir » de la Galerie de l'accueil. La page elle-même (filtres, grille à défilement infini) est décrite
// dans maquette/decisions/catalogue-biens.md ; la navbar et le pied de page viennent du layout du groupe `(catalog)`.
export default function Page() {
  return (
    <PagePlaceholder
      eyebrow={CATALOG.properties.eyebrow}
      title={CATALOG.properties.title}
      accent={CATALOG.properties.accent}
      description={CATALOG.properties.description}
    />
  )
}
