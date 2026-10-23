import { NextResponse, type NextRequest } from "next/server"

import { handleApiError } from "@/app/api/api-handlers"
import { LinksServicesImpl } from "@/features/links/services"

// GET /api/v1/link/[id]/frame  → { status: "embeddable" | "refused" | "insecure" | "unreachable" }
// Le lien peut-il s'afficher dans le navigateur intégré ? Le serveur lit les en-têtes de la page.
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/v1/link/[id]/frame">
) {
  try {
    const { id } = await ctx.params
    return NextResponse.json(await LinksServicesImpl.frame(id))
  } catch (error) {
    return handleApiError(error)
  }
}
