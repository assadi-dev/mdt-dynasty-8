import { eq } from "drizzle-orm"
import { headers } from "next/headers"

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

  // `revokeSessions` coupe toutes les sessions en base ; `signOut` (qui n'exige plus de
  // session valide) retire en plus le cookie de ce navigateur : le plugin `nextCookies`
  // applique l'en-tête `Set-Cookie` depuis une server action.
  async revokeAllSessions() {
    const requestHeaders = await headers()
    await auth.api.revokeSessions({ headers: requestHeaders })
    await auth.api.signOut({ headers: requestHeaders })
  },

  // Les clés étrangères font le reste : `session` et `account` suivent l'utilisateur
  // (cascade), `employees.userId` repasse à null. La fiche est archivée dans la même
  // transaction : pas de compte supprimé avec une fiche encore active, ni l'inverse.
  async deleteAccount(userId) {
    await db.transaction(async (tx) => {
      await tx
        .update(employees)
        .set({ deletedAt: new Date() })
        .where(eq(employees.userId, userId))
      await tx.delete(user).where(eq(user.id, userId))
    })
    await auth.api.signOut({ headers: await headers() })
  },
}
