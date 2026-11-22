import type { TaxesSqlInfer, TaxesSqlInsert } from "@/db/schemas"

import type { ListTaxesQuery } from "../dto/schema"

// Champs modifiables d'une taxe, tous facultatifs (modification partielle).
export type TaxesSqlUpdate = Partial<
  Pick<TaxesSqlInsert, "name" | "type" | "value" | "description">
>

// Les taxes supprimées (suppression douce) ne sont jamais renvoyées.
export interface ITaxesReadRepository {
  findById(id: string): Promise<TaxesSqlInfer | null>
  // Les taxes demandées (non supprimées), dans n'importe quel ordre : l'avant d'une suppression multiple, pour le journal d'audit.
  findByIds(ids: string[]): Promise<TaxesSqlInfer[]>
  // Casse ignorée, comme l'unicité du nom en base.
  findByName(name: string): Promise<TaxesSqlInfer | null>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le
  // nombre de pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListTaxesQuery): Promise<{
    rows: TaxesSqlInfer[]
    total: number
    totalPage: number
  }>
}

export interface ITaxesWriteRepository {
  create(data: TaxesSqlInsert): Promise<TaxesSqlInfer>
  // null si la taxe n'existe pas (ou plus).
  update(id: string, data: TaxesSqlUpdate): Promise<TaxesSqlInfer | null>
  // Suppression douce. false si la taxe n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà
  // supprimé n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
}
