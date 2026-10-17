import type { EmployeeProfile, UpdateMyProfileDto } from "../dto/schema"

export type EmployeesServices = {
  // Fiche de l'employé connecté. Lève UnauthenticatedError.
  getMyProfile(): Promise<EmployeeProfile>
  // Met à jour sa propre fiche (pas de permission `employee:update` : elle vise la fiche
  // des autres). Lève ValidationError, UnauthenticatedError.
  updateMyProfile(dto: UpdateMyProfileDto): Promise<EmployeeProfile>
}
