import {
  EMPTY_PROPERTY_FILTERS,
  type PropertyFiltersDraft,
} from "@/app/(public)/catalog/lib/property-filters"
import { APP_PAGES } from "@/core/page-and-routes"
import { toQueryString } from "@/lib/query-string"

// Ce que les filtres de la Galerie éditent avant « Valider » : le brouillon commun aux filtres des biens du catalogue
// public (`PropertyFiltersDraft`, `app/(public)/catalog/lib/property-filters.ts`). Ses noms sont ceux de l'URL de
// `/properties`, qui les relit tels quels.
export type GalleryFiltersDraft = PropertyFiltersDraft

export const EMPTY_GALLERY_FILTERS: GalleryFiltersDraft = EMPTY_PROPERTY_FILTERS

// L'adresse de `/properties` avec les filtres posés en paramètres :
// `/properties?search=villa&typeId=…&categoryId=…&isAvailable=true`.
// Un filtre vide est omis (la page applique alors son défaut) ; aucun filtre, c'est `/properties` tout court.
export function toPropertiesUrl(draft: GalleryFiltersDraft) {
  const query = toQueryString({
    search: draft.search.trim(),
    typeId: draft.typeId,
    categoryId: draft.categoryId,
    isAvailable: draft.isAvailable,
  })
  const { path } = APP_PAGES.catalogProperties
  return query ? `${path}?${query}` : path
}
