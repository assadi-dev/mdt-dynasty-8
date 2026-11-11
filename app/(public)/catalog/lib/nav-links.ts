import { APP_PAGES } from "@/core/page-and-routes"

// Les liens du catalogue public, une seule liste pour la navbar du haut (`GlassNavbar`, dès `lg`) et la barre du bas
// (`CatalogTabBar`, sous `lg`) : chaque lien mène à sa page — « Biens » au catalogue (`/properties`), « Décorateurs » à la
// page des décorateurs (`/decorators`) — et l'icône est celle de la page dans `APP_PAGES`.
export const CATALOG_NAV_LINKS = [
  {
    label: "Accueil",
    href: APP_PAGES.catalog.path,
    icon: APP_PAGES.catalog.icon,
  },
  {
    label: "Biens",
    href: APP_PAGES.catalogProperties.path,
    icon: APP_PAGES.catalogProperties.icon,
  },
  {
    label: "Décorateurs",
    href: APP_PAGES.catalogDecorators.path,
    icon: APP_PAGES.catalogDecorators.icon,
  },
] as const

// La place que la barre du bas (`CatalogTabBar`) prend en bas de l'écran sous `lg` — 62 px de pilule et 12 px de marge, soit
// 80 px avec l'air autour : le pied de page la réserve, pour que son dernier bloc ne finisse pas dessous. Ici et non dans
// le composant de la barre : ce fichier n'est pas client, le pied de page (Server Component) peut en lire la valeur.
export const TAB_BAR_CLEARANCE = "pb-20 lg:pb-0"

// Un lien est actif sur sa page et sous elle : « Biens » reste allumé sur la fiche d'un bien
// (`/properties/[id]`). L'accueil (`/`) ne l'est que sur lui-même, sinon il serait allumé partout ;
// une ancre (`#…`) ne l'est jamais.
export function isCatalogNavLinkActive(href: string, pathname: string) {
  if (!href.startsWith("/")) return false
  if (href === APP_PAGES.catalog.path) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}
