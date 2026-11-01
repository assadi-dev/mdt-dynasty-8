import type {
  TransactionsSqlInfer,
  TransactionsSqlInsert,
  TransactionStatsSqlInfer,
  TransactionStatsSqlInsert,
} from "@/db/schemas"

import type { ListTransactionsQuery } from "../dto/schema"

// Champs modifiables d'une transaction, tous facultatifs (modification partielle) : le reste est figé à
// la création.
export type TransactionsSqlUpdate = Partial<
  Pick<
    TransactionsSqlInsert,
    "status" | "keyCount" | "keyNumber" | "invoiceNumber"
  >
>

// La ligne de suivi (`transaction_stats`) que doit avoir une transaction qui vient d'être écrite, d'après la
// ligne d'avant (`null` si elle n'en avait pas). C'est une règle du service (`TransactionStatsServicesImpl.
// trackingRow`) : le repository ne fait que l'appliquer, dans la même transaction SQL que l'écriture.
export type TrackingRow = (
  transaction: TransactionsSqlInfer,
  previous: TransactionStatsSqlInfer | null
) => TransactionStatsSqlInsert

// Une ligne de la liste : la transaction et le nom de ses liens. Les fiches liées sont lues même
// supprimées en douce : l'historique d'une vente reste lisible.
export type TransactionRow = {
  transaction: TransactionsSqlInfer
  client: {
    id: string
    firstName: string
    lastName: string
    phone: string | null
  }
  property: {
    id: string
    name: string
    category: string | null
    type: string
  }
  seller: { id: string; firstName: string; lastName: string }
}

// Les transactions supprimées (suppression douce) ne sont jamais renvoyées.
export interface ITransactionsReadRepository {
  findById(id: string): Promise<TransactionRow | null>
  // Une page filtrée et triée, le nombre total de lignes qui correspondent aux filtres, et le nombre de
  // pages qu'elles font (`totalPage`, 0 sans résultat).
  findPage(query: ListTransactionsQuery): Promise<{
    rows: TransactionRow[]
    total: number
    totalPage: number
  }>
}

// Chaque écriture met à jour la ligne de suivi de la transaction (`track`) dans la même transaction SQL : les
// deux réussissent ou échouent ensemble.
export interface ITransactionsWriteRepository {
  create(
    data: TransactionsSqlInsert,
    track: TrackingRow
  ): Promise<TransactionsSqlInfer>
  // null si la transaction n'existe pas (ou plus). Sans `track`, la ligne de suivi n'est pas touchée : ce que
  // la modification change (clés, facture) ne la concerne pas.
  update(
    id: string,
    data: TransactionsSqlUpdate,
    track?: TrackingRow
  ): Promise<TransactionsSqlInfer | null>
  // Suppression douce. false si la transaction n'existe pas (ou plus).
  delete(id: string, track: TrackingRow): Promise<boolean>
  // Suppression douce. Renvoie les ids réellement supprimés : un identifiant inconnu ou déjà supprimé
  // n'y figure pas.
  deleteMany(ids: string[], track: TrackingRow): Promise<string[]>
}
