import type { PropertiesSqlInfer } from "@/db/schemas"

// Ce que les cartes affichent d'un bien.
type FeaturedPropertyColumns = Pick<
  PropertiesSqlInfer,
  | "id"
  | "name"
  | "tagline"
  | "address"
  | "isFurnished"
  | "chestType"
  | "chestCapacity"
>

export type FeaturedPropertyRow = FeaturedPropertyColumns &
  Pick<PropertiesSqlInfer, "isOnline" | "isAvailable">

export type FeaturedPropertyOptionRow = FeaturedPropertyColumns &
  Pick<PropertiesSqlInfer, "typeId" | "categoryId" | "isAvailable">

export type FeaturedPropertyCandidateRow = Pick<
  PropertiesSqlInfer,
  "id" | "isOnline"
>

// Les biens supprimés (suppression douce) ne sont jamais renvoyés.
export interface IFeaturedPropertiesReadRepository {
  // Les biens placés, dans l'ordre d'affichage, hors ligne compris.
  findPlaced(): Promise<FeaturedPropertyRow[]>
  // Les ids placés, biens supprimés compris : ceux qui ne sont pas de nouveaux venus.
  findPlacedIds(): Promise<string[]>
  // Les biens en ligne, de A à Z.
  findOnlineProperties(): Promise<FeaturedPropertyOptionRow[]>
  // Ceux de ces biens qui existent encore, avec leur état.
  findCandidates(ids: string[]): Promise<FeaturedPropertyCandidateRow[]>
}

export interface IFeaturedPropertiesWriteRepository {
  // Remplace toute la liste en une transaction : les positions 1..n suivent l'ordre du tableau.
  replace(propertyIds: string[]): Promise<void>
}
