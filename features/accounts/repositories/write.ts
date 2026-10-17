import { eq } from "drizzle-orm"

import { db } from "@/db"
import { employees, user } from "@/db/schemas"
import type { UserSqlInfer } from "@/db/schemas"
import { auth } from "@/lib/auth"

import type { IAccountsWriteRepository } from "../entities/repository"

export const AccountsWriteRepositoriesImpl: IAccountsWriteRepository = {
  // Passe par l'adapter interne de Better Auth (l'inscription publique est désactivée) :
  // même hachage que la connexion, compte « credential » lié à l'utilisateur. Un compte
  // est toujours rattaché à un employé : la fiche est créée dans la foulée. Better Auth et
  // Drizzle n'ont pas de transaction commune : si la suite échoue, on défait le compte pour
  // ne pas laisser un login sans fiche.
  async createWithPassword(data, password, employee) {
    const ctx = await auth.$context
    const hash = await ctx.password.hash(password)
    const created = await ctx.internalAdapter.createUser(
      { ...data, emailVerified: true },
      { method: "admin" }
    )
    try {
      await ctx.internalAdapter.linkAccount({
        userId: created.id,
        providerId: "credential",
        accountId: created.id,
        password: hash,
      })
      await db.insert(employees).values({ ...employee, userId: created.id })
    } catch (error) {
      await ctx.internalAdapter.deleteUser(created.id)
      throw error
    }
    return created as UserSqlInfer
  },

  // Le compte « credential » est lié par l'identifiant de l'utilisateur (`accountId`), pas
  // par l'email : rien d'autre à mettre à jour. Les sessions restent ouvertes.
  async updateEmail(userId, email) {
    await db.update(user).set({ email }).where(eq(user.id, userId))
  },

  async updateName(userId, name) {
    await db.update(user).set({ name }).where(eq(user.id, userId))
  },
}
