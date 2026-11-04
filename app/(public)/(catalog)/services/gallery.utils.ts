import type { GalleryQueryDto } from "@/features/gallery/dto/schema"

// Ce que la barre de filtres édite avant « Valider » : du texte, `""` pour « tous ». Le brouillon n'est jamais envoyé
// tel quel, `toGalleryQuery` en fait la requête.
export type GalleryFiltersDraft = {
  search: string
  categoryId: string
  availability: "" | NonNullable<GalleryQueryDto["availability"]>
}

export const EMPTY_GALLERY_FILTERS: GalleryFiltersDraft = {
  search: "",
  categoryId: "",
  availability: "",
}

// La requête d'un brouillon : un filtre vide est omis (l'API applique alors son défaut, et `{}` reste la clé de la
// lecture sans filtre, celle que la section précharge).
export function toGalleryQuery(draft: GalleryFiltersDraft): GalleryQueryDto {
  const search = draft.search.trim()
  return {
    ...(search && { search }),
    ...(draft.categoryId && { categoryId: draft.categoryId }),
    ...(draft.availability && { availability: draft.availability }),
  }
}

// La galerie est-elle filtrée ? Elle l'est dès qu'un filtre est posé : un résultat vide n'a alors pas le même sens
// (« aucun bien ne correspond » plutôt que « la galerie est vide »).
export const isGalleryFiltered = (query: GalleryQueryDto) =>
  Object.keys(query).length > 0
