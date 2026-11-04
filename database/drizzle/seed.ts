// Seed idempotent : rôles par défaut (Admin, Patron, Manageur, Employé), conversion des permissions enregistrées
// sous une ancienne clé de ressource (`RENAMED_RESOURCES`), permissions de départ ajoutées aux rôles par défaut
// qui ne les ont pas encore (rien n'est retiré), types de biens et types de transaction
// par défaut (table jamais remplie seulement) puis, si SEED_ADMIN_EMAIL est défini, le premier
// compte Admin. Lancer avec `pnpm db:seed` (charge `.env`).
import { db } from "@/db"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"
import { splitFullName } from "@/lib/full-name"

function logSeeded(label: string, created: unknown[]) {
  console.log(
    created.length > 0
      ? `${label} créés : ${created.length}.`
      : `${label} déjà présents : rien à créer.`
  )
}

async function main() {
  const roles = Object.values(await RolesServicesImpl.seedDefaults())
  console.log(
    `Rôles prêts : ${roles.map((role) => `${role.name} (rang ${role.level})`).join(", ")}.`
  )

  const renamed = await RolesServicesImpl.renameLegacyPermissions()
  console.log(
    renamed > 0
      ? `Permissions renommées : ${renamed}.`
      : "Aucune permission à renommer."
  )

  // Les rôles par défaut déjà en base reçoivent les permissions de départ des ressources qu'ils n'ont pas encore
  // (rôle créé avant l'ajout d'une page au catalogue, rôle vide). Rien n'est retiré ni remplacé.
  const completions = await RolesServicesImpl.completeDefaultPermissions()
  for (const { name, added } of completions) {
    console.log(
      added.length > 0
        ? `Permissions ajoutées au rôle ${name} : ${added.join(", ")}.`
        : `Rôle ${name} : permissions de départ déjà présentes, rien à ajouter.`
    )
  }

  logSeeded("Types de biens", await PropertyTypesServicesImpl.seedDefaults())
  logSeeded(
    "Types de transaction",
    await TransactionTypesServicesImpl.seedDefaults()
  )

  // Le suivi des transactions déjà en base (celles d'avant la table `transaction_stats`) ; sans effet
  // une fois qu'elles ont toutes leur ligne.
  const tracked = await TransactionStatsServicesImpl.populate()
  console.log(
    tracked > 0
      ? `Lignes de suivi des transactions créées : ${tracked}.`
      : "Lignes de suivi des transactions déjà présentes : rien à créer."
  )
  // Les transactions supprimées n'ont plus de suivi (elles sont traitées comme si elles n'avaient jamais existé) :
  // retire celles qui l'avaient encore.
  const untracked = await TransactionStatsServicesImpl.purgeDeleted()
  console.log(
    untracked > 0
      ? `Lignes de suivi de transactions supprimées retirées : ${untracked}.`
      : "Aucune ligne de suivi de transaction supprimée à retirer."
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
