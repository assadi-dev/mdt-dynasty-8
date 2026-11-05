import type { PublishGalleryData } from "../dto/schema"

// Une catégorie de la galerie, avec le nom de sa catégorie de biens.
export type GalleryCategoryRow = {
  id: string
  name: string
  isVisible: boolean
}

export type GalleryPropertyRow = {
  categoryId: string
  id: string
  name: string
  isOnline: boolean
  isAvailable: boolean
}

export type GalleryAvailableCountRow = {
  categoryId: string
  count: number
}

export type GalleryCategoryOptionRow = { id: string; name: string }

export type GalleryPropertyOptionRow = {
  id: string
  name: string
  categoryId: string | null
  isAvailable: boolean
}

// Les catégories et les biens supprimés (suppression douce) ne sont jamais renvoyés.
export interface IGalleryReadRepository {
  // Les catégories de la galerie, dans l'ordre d'affichage.
  findCategories(): Promise<GalleryCategoryRow[]>
  // Les biens de ces catégories, chaque catégorie dans son ordre.
  findProperties(categoryIds: string[]): Promise<GalleryPropertyRow[]>
  // Par catégorie, les biens en ligne et disponibles : ceux dont c'est la catégorie et ceux placés dans sa rangée, chacun
  // compté une fois. Une catégorie sans bien disponible n'y figure pas.
  countAvailable(categoryIds: string[]): Promise<GalleryAvailableCountRow[]>
  // Toutes les catégories de biens, de A à Z.
  findCategoryOptions(): Promise<GalleryCategoryOptionRow[]>
  // Les biens en ligne, de A à Z.
  findOnlineProperties(): Promise<GalleryPropertyOptionRow[]>
  findExistingCategoryIds(ids: string[]): Promise<string[]>
  findExistingPropertyIds(ids: string[]): Promise<string[]>
}

export interface IGalleryWriteRepository {
  // Remplace toute la galerie en une transaction : les rangs 1..n suivent l'ordre des listes.
  replace(categories: PublishGalleryData["categories"]): Promise<void>
}
