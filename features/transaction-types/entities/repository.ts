import type {
  TransactionTypesSqlInfer,
  TransactionTypesSqlInsert,
} from "@/db/schemas"

import type { ListTransactionTypesQuery } from "../dto/schema"

// Champs modifiables d'un type, tous facultatifs (modification partielle). `zoneId: null` détache la marge de
// son secteur.
export type TransactionTypesSqlUpdate = Partial<
  Pick<
    TransactionTypesSqlInsert,
    "name" | "value" | "operator" | "commercialMode" | "zoneId"
  >
>

// Un type et le nom de son secteur (jointure gauche sur les zones non supprimées) : `null` sans secteur.
export type TransactionTypeRow = TransactionTypesSqlInfer & {
  zoneName: string | null
}

// Les types supprimés (suppression douce) ne sont jamais renvoyés, sauf par `hasAny`.
export interface ITransactionTypesReadRepository {
  findById(id: string): Promise<TransactionTypeRow | null>
  // Les types demandés (non supprimés), avec le nom de leur secteur, dans n'importe quel ordre : l'avant d'une suppression ou d'une
  // affectation à un secteur, pour le journal d'audit.
  findByIds(ids: string[]): Promise<TransactionTypeRow[]>
  // Casse ignorée, comme l'unicité du nom en base.
  findByName(name: string): Promise<TransactionTypesSqlInfer | null>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le
  // nombre de pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListTransactionTypesQuery): Promise<{
    rows: TransactionTypeRow[]
    total: number
    totalPage: number
  }>
  // La table contient au moins une ligne, **suppression douce comprise** : le seed ne
  // remplit qu'une table jamais remplie, jamais une table que l'on a vidée exprès.
  hasAny(): Promise<boolean>
}

export interface ITransactionTypesWriteRepository {
  create(data: TransactionTypesSqlInsert): Promise<TransactionTypesSqlInfer>
  // Une seule requête : tout ou rien.
  createMany(
    data: TransactionTypesSqlInsert[]
  ): Promise<TransactionTypesSqlInfer[]>
  // null si le type n'existe pas (ou plus).
  update(
    id: string,
    data: TransactionTypesSqlUpdate
  ): Promise<TransactionTypesSqlInfer | null>
  // Suppression douce. false si le type n'existe pas (ou plus).
  delete(id: string): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà
  // supprimé n'y figure pas.
  deleteMany(ids: string[]): Promise<string[]>
  // Affecte les types au secteur `zoneId` (`null` : les en détache), en une seule requête. Renvoie les ids réellement
  // modifiés : un identifiant inconnu ou déjà supprimé n'y figure pas. L'existence du secteur est vérifiée par le service.
  updateManyZone(ids: string[], zoneId: string | null): Promise<string[]>
}
