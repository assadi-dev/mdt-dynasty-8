import { NotFound } from "@/core/http/http-errors"
import type { EmployeesSqlInfer } from "@/db/schemas"
import type { CurrentUser } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"
import { ValidationError } from "@/lib/errors"

import type { EmployeeProfile } from "./dto/schema"
import { employeesValidator } from "./dto/validator"
import type { EmployeesServices } from "./entities/services"
import { EmployeesReadRepositoriesImpl } from "./repositories/read"
import { EmployeesWriteRepositoriesImpl } from "./repositories/write"

function profileFactory(
  row: EmployeesSqlInfer,
  sectors: string[],
  position: string | null
): EmployeeProfile {
  return {
    firstName: row.firstName,
    lastName: row.lastName,
    gender: row.gender,
    birthDate: row.birthDate ?? "",
    phone: row.phone ?? "",
    position,
    matricule: row.matricule,
    sectors,
    updatedAt: row.updatedAt,
  }
}

// Un compte est toujours rattaché à un employé : une fiche absente signale une donnée à
// reprendre (compte antérieur aux fiches : `pnpm db:backfill-employees`), pas un cas normal.
async function findMyEmployee(currentUser: CurrentUser) {
  const row = await EmployeesReadRepositoriesImpl.findByUserId(currentUser.id)
  if (!row) {
    throw new NotFound("Aucune fiche employé n'est rattachée à ce compte.")
  }
  return row
}

async function loadProfile(currentUser: CurrentUser) {
  const row = await findMyEmployee(currentUser)
  const sectors = await EmployeesReadRepositoriesImpl.findSectors(row.id)
  // Le grade est le rôle du compte : `currentUser.role` le porte déjà.
  return profileFactory(row, sectors, currentUser.role?.name ?? null)
}

export const EmployeesServicesImpl: EmployeesServices = {
  async getMyProfile() {
    const currentUser = await AccountsServicesImpl.requireUser()
    return loadProfile(currentUser)
  },

  async updateMyProfile(dto) {
    const result = employeesValidator.validateUpdateMyProfile(dto)
    if (!result.success) throw new ValidationError(result.error)
    const currentUser = await AccountsServicesImpl.requireUser()
    const row = await findMyEmployee(currentUser)
    await EmployeesWriteRepositoriesImpl.updateProfile(row.id, {
      firstName: result.data.firstName,
      lastName: result.data.lastName,
      // Facultative : vide = pas de date.
      birthDate: result.data.birthDate || null,
      phone: result.data.phone,
    })
    return loadProfile(currentUser)
  },
}
