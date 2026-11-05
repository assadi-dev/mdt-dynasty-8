import type { Metadata } from "next"

import { PagePlaceholder } from "@/app/(public)/catalog/components/page-placeholder"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata, type PageProps } from "@/lib/page-metadata"

export async function generateMetadata({
  params,
}: PageProps<{ id: string }>): Promise<Metadata> {
  const { id } = await params
  const page = APP_PAGES.catalogProperty(id)
  return generateTitleMetadata({
    title: page.label,
    description: page.description,
  })
}

// La fiche publique d'un bien (`/properties/[id]`), où mène le bouton de chaque carte de la Galerie. **Page vide pour
// l'instant**, comme `/properties` : le même `PagePlaceholder`, avec ses propres textes. Elle n'interroge pas le bien :
// l'identifiant ne sert qu'à construire l'entrée du registre, un `id` inconnu affiche la même page. La fiche elle-même est
// décrite dans maquette/decisions/fiche-bien-catalogue.md.
export default function Page() {
  return (
    <PagePlaceholder
      eyebrow={CATALOG.property.eyebrow}
      title={CATALOG.property.title}
      accent={CATALOG.property.accent}
      description={CATALOG.property.description}
    />
  )
}
