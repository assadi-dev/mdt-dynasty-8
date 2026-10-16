// Seed idempotent : rôles par défaut (Admin, Patron) puis, si SEED_ADMIN_EMAIL est
// défini, le premier compte Admin. Lancer avec `pnpm db:seed` (charge `.env`).
import { db } from "@/db"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"

async function main() {
  const { admin, patron } = await RolesServicesImpl.seedDefaults()
  console.log(
    `Rôles prêts : ${admin.name} (rang ${admin.rank}), ${patron.name} (rang ${patron.rank}).`
  )

  const email = process.env.SEED_ADMIN_EMAIL
  if (!email) {
    console.log("SEED_ADMIN_EMAIL absent : aucun compte Admin créé.")
    return
  }

  try {
    const result = await AccountsServicesImpl.bootstrapAdmin({
      name: process.env.SEED_ADMIN_NAME ?? "Admin",
      email,
      password: process.env.SEED_ADMIN_PASSWORD || undefined,
    })
    console.log(`Compte Admin créé : ${result.email}`)
    if (result.temporaryPassword) {
      console.log(
        `Mot de passe temporaire (affiché une seule fois, changement forcé) : ${result.temporaryPassword}`
      )
    }
  } catch (error) {
    console.log(error instanceof Error ? error.message : error)
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => db.$client.end())
