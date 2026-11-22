import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { AuditServicesImpl } from "@/features/audit/services"

// GET /api/v1/audit-log/[id]
// `audit-log:read-all`. Le détail d'une ligne (ce qui a changé, ce qui a été saisi, l'instantané d'une suppression), en libellé / valeur.
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/audit-log/[id]">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await AuditServicesImpl.getById(id))
  } catch (error) {
    return handleApiError(error)
  }
}
