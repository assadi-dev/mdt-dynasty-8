import type {
  PropertyCategoriesSqlInfer,
  PropertyCategoriesSqlInsert,
} from "@/db/schemas"

import type { ListPropertyCategoriesQuery } from "../dto/schema"

// Champs modifiables d'une catégorie, tous facultatifs (modification partielle).
export type PropertyCategoriesSqlUpdate = Partial<
  Pick<PropertyCategoriesSqlInsert, "name" | "isVisible">
>

// Les catégories supprimées (suppression douce) ne sont jamais renvoyées.
export interface IPropertyCategoriesReadRepository {
  findById(id: string): Promise<PropertyCategoriesSqlInfer | null>
  // Les lignes demandées (non supprimées), dans n'importe quel ordre : l'avant d'une suppression ou d'un changement de visibilité, pour le journal d'audit.
  findByIds(ids: string[]): Promise<PropertyCategoriesSqlInfer[]>
  // Casse ignorée, comme l'unicité du nom en base.
  findByName(name: string): Promise<PropertyCategoriesSqlInfer | null>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le
  // nombre de pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListPropertyCategoriesQuery): Promise<{
    rows: PropertyCategoriesSqlInfer[]
    total: number
    totalPage: number
  }>
  // Les catégories visibles (`isVisible`) non supprimées, dans l'ordre du nom, puis `id` pour départager. Toutes d'un
  // coup, sans pagination.
  findVisible(): Promise<PropertyCategoriesSqlInfer[]>
  // Les noms de toutes les catégories, **suppression douce comprise** : le seed ne crée que les noms absents, et ne
  // ressuscite donc jamais une catégorie que l'on a supprimée exprès.
  findAllNames(): Promise<string[]>
}

export interface IPropertyCategoriesWriteRepository {
  create(data: PropertyCategoriesSqlInsert): Promise<PropertyCategoriesSqlInfer>
  // Une seule requête.
  createMany(
    data: PropertyCategoriesSqlInsert[]
  ): Promise<PropertyCategoriesSqlInfer[]>
  // null si la catégorie n'existe pas (ou plus).
  update(
    id: string,
    data: PropertyCategoriesSqlUpdate
  ): Promise<PropertyCategoriesSqlInfer | null>
  // Suppression douce. false si la catégorie n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà
  // supprimé n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
  // Une seule requête : met `isVisible` des catégories non supprimées de `ids`. Renvoie les ids réellement mis à
  // jour (un identifiant inconnu ou supprimé n'y figure pas).
  updateManyVisibility(ids: string[], isVisible: boolean): Promise<string[]>
}
