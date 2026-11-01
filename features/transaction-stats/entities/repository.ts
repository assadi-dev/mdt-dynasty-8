import type {
  TransactionsSqlInfer,
  TransactionStatsSqlInsert,
} from "@/db/schemas"

export interface ITransactionStatsReadRepository {
  // Les transactions qui n'ont pas encore de ligne de suivi, **supprimées exclues** : une transaction supprimée
  // est traitée comme si elle n'avait jamais existé.
  findWithoutStats(): Promise<TransactionsSqlInfer[]>
}

export interface ITransactionStatsWriteRepository {
  // Crée les lignes données. Une transaction déjà suivie est ignorée (pas d'erreur, pas d'écrasement).
  // Renvoie le nombre de lignes réellement créées.
  insertMany(rows: TransactionStatsSqlInsert[]): Promise<number>
  // Retire la ligne de suivi des transactions supprimées en douce. Renvoie le nombre de lignes retirées.
  removeOfDeletedTransactions(): Promise<number>
}
