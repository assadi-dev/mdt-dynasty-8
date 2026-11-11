import { CatalogFooter } from "@/app/(public)/catalog/components/footer/catalog-footer"
import { CatalogTabBar } from "@/app/(public)/catalog/components/nav/catalog-tab-bar"
import { GlassNavbar } from "@/app/(public)/catalog/components/nav/glass-navbar"
import { MobileNavbar } from "@/app/(public)/catalog/components/nav/mobile-navbar"

// Enveloppe commune aux pages du catalogue public (`/`, `/properties`, la fiche bien et
// `/decorators`) : navbar (`GlassNavbar` dès `lg`, `MobileNavbar` en dessous), barre du bas (mobile)
// et pied de page persistants, qui ne se remontent pas à chaque navigation entre ces pages (cf.
// maquette/decisions/accueil-catalogue.md). `/connexion` reste hors de ce groupe de routes, sans
// navbar, barre du bas ni footer.
export default function CatalogLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <GlassNavbar />
      <MobileNavbar />
      {children}
      <CatalogFooter />
      <CatalogTabBar />
    </>
  )
}
