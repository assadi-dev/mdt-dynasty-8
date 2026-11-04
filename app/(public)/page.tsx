import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalog.label,
    description: APP_PAGES.catalog.description,
  })
}

// Section par section (cf. maquette/decisions/accueil-catalogue.md) : Hero, Sélection, Galerie,
// Décorateurs, Footer viendront remplacer ce placeholder.
export default function Page() {
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <p className="text-lux-cream">Accueil du catalogue — en construction.</p>
    </main>
  )
}
