import type { ZonesSqlInfer, ZonesSqlInsert } from "@/db/schemas"

import type { ListZonesQuery } from "../dto/schema"

// Champs modifiables d'une zone, tous facultatifs (modification partielle).
export type ZonesSqlUpdate = Partial<
  Pick<ZonesSqlInsert, "name" | "description">
>

// Une zone et le nombre de marges (types de transaction non supprimés) qui l'ont pour secteur.
export type ZoneUsageRow = ZonesSqlInfer & { transactionTypeCount: number }

// Les zones supprimées (suppression douce) ne sont jamais renvoyées, sauf par `findAllNames`.
export interface IZonesReadRepository {
  findById(id: string): Promise<ZonesSqlInfer | null>
  // Les zones demandées (non supprimées), dans n'importe quel ordre : l'avant d'une suppression, pour le journal d'audit.
  findByIds(ids: string[]): Promise<ZonesSqlInfer[]>
  // Casse ignorée, comme l'unicité du nom en base.
  findByName(name: string): Promise<ZonesSqlInfer | null>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le
  // nombre de pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListZonesQuery): Promise<{
    rows: ZoneUsageRow[]
    total: number
    totalPage: number
  }>
  // Le nombre de marges (types de transaction non supprimés) de chacune des zones demandées. Une zone sans
  // marge n'a pas d'entrée : le nombre est zéro.
  countTransactionTypes(zoneIds: string[]): Promise<Map<string, number>>
  // Le nombre de fiches d'employés (non supprimées) affectées à chacune des zones demandées : ce qu'une suppression leur retire. Une
  // zone sans employé n'a pas d'entrée.
  countEmployees(zoneIds: string[]): Promise<Map<string, number>>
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
  // Suppression douce, et la zone est retirée de l'affectation des employés (lignes de `employee_zones`), dans la
  // même transaction SQL (4ᵉ exception du §0 de `convention-code-metier.md`). false si la zone n'existe pas (ou
  // plus), **ou si une marge l'utilise encore** : la garde est dans la requête, que le service a déjà vérifiée.
  delete(id: string): Promise<boolean>
  // Même chose pour plusieurs zones. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà
  // supprimé, ou utilisé par une marge, n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
}
