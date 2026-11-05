import {
  arrangeBy,
  swapAt,
} from "@/components/shared/PhotoUploader/photo-rules"
import { GALLERY } from "@/constants/gallery"
import {
  GALLERY_CATEGORIES_MAX,
  GALLERY_PROPERTIES_MAX,
  type GalleryOptionProperty,
  type PublishGalleryDto,
} from "@/features/gallery/dto/schema"

import type {
  GalleryChange,
  GalleryDraft,
  GalleryDraftAction,
  GalleryDraftCategory,
  GalleryDraftProperty,
} from "../types/gallery"

// Les règles du brouillon de la galerie, sans React : de petites fonctions pures que les hooks assemblent et que les
// tests vérifient seules. Le serveur revérifie tout à la publication (limites, doublons, biens et catégories connus) ;
// ici elles évitent d'afficher un état que la publication refuserait.

function updateCategory(
  draft: GalleryDraft,
  id: string,
  update: (category: GalleryDraftCategory) => GalleryDraftCategory
): GalleryDraft {
  return draft.map((category) =>
    category.id === id ? update(category) : category
  )
}

// Le brouillon après une action. Une action qui ne peut rien changer (déplacer le premier vers le haut, ajouter
// au-delà de la limite, un id inconnu) rend un brouillon égal : elle ne fait jamais d'exception.
export function galleryDraftReducer(
  draft: GalleryDraft,
  action: GalleryDraftAction
): GalleryDraft {
  switch (action.type) {
    case "moveCategory": {
      const index = draft.findIndex(({ id }) => id === action.id)
      return index < 0 ? draft : swapAt(draft, index, index + action.offset)
    }
    case "reorderCategories":
      return arrangeBy(draft, action.ids)
    case "toggleVisibility":
      return updateCategory(draft, action.id, (category) => ({
        ...category,
        isVisible: !category.isVisible,
      }))
    case "addCategory": {
      const known = draft.some(({ id }) => id === action.id)
      if (known || draft.length >= GALLERY_CATEGORIES_MAX) return draft
      return [
        ...draft,
        { id: action.id, name: action.name, isVisible: true, properties: [] },
      ]
    }
    case "removeCategory":
      return draft.filter(({ id }) => id !== action.id)
    case "addProperties":
      return updateCategory(draft, action.categoryId, (category) => {
        const placed = new Set(category.properties.map(({ id }) => id))
        const room = GALLERY_PROPERTIES_MAX - category.properties.length
        const added = action.properties
          .filter(({ id }) => !placed.has(id))
          .slice(0, Math.max(room, 0))
        return { ...category, properties: [...category.properties, ...added] }
      })
    case "removeProperty":
      return updateCategory(draft, action.categoryId, (category) => ({
        ...category,
        properties: category.properties.filter(
          ({ id }) => id !== action.propertyId
        ),
      }))
    case "moveProperty":
      return updateCategory(draft, action.categoryId, (category) => {
        const index = category.properties.findIndex(
          ({ id }) => id === action.propertyId
        )
        return index < 0
          ? category
          : {
              ...category,
              properties: swapAt(
                category.properties,
                index,
                index + action.offset
              ),
            }
      })
    case "reorderProperties":
      return updateCategory(draft, action.categoryId, (category) => ({
        ...category,
        properties: arrangeBy(category.properties, action.ids),
      }))
  }
}

// Ce que `PATCH /api/v1/gallery` attend : la galerie entière, dans l'ordre.
export function toPublishDto(draft: GalleryDraft): PublishGalleryDto {
  return {
    categories: draft.map((category) => ({
      categoryId: category.id,
      isVisible: category.isVisible,
      propertyIds: category.properties.map(({ id }) => id),
    })),
  }
}

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index])

// Ce que le brouillon change par rapport à la galerie enregistrée, une ligne par sujet : l'ordre des catégories, une
// catégorie ajoutée ou retirée, une catégorie masquée ou affichée, les biens d'une catégorie. Vide : rien à publier.
// L'ordre ne compte que celui des catégories présentes des deux côtés (ajouter une catégorie ne « réordonne » pas).
export function describeChanges(
  saved: GalleryDraft,
  draft: GalleryDraft
): GalleryChange[] {
  const text = GALLERY.publish.changes
  const changes: GalleryChange[] = []
  const savedById = new Map(saved.map((category) => [category.id, category]))
  const draftIds = new Set(draft.map(({ id }) => id))

  const keptSaved = saved
    .filter(({ id }) => draftIds.has(id))
    .map(({ id }) => id)
  const keptDraft = draft
    .filter(({ id }) => savedById.has(id))
    .map(({ id }) => id)
  if (!sameList(keptSaved, keptDraft)) {
    changes.push({ id: "order", label: text.order })
  }

  for (const category of draft) {
    const before = savedById.get(category.id)
    if (!before) {
      changes.push({
        id: `added:${category.id}`,
        label: text.added(category.name),
      })
      continue
    }
    if (before.isVisible !== category.isVisible) {
      changes.push({
        id: `visibility:${category.id}`,
        label: category.isVisible
          ? text.shown(category.name)
          : text.hidden(category.name),
      })
    }
    const ids = (properties: readonly GalleryDraftProperty[]) =>
      properties.map(({ id }) => id)
    if (!sameList(ids(before.properties), ids(category.properties))) {
      changes.push({
        id: `properties:${category.id}`,
        label: text.properties(category.name),
      })
    }
  }

  for (const category of saved) {
    if (!draftIds.has(category.id)) {
      changes.push({
        id: `removed:${category.id}`,
        label: text.removed(category.name),
      })
    }
  }
  return changes
}

// Les rangs (de 1) des **autres** catégories de la galerie où ce bien figure déjà : « Aussi en 02 » sur sa carte.
export function otherRanks(
  draft: GalleryDraft,
  categoryId: string,
  propertyId: string
): number[] {
  return draft.flatMap((category, index) =>
    category.id !== categoryId &&
    category.properties.some(({ id }) => id === propertyId)
      ? [index + 1]
      : []
  )
}

// Un bien en ligne choisi dans la fenêtre « Ajouter des biens », tel que la galerie le garde. Il est en ligne : la liste
// de choix n'en propose pas d'autres.
export function toDraftProperty(
  option: GalleryOptionProperty
): GalleryDraftProperty {
  return {
    id: option.id,
    name: option.name,
    isOnline: true,
    isAvailable: option.isAvailable,
    coverUrl: option.coverUrl,
  }
}

// Le texte comparé sans casse ni accents : « hôtel » se trouve en tapant « hotel ».
export function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
}
