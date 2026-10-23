import { and, eq, gt, isNull, lte, or } from "drizzle-orm"

import { db } from "../index"
import { employeeSuspensions } from "../schemas/employee-suspensions"
import { employees } from "../schemas/employees"

// Une suspension est **en cours** quand elle a débuté et qu'elle n'a pas de fin (durée indéterminée)
// ou que sa fin n'est pas atteinte. La table `employee_suspensions` est l'unique source du blocage
// d'un compte : cette condition est la seule définition de « suspendu », partagée par le hook de
// session (`lib/auth.ts`), le contrôle de chaque requête (`features/accounts`) et la liste des
// employés (filtre et pastille « suspendu »). `now` est un instant JavaScript, converti par la
// colonne comme toute date écrite : jamais l'horloge de la base, qui ne verrait pas le même fuseau.
export function activeSuspension(now: Date = new Date()) {
  return and(
    lte(employeeSuspensions.startedAt, now),
    or(
      isNull(employeeSuspensions.endedAt),
      gt(employeeSuspensions.endedAt, now)
    )
  )
}

// Le compte (`user.id`) a-t-il une suspension en cours ? Une fiche archivée n'a plus de compte : elle
// ne compte pas. Une seule requête, `limit 1`.
export async function hasActiveSuspension(
  userId: string,
  now: Date = new Date()
) {
  const [row] = await db
    .select({ id: employeeSuspensions.id })
    .from(employeeSuspensions)
    .innerJoin(employees, eq(employees.id, employeeSuspensions.employeeId))
    .where(
      and(
        eq(employees.userId, userId),
        isNull(employees.deletedAt),
        activeSuspension(now)
      )
    )
    .limit(1)
  return row !== undefined
}
