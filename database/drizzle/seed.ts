// Seed idempotent : rôles par défaut (Admin, Patron) puis, si SEED_ADMIN_EMAIL est
// défini, le premier compte Admin. Lancer avec `pnpm db:seed` (charge `.env`).
import { db } from "@/db"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { splitFullName } from "@/lib/full-name"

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
    // Le genre est obligatoire sur la fiche et ne se devine pas à partir du nom.
    const gender = process.env.SEED_ADMIN_GENDER
    if (gender !== "male" && gender !== "female") {
      console.log(
        "SEED_ADMIN_GENDER absent ou invalide (male ou female) : aucun compte Admin créé."
      )
      return
    }
    // « Prénom Nom » : le premier mot est le prénom, le reste le nom (la fiche exige les deux).
    const { firstName, lastName } = splitFullName(
      process.env.SEED_ADMIN_NAME ?? "Admin Admin"
    )
    const result = await AccountsServicesImpl.bootstrapAdmin({
      email,
      password: process.env.SEED_ADMIN_PASSWORD || undefined,
      employee: {
        firstName,
        lastName,
        gender,
        // Le téléphone est obligatoire sur la fiche : valeur à corriger depuis « Mon profil ».
        phone: process.env.SEED_ADMIN_PHONE ?? "555-0100",
        birthDate: "",
      },
    })
    console.log(`Compte Admin créé : ${result.email}`)
    if (result.temporaryPassword) {
      console.log(
        `Mot de passe généré (affiché une seule fois) : ${result.temporaryPassword}`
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
