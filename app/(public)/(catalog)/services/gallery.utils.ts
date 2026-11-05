import { APP_PAGES } from "@/core/page-and-routes"
import { toQueryString } from "@/lib/query-string"

// Ce que les filtres de la Galerie éditent avant « Valider » : du texte, `""` pour « tous ». Les noms (`search`,
// `typeId`, `categoryId`, `isAvailable`) sont ceux de la liste des biens (`listPropertiesSchema`, `GET /api/v1/properties`) : la
// page `/properties` les relira tels quels dans l'URL. `isAvailable` reste le texte de la query string (`"true"`,
// `"false"`), jamais un booléen.
export type GalleryFiltersDraft = {
  search: string
  typeId: string
  categoryId: string
  isAvailable: "" | "true" | "false"
}

export const EMPTY_GALLERY_FILTERS: GalleryFiltersDraft = {
  search: "",
  typeId: "",
  categoryId: "",
  isAvailable: "",
}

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
