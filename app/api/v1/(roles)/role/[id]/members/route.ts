import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { RolesServicesImpl } from "@/features/roles/services"

// GET /api/v1/role/[id]/members  → [{ id, firstName, lastName }] (`role:read`)
// Les fiches employé dont le compte porte ce rôle, par nom. Aucune donnée RH.
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/role/[id]/members">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await RolesServicesImpl.members(id))
  } catch (error) {
    return handleApiError(error)
  }
}
