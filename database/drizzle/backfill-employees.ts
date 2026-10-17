// Reprise des données, à lancer après la migration `employees` : crée la fiche employé des
// comptes qui n'en ont pas encore (comptes créés avant l'existence des fiches). Un compte
// est toujours rattaché à un employé ; sans cela, « Mon profil » répond « fiche introuvable ».
// Idempotent : un compte qui a déjà sa fiche est ignoré. Les comptes archivés (anonymisés)
// n'en reçoivent pas. Le plus ancien compte prend le matricule D8-0001, et ainsi de suite.
// Lancer avec `pnpm db:backfill-employees` (charge `.env`).
import { asc, eq, isNull } from "drizzle-orm"

import { db } from "@/db"
import { employees, user } from "@/db/schemas"
import { splitFullName } from "@/lib/full-name"

async function main() {
  const accountsWithoutEmployee = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .leftJoin(employees, eq(employees.userId, user.id))
    .where(isNull(employees.id))
    .orderBy(asc(user.createdAt))
  const active = await db
    .select({ id: user.id })
    .from(user)
    .where(isNull(user.archivedAt))
  const activeIds = new Set(active.map((account) => account.id))

  let created = 0
  for (const account of accountsWithoutEmployee) {
    if (!activeIds.has(account.id)) continue
    const [employee] = await db
      .insert(employees)
      .values({ userId: account.id, ...splitFullName(account.name) })
      .returning({ matricule: employees.matricule })
    console.log(`Fiche créée : ${account.email} → ${employee.matricule}`)
    created++
  }
  console.log(
    created === 0
      ? "Rien à faire : tous les comptes actifs ont leur fiche."
      : `${created} fiche(s) créée(s).`
  )
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => db.$client.end())
