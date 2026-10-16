import { count, eq } from "drizzle-orm"
import { headers } from "next/headers"

import { db } from "@/db"
import { user } from "@/db/schemas"
import { auth } from "@/lib/auth"

import type { IAccountsReadRepository } from "../entities/repository"

export const AccountsReadRepositoriesImpl: IAccountsReadRepository = {
  async findCurrentSession() {
    return auth.api.getSession({ headers: await headers() })
  },

  async countByRoleId(roleId) {
    const [row] = await db
      .select({ value: count() })
      .from(user)
      .where(eq(user.roleId, roleId))
    return row?.value ?? 0
  },
}
