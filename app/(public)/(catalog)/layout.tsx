import { CatalogFooter } from "@/app/(public)/catalog/components/footer/catalog-footer"
import { GlassNavbar } from "@/app/(public)/catalog/components/nav/glass-navbar"

// Enveloppe commune aux pages du catalogue public (`/`, `/properties`, la fiche bien et
// `/decorators`) : navbar et pied de page persistants, qui ne se remontent pas à chaque navigation
// entre ces pages (cf. maquette/decisions/accueil-catalogue.md). `/connexion` reste hors de
// ce groupe de routes, sans navbar ni footer.
export default function CatalogLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <GlassNavbar />
      {children}
      <CatalogFooter />
    </>
  )
}
