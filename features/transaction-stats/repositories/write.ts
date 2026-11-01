import { inArray, isNotNull } from "drizzle-orm"

import { db } from "@/db"
import { transactions, transactionStats } from "@/db/schemas"

import type { ITransactionStatsWriteRepository } from "../entities/repository"

export const TransactionStatsWriteRepositoriesImpl: ITransactionStatsWriteRepository =
  {
    async insertMany(rows) {
      if (rows.length === 0) return 0
      const created = await db
        .insert(transactionStats)
        .values(rows)
        // Une transaction déjà suivie garde sa ligne : le conflit sur la clé primaire est ignoré.
        .onConflictDoNothing()
        .returning({ transactionId: transactionStats.transactionId })
      return created.length
    },

    async removeOfDeletedTransactions() {
      const removed = await db
        .delete(transactionStats)
        .where(
          inArray(
            transactionStats.transactionId,
            db
              .select({ id: transactions.id })
              .from(transactions)
              .where(isNotNull(transactions.deletedAt))
          )
        )
        .returning({ transactionId: transactionStats.transactionId })
      return removed.length
    },
  }
