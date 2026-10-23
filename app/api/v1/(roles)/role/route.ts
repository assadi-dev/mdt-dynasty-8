import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateRoleDto } from "@/features/roles/dto/schema"
import { RolesServicesImpl } from "@/features/roles/services"

// POST /api/v1/role  { name, afterRoleId, copyFromRoleId? }
// Crée un rôle juste sous `afterRoleId` ; les rôles plus bas descendent d'un rang (`role:create`).
export async function POST(request: NextRequest) {
  try {
    const role = await RolesServicesImpl.create(
      await readJsonBody<CreateRoleDto>(request)
    )
    return NextResponse.json(role, { status: 201 })
  } catch (error) {
    return handleApiError(error)
  }
}
