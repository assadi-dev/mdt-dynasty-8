import type {
  TransactionsSqlInfer,
  TransactionStatsSqlInsert,
} from "@/db/schemas"

export interface ITransactionStatsReadRepository {
  // Les transactions qui n'ont pas encore de ligne de suivi, **supprimées en douce comprises** : leur
  // loyer a couru jusqu'à leur suppression, les statistiques les gardent.
  findWithoutStats(): Promise<TransactionsSqlInfer[]>
}

export interface ITransactionStatsWriteRepository {
  // Crée les lignes données. Une transaction déjà suivie est ignorée (pas d'erreur, pas d'écrasement).
  // Renvoie le nombre de lignes réellement créées.
  insertMany(rows: TransactionStatsSqlInsert[]): Promise<number>
}
