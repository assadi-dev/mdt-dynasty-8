import type { ManagedGallery } from "@/features/gallery/dto/schema"

// Ce que l'utilisateur connecté peut faire sur la galerie, calculé côté serveur
// (`services/gallery.abilities.ts`) : la page masque les contrôles refusés, l'API refuse vraiment.
export type GalleryAbilities = {
  // Modifier et publier la galerie : `manage-catalog:update`.
  canUpdate: boolean
}

// Le brouillon de la galerie : la galerie du serveur, modifiée dans le navigateur jusqu'à « Publier la galerie ».
// Même forme que la lecture du back-office (`ManagedGallery`), dans l'ordre d'affichage.
export type GalleryDraft = ManagedGallery
export type GalleryDraftCategory = GalleryDraft[number]
export type GalleryDraftProperty = GalleryDraftCategory["properties"][number]

// Une modification du brouillon, en une ligne pour la barre de publication (« Ordre des catégories »).
export type GalleryChange = {
  id: string
  label: string
}

// Ce que les boutons de la page demandent au brouillon (`galleryDraftReducer`).
export type GalleryDraftAction =
  | { type: "moveCategory"; id: string; offset: number }
  | { type: "reorderCategories"; ids: string[] }
  | { type: "toggleVisibility"; id: string }
  | { type: "addCategory"; id: string; name: string }
  | { type: "removeCategory"; id: string }
  | {
      type: "addProperties"
      categoryId: string
      properties: GalleryDraftProperty[]
    }
  | { type: "removeProperty"; categoryId: string; propertyId: string }
  | {
      type: "moveProperty"
      categoryId: string
      propertyId: string
      offset: number
    }
  | { type: "reorderProperties"; categoryId: string; ids: string[] }
