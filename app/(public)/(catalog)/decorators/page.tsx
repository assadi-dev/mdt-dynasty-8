import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(public)/catalog/components/page-placeholder"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalogDecorators.label,
    description: APP_PAGES.catalogDecorators.description,
  })
}

// La page publique des décorateurs (`/decorators`). **Page vide pour l'instant** : un titre et un texte (`PagePlaceholder`),
// là où mène « Voir les décorateurs » de la section « Les signatures » de l'accueil. La liste complète viendra de la
// lecture publique `GET /api/v1/decorators` ; la navbar et le pied de page viennent du layout du groupe `(catalog)`.
export default function Page() {
  return (
    <PagePlaceholder
      eyebrow={CATALOG.decoratorsPage.eyebrow}
      title={CATALOG.decoratorsPage.title}
      accent={CATALOG.decoratorsPage.accent}
      description={CATALOG.decoratorsPage.description}
    />
  )
}
