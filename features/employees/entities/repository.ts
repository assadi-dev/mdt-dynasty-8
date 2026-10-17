import type { EmployeesSqlInfer, EmployeesSqlInsert } from "@/db/schemas"

export interface IEmployeesReadRepository {
  // Fiche (non supprimée) rattachée à un compte, null si aucune.
  findByUserId(userId: string): Promise<EmployeesSqlInfer | null>
  findSectors(employeeId: string): Promise<string[]>
}

export interface IEmployeesWriteRepository {
  // Champs que l'employé modifie lui-même sur sa fiche.
  updateProfile(
    employeeId: string,
    data: Pick<
      EmployeesSqlInsert,
      "firstName" | "lastName" | "birthDate" | "phone"
    >
  ): Promise<void>
}
