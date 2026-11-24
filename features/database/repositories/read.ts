import { eq, sql } from "drizzle-orm"

import { db } from "@/db"
import { roles, user } from "@/db/schemas"

import type { IDatabaseReadRepository } from "../entities/repository"

export const DatabaseReadRepositoriesImpl: IDatabaseReadRepository = {
  async currentName() {
    const result = await db.execute<{ name: string }>(
      sql`select current_database() as name`
    )
    return result.rows[0].name
  },

  async countAccounts() {
    const [row] = await db
      .select({
        total: sql<number>`count(*)`.mapWith(Number),
        system:
          sql<number>`count(*) filter (where ${roles.kind} = 'system')`.mapWith(
            Number
          ),
      })
      .from(user)
      .leftJoin(roles, eq(roles.id, user.roleId))
    return row
  },
}
