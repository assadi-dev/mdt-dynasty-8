import { and, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import { clientDocuments } from "@/db/schemas"

import type { IClientDocumentsWriteRepository } from "../entities/repository"

export const ClientDocumentsWriteRepositoriesImpl: IClientDocumentsWriteRepository =
  {
    async create(data) {
      const [row] = await db.insert(clientDocuments).values(data).returning()
      return row
    },

    async delete(clientId, id) {
      const rows = await db
        .update(clientDocuments)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(clientDocuments.id, id),
            eq(clientDocuments.clientId, clientId),
            isNull(clientDocuments.deletedAt)
          )
        )
        .returning({ id: clientDocuments.id })
      return rows.length > 0
    },
  }
