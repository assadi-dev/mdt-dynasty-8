import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListEmployeesDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// La collection se lit au pluriel (`/employees`) ; un employé se crée et se lit au singulier
// (`/employee`).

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
