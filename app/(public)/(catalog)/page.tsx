import type { Metadata } from "next"

import { APP_PAGES } from "@/core/page-and-routes"
import { generateTitleMetadata } from "@/lib/page-metadata"

import { DecoratorsSection } from "./components/decorators/decorators-section"
import { GallerySection } from "./components/gallery/gallery-section"
import { HeroSection } from "./components/hero/hero-section"
import { SelectionSection } from "./components/selection/selection-section"

export function generateMetadata(): Metadata {
  return generateTitleMetadata({
    title: APP_PAGES.catalog.seo.title,
    description: APP_PAGES.catalog.seo.description,
    canonical: APP_PAGES.catalog.path,
  })
}

// L'accueil du catalogue : une suite de sections, chacune **un composant autonome** qui porte ses propres données,
// ses états et son interrupteur (cf. maquette/decisions/accueil-catalogue.md §13 et §14). Activer ou retirer une section,
// c'est une ligne ici. Les Décorateurs (« Les signatures ») suivent la Galerie. Navbar et pied de page sont dans le layout
// du groupe (`(catalog)/layout.tsx`), partagés avec les futures pages `/properties` et la fiche bien.
//
// `page.tsx` ne rend pas un unique `<NomPage>Client` (`convention-code.md`, règle 6) : aucun hook client n'est
// partagé par la page, chaque section est son propre îlot (le Hero, client ; la Sélection, serveur qui précharge ses
// biens puis rend son contenu client).
export default function Page() {
  return (
    <>
      <HeroSection />
      <SelectionSection />
      <GallerySection />
      <DecoratorsSection />
    </>
  )
}
