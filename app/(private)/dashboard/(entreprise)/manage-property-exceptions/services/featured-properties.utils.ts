import { arrangeBy } from "@/components/shared/PhotoUploader/photo-rules"
import {
  FEATURED_PROPERTIES_MAX,
  type FeaturedPropertyOption,
} from "@/features/featured-properties/dto/schema"
import { normalizeText } from "@/lib/normalize-text"

import type {
  FeaturedDraft,
  FeaturedDraftAction,
  FeaturedDraftProperty,
  FeaturedPropertyFilters,
} from "../types/featured-properties"

// Une liste de choix de Base UI n'a pas de valeur vide : « Toutes catégories » et « Tous les types » portent celle-ci.
export const ALL_FILTER = "all"

// Les règles du brouillon, sans React : testées seules.
export function featuredDraftReducer(
  draft: FeaturedDraft,
  action: FeaturedDraftAction
): FeaturedDraft {
  switch (action.type) {
    case "add":
      if (
        draft.length >= FEATURED_PROPERTIES_MAX ||
        draft.some(({ id }) => id === action.property.id)
      ) {
        return draft
      }
      return [...draft, action.property]
    case "remove":
      return draft.filter(({ id }) => id !== action.id)
    case "move": {
      const from = draft.findIndex(({ id }) => id === action.id)
      const to = from + action.offset
      if (from < 0 || to < 0 || to >= draft.length) return draft
      const next = [...draft]
      next.splice(to, 0, ...next.splice(from, 1))
      return next
    }
    case "reorder":
      return arrangeBy(draft, action.ids)
  }
}

// Le brouillon diffère-t-il de la liste enregistrée ? L'ordre compte : c'est lui qui donne les positions.
export function hasChanges(saved: FeaturedDraft, draft: FeaturedDraft) {
  return (
    saved.length !== draft.length ||
    saved.some(({ id }, index) => id !== draft[index]?.id)
  )
}

export function toPublishDto(draft: FeaturedDraft) {
  return { propertyIds: draft.map(({ id }) => id) }
}

// Un bien des choix, tel que le brouillon le garde : un bien proposé est toujours en ligne.
export function toDraftProperty(
  option: FeaturedPropertyOption
): FeaturedDraftProperty {
  return {
    id: option.id,
    name: option.name,
    tagline: option.tagline,
    address: option.address,
    isFurnished: option.isFurnished,
    chestType: option.chestType,
    chestCapacity: option.chestCapacity,
    coverUrl: option.coverUrl,
    isOnline: true,
    isAvailable: option.isAvailable,
  }
}

// Ce que le site montrera : la même règle que la lecture publique. Un bien hors ligne ou sans photo laisse sa place au
// suivant, et le premier restant est la grande carte.
export function shownOnSite(draft: FeaturedDraft) {
  return draft.filter(({ isOnline, coverUrl }) => isOnline && coverUrl !== null)
}

// La catégorie, le type et le nom (sans casse ni accents) doivent tous correspondre.
export function filterOptions(
  properties: FeaturedPropertyOption[],
  { categoryId, typeId, search }: FeaturedPropertyFilters
) {
  const term = normalizeText(search)
  return properties.filter(
    (property) =>
      (categoryId === ALL_FILTER || property.categoryId === categoryId) &&
      (typeId === ALL_FILTER || property.typeId === typeId) &&
      (term === "" || normalizeText(property.name).includes(term))
  )
}
