import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import { transactions, transactionStats } from "@/db/schemas"

import type { ITransactionStatsReadRepository } from "../entities/repository"

export const TransactionStatsReadRepositoriesImpl: ITransactionStatsReadRepository =
  {
    async findWithoutStats() {
      // Une transaction supprimée en douce n'a pas de suivi : elle est traitée comme si elle n'avait jamais existé.
      const rows = await db
        .select({ transaction: transactions })
        .from(transactions)
        .leftJoin(
          transactionStats,
          eq(transactionStats.transactionId, transactions.id)
        )
        .where(
          and(
            isNull(transactionStats.transactionId),
            isNull(transactions.deletedAt)
          )
        )
        .orderBy(transactions.createdAt, transactions.id)
      return rows.map((row) => row.transaction)
    },
  }
