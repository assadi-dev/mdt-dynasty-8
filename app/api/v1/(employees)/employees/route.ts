import { NextResponse, type NextRequest } from "next/server"

import {
  handleApiError,
  readJsonBody,
  readSearchParams,
} from "@/app/api/api-handlers"
import type {
  DeleteManyEmployeesDto,
  ListEmployeesDto,
} from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// La collection se lit et se supprime au pluriel (`/employees`) ; un employé se crée, se lit, se
// modifie et se supprime au singulier (`/employee`).

// GET /api/v1/employees?page&pageSize&search&orderBy&orderDirection&status&roleIds&sector
// `status` : `active` ou `suspended` ; `roleIds` : un ou plusieurs grades séparés par des
// virgules (`roleIds=a,b`).
export async function GET(request: NextRequest) {
  try {
    const page = await EmployeesServicesImpl.collections(
      readSearchParams<ListEmployeesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}

// DELETE /api/v1/employees  { ids: [...] }
// Supprime plusieurs employés (leur compte de connexion, puis leur fiche), un par un. Réponse 200 :
// { success: [ids supprimés], fail: [{ id, reason }] }. Un employé refusé (sa propre fiche, un rang
// supérieur, le dernier Admin, introuvable) est en `fail` sans empêcher la suppression des autres.
export async function DELETE(request: NextRequest) {
  try {
    const result = await EmployeesServicesImpl.deleteMany(
      await readJsonBody<DeleteManyEmployeesDto>(request)
    )
    return NextResponse.json(result)
  } catch (error) {
    return handleApiError(error)
  }
}
