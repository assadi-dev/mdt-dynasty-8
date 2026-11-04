import type { Metadata } from "next"

import { Eyebrow } from "@/app/(public)/catalog/components/eyebrow"
import { CATALOG } from "@/constants/catalog"
import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalogProperties.label,
    description: APP_PAGES.catalogProperties.description,
  })
}

// Le catalogue complet des biens (`/properties`). **Page vide pour l'instant** : un titre et un texte, là où mène « Tout
// voir » de la Galerie de l'accueil. La page elle-même (filtres, grille à défilement infini) est décrite dans
// maquette/decisions/catalogue-biens.md ; la navbar et le pied de page viennent du layout du groupe `(catalog)`.
export default function Page() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-lux-ink px-6 pt-40 pb-32 text-center">
      <Eyebrow rule="both">{CATALOG.properties.eyebrow}</Eyebrow>
      <h1 className="flex flex-wrap justify-center gap-x-4 font-lux text-lux-cream">
        <span className="text-[44px] leading-[1.1] font-normal sm:text-[64px]">
          {CATALOG.properties.title}
        </span>
        <span className="text-[46px] leading-[1.1] font-medium text-lux-gold italic sm:text-[66px]">
          {CATALOG.properties.accent}
        </span>
      </h1>
      <p className="max-w-[520px] font-lux-body text-[14.5px] leading-[1.7] text-lux-muted">
        {CATALOG.properties.description}
      </p>
    </main>
  )
}
