import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { HeroSection } from "./components/hero/hero-section"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalog.label,
    description: APP_PAGES.catalog.description,
  })
}

// Section par section (cf. maquette/decisions/accueil-catalogue.md) : Sélection, Galerie et
// Décorateurs viendront après le Hero. Navbar et pied de page sont dans le layout du groupe
// (`(catalog)/layout.tsx`), partagés avec les futures pages `/properties` et la fiche bien.
export default function Page() {
  return <HeroSection />
}
