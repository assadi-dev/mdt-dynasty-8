import type { ZonesSqlInfer, ZonesSqlInsert } from "@/db/schemas"

import type { ListZonesQuery } from "../dto/schema"

// Champs modifiables d'une zone, tous facultatifs (modification partielle).
export type ZonesSqlUpdate = Partial<
  Pick<ZonesSqlInsert, "name" | "description">
>

// Les zones supprimées (suppression douce) ne sont jamais renvoyées, sauf par `findAllNames`.
export interface IZonesReadRepository {
  findById(id: string): Promise<ZonesSqlInfer | null>
  // Casse ignorée, comme l'unicité du nom en base.
  findByName(name: string): Promise<ZonesSqlInfer | null>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le
  // nombre de pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListZonesQuery): Promise<{
    rows: ZonesSqlInfer[]
    total: number
    totalPage: number
  }>
  // Les noms de toutes les zones, **suppression douce comprise** : le seed ne crée que les noms absents, et ne
  // ressuscite donc jamais une zone que l'on a supprimée exprès.
  findAllNames(): Promise<string[]>
}

export interface IZonesWriteRepository {
  create(data: ZonesSqlInsert): Promise<ZonesSqlInfer>
  // Une seule requête.
  createMany(data: ZonesSqlInsert[]): Promise<ZonesSqlInfer[]>
  // null si la zone n'existe pas (ou plus).
  update(id: string, data: ZonesSqlUpdate): Promise<ZonesSqlInfer | null>
  // Suppression douce. false si la zone n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà
  // supprimé n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
}
