// Seed idempotent : rôles par défaut (Admin, Patron, Manageur, Employé), conversion des permissions enregistrées
// sous une ancienne clé de ressource (`RENAMED_RESOURCES`), permissions de départ ajoutées aux rôles par défaut
// qui ne les ont pas encore (rien n'est retiré), types de biens (`features/property-types/data/property_types.json`),
// catégories de biens (`features/property-categories/data/property_categories.json`) et zones
// (`features/zones/data/zones.json`), dont il ne crée que les noms absents de la base (supprimés compris), et
// types de transaction par défaut (table jamais remplie
// seulement) puis, si SEED_ADMIN_EMAIL est défini, le premier
// compte Admin. Lancer avec `pnpm db:seed` (charge `.env`).
import { readFile } from "node:fs/promises"
import path from "node:path"

import { db } from "@/db"
import { AccountsServicesImpl } from "@/features/accounts/services"
import type { PropertyCategorySeedFile } from "@/features/property-categories/dto/schema"
import { PropertyCategoriesServicesImpl } from "@/features/property-categories/services"
import type { PropertyTypeSeedFile } from "@/features/property-types/dto/schema"
import { PropertyTypesServicesImpl } from "@/features/property-types/services"
import { RolesServicesImpl } from "@/features/roles/services"
import { TransactionStatsServicesImpl } from "@/features/transaction-stats/services"
import { TransactionTypesServicesImpl } from "@/features/transaction-types/services"
import type { ZoneSeedFile } from "@/features/zones/dto/schema"
import { ZonesServicesImpl } from "@/features/zones/services"
import { splitFullName } from "@/lib/full-name"

// Les fichiers de départ des types et des catégories de biens : `[{ "name": "Garage", "is_visible": true }]`, et des
// zones : `[{ "name": "Nord" }]`, relus par le `seedDefaults` de chaque feature. Chemins depuis la racine du dépôt
// (`pnpm db:seed` s'y lance).
const PROPERTY_TYPES_FILE = path.resolve(
  process.cwd(),
  "features/property-types/data/property_types.json"
)
const PROPERTY_CATEGORIES_FILE = path.resolve(
  process.cwd(),
  "features/property-categories/data/property_categories.json"
)
const ZONES_FILE = path.resolve(process.cwd(), "features/zones/data/zones.json")

// Crée les lignes d'un fichier de départ. Un fichier absent ou mal formé n'arrête pas le seed : le reste (rôles,
// autres tables, compte Admin) se fait, et le message dit pourquoi rien n'a été créé.
async function seedFromFile(
  label: string,
  filePath: string,
  seedDefaults: (file: unknown) => Promise<unknown[]>
) {
  try {
    const file = JSON.parse(await readFile(filePath, "utf8"))
    logSeeded(label, await seedDefaults(file))
  } catch (error) {
    const missing = (error as NodeJS.ErrnoException).code === "ENOENT"
    console.log(
      missing
        ? `${label} : fichier ${filePath} introuvable, rien n'a été créé.`
        : `${label} : rien n'a été créé (${error instanceof Error ? error.message : error}).`
    )
  }
}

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

  await seedFromFile("Types de biens", PROPERTY_TYPES_FILE, (file) =>
    PropertyTypesServicesImpl.seedDefaults(file as PropertyTypeSeedFile)
  )
  await seedFromFile("Catégories de biens", PROPERTY_CATEGORIES_FILE, (file) =>
    PropertyCategoriesServicesImpl.seedDefaults(
      file as PropertyCategorySeedFile
    )
  )
  await seedFromFile("Zones", ZONES_FILE, (file) =>
    ZonesServicesImpl.seedDefaults(file as ZoneSeedFile)
  )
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
