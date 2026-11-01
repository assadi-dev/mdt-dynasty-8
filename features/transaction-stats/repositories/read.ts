import { eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import { transactions, transactionStats } from "@/db/schemas"

import type { ITransactionStatsReadRepository } from "../entities/repository"

export const TransactionStatsReadRepositoriesImpl: ITransactionStatsReadRepository =
  {
    async findWithoutStats() {
      // Pas de filtre sur `deletedAt` : une transaction supprimée en douce garde son suivi.
      const rows = await db
        .select({ transaction: transactions })
        .from(transactions)
        .leftJoin(
          transactionStats,
          eq(transactionStats.transactionId, transactions.id)
        )
        .where(isNull(transactionStats.transactionId))
        .orderBy(transactions.createdAt, transactions.id)
      return rows.map((row) => row.transaction)
    },
  }
