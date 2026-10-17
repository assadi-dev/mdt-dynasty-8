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
  grade: string
): EmployeeProfile {
  return {
    firstName: row.firstName,
    lastName: row.lastName,
    gender: row.gender,
    birthDate: row.birthDate ?? "",
    phone: row.phone ?? "",
    grade,
    iban: row.iban ?? "",
    sectors,
    updatedAt: row.updatedAt,
  }
}

// Un compte est toujours rattaché à un employé (la création du compte crée sa fiche) : une
// fiche absente signale une donnée anormale (fiche supprimée à la main…), pas un cas normal.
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
  // Le grade est le nom du rôle du compte : `currentUser.role` le porte déjà. Chaîne vide si
  // le compte n'a pas de rôle.
  return profileFactory(row, sectors, currentUser.role?.name ?? "")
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
    // `user.name` (nom de la session Better Auth) suit la fiche : « prénom nom ». Deux écritures
    // sans transaction commune ; si la seconde échoue, la fiche est déjà à jour (c'est elle qui
    // fait foi à l'affichage) et un nouvel enregistrement resynchronise le compte.
    await AccountsServicesImpl.syncMyAccountName({
      firstName: result.data.firstName,
      lastName: result.data.lastName,
    })
    return loadProfile(currentUser)
  },
}
