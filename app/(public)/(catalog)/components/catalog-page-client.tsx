"use client"

import { HeroSection } from "./hero/hero-section"
import { SelectionSection } from "./selection/selection-section"

// L'accueil du catalogue, section par section (cf. maquette/decisions/accueil-catalogue.md §4). Navbar et pied de
// page sont dans le layout du groupe (`(catalog)/layout.tsx`). Galerie et Décorateurs viendront après la Sélection.
export function CatalogPageClient() {
  return (
    <>
      <HeroSection />
      <SelectionSection />
    </>
  )
}
