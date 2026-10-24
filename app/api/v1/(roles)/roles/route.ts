import { NextResponse } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { RolesServicesImpl } from "@/features/roles/services"

// GET /api/v1/roles  → [{ id, name, level, kind, permissions, memberCount, editable }], du plus haut
// rang au plus bas (`role:read`). Pas de pagination : les rôles sont peu nombreux et tous affichés.
export async function GET() {
  try {
    return NextResponse.json(await RolesServicesImpl.collections())
  } catch (error) {
    return handleApiError(error)
  }
}
