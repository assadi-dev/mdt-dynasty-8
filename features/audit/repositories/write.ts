import { db } from "@/db"
import { auditLogs } from "@/db/schemas"

import type { IAuditWriteRepository } from "../entities/repository"

export const AuditWriteRepositoriesImpl: IAuditWriteRepository = {
  async createMany(data) {
    if (data.length === 0) return
    await db.insert(auditLogs).values(data)
  },
}
