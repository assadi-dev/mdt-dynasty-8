import type { z } from "zod"

import { BadRequest, Conflict } from "@/core/http/http-errors"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { AuditServicesImpl } from "@/features/audit/services"
import { ValidationError } from "@/lib/errors"

import type {
  ClearDatabaseDto,
  ClearDatabaseResult,
  TruncateScope,
} from "./dto/schema"
import { databaseValidator } from "./dto/validator"
import type { DatabaseServices } from "./entities/services"
import { DatabaseReadRepositoriesImpl } from "./repositories/read"
import { DatabaseWriteRepositoriesImpl } from "./repositories/write"

const NO_SYSTEM_ACCOUNT =
  "Aucun compte système n'existe : la base n'est pas vidée, plus personne ne pourrait s'y connecter."

function unwrap<T>(result: z.ZodSafeParseResult<T>) {
  if (!result.success) throw new ValidationError(result.error)
  return result.data
}

// Les deux méthodes vident de la même façon (droit, confirmation, un vidage en une transaction, journal) ; seul le plan de tables change.
async function clearWith(
  scope: TruncateScope,
  dto: ClearDatabaseDto
): Promise<ClearDatabaseResult> {
  const currentUser =
    await AccountsServicesImpl.requirePermission("database:truncate")
  const { confirm } = unwrap(databaseValidator.validateClear(dto))

  // La confirmation est le nom de la base : un refus dit sur quelle base l'application est branchée, pour qu'on décide en connaissance de cause.
  const name = await DatabaseReadRepositoriesImpl.currentName()
  if (confirm !== name) {
    throw new BadRequest(
      `Confirmation incorrecte : la base connectée s'appelle « ${name} ». Renvoyez ce nom pour la vider.`
    )
  }

  const outcome = await DatabaseWriteRepositoriesImpl.truncate(scope)
  if (!outcome) throw new Conflict(NO_SYSTEM_ACCOUNT)

  // Le vidage a effacé le journal : sa première ligne dit ce qui vient de se passer. L'auteur est la fiche de la session **si elle a survécu**
  // (un rôle système) ; un autre rôle a perdu sa fiche avec les autres, son nom reste alors dans le contexte. `record` ne lève jamais.
  await AuditServicesImpl.record({
    authorId:
      currentUser.role?.kind === "system" ? currentUser.employeeId : null,
    action: "database.truncated",
    targetLabel: name,
    searchTerms: [name],
    data: {
      context: {
        database: name,
        scope,
        actor: currentUser.name,
        removedAccounts: outcome.removed.accounts,
        removedEmployees: outcome.removed.employees,
        removedMedias: outcome.removed.medias,
        keptAccounts: outcome.kept.accounts,
        keptProperties: outcome.kept.properties,
      },
    },
  })

  return { database: name, scope, ...outcome }
}

export const DatabaseServicesImpl: DatabaseServices = {
  async describe() {
    await AccountsServicesImpl.requirePermission("database:read")
    const [name, accounts] = await Promise.all([
      DatabaseReadRepositoriesImpl.currentName(),
      DatabaseReadRepositoriesImpl.countAccounts(),
    ])
    return {
      name,
      systemAccounts: accounts.system,
      otherAccounts: accounts.total - accounts.system,
    }
  },

  clear: (dto) => clearWith("all", dto),

  clearKeepingCatalog: (dto) => clearWith("catalog", dto),
}
