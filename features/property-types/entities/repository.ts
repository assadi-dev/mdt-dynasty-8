import type {
  PropertyTypesSqlInfer,
  PropertyTypesSqlInsert,
} from "@/db/schemas"

import type { ListPropertyTypesQuery } from "../dto/schema"

// Champs modifiables d'un type, tous facultatifs (modification partielle).
export type PropertyTypesSqlUpdate = Partial<
  Pick<PropertyTypesSqlInsert, "name" | "isVisible">
>

// Les types supprimés (suppression douce) ne sont jamais renvoyés, sauf par `findAllNames`.
export interface IPropertyTypesReadRepository {
  findById(id: string): Promise<PropertyTypesSqlInfer | null>
  // Les lignes demandées (non supprimées), dans n'importe quel ordre : l'avant d'une suppression ou d'un changement de visibilité, pour le journal d'audit.
  findByIds(ids: string[]): Promise<PropertyTypesSqlInfer[]>
  // Casse ignorée, comme l'unicité du nom en base.
  findByName(name: string): Promise<PropertyTypesSqlInfer | null>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le
  // nombre de pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListPropertyTypesQuery): Promise<{
    rows: PropertyTypesSqlInfer[]
    total: number
    totalPage: number
  }>
  // Les types visibles (`isVisible`) non supprimés, dans l'ordre du nom (l'ordre d'affichage est géré ailleurs),
  // puis `id` pour départager. Tous d'un coup, sans pagination.
  findVisible(): Promise<PropertyTypesSqlInfer[]>
  // Les noms de tous les types, **suppression douce comprise** : le seed ne crée que les noms absents, et ne
  // ressuscite donc jamais un type que l'on a supprimé exprès.
  findAllNames(): Promise<string[]>
}

export interface IPropertyTypesWriteRepository {
  create(data: PropertyTypesSqlInsert): Promise<PropertyTypesSqlInfer>
  // Une seule requête.
  createMany(data: PropertyTypesSqlInsert[]): Promise<PropertyTypesSqlInfer[]>
  // null si le type n'existe pas (ou plus).
  update(
    id: string,
    data: PropertyTypesSqlUpdate
  ): Promise<PropertyTypesSqlInfer | null>
  // Suppression douce. false si le type n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà
  // supprimé n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
  // Une seule requête : met `isVisible` des types non supprimés de `ids`. Renvoie les ids réellement mis à jour
  // (un identifiant inconnu ou supprimé n'y figure pas).
  updateManyVisibility(ids: string[], isVisible: boolean): Promise<string[]>
}
