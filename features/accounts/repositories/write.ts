import type { UserSqlInfer } from "@/db/schemas"
import { auth } from "@/lib/auth"

import type { IAccountsWriteRepository } from "../entities/repository"

export const AccountsWriteRepositoriesImpl: IAccountsWriteRepository = {
  // Passe par l'adapter interne de Better Auth (l'inscription publique est désactivée) :
  // même hachage que la connexion, compte « credential » lié à l'utilisateur.
  async createWithPassword(data, password) {
    const ctx = await auth.$context
    const hash = await ctx.password.hash(password)
    const created = await ctx.internalAdapter.createUser(
      { ...data, emailVerified: true },
      { method: "admin" }
    )
    await ctx.internalAdapter.linkAccount({
      userId: created.id,
      providerId: "credential",
      accountId: created.id,
      password: hash,
    })
    return created as UserSqlInfer
  },
}
