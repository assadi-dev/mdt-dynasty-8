import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readJsonBody } from "@/app/api/api-handlers"
import type { CreateMcpTokenDto } from "@/features/mcp/dto/schema"
import { McpServicesImpl } from "@/features/mcp/services"

// POST /api/v1/mcp-token  { hours?: 1 | 8 | 24 }
// Génère un jeton d'accès MCP au nom de l'employé connecté (Mon profil › Préférences) et le rend **une seule fois** :
// { token, expiresAt, url }. Le jeton est un secret : la réponse ne se met jamais en cache.
export async function POST(request: NextRequest) {
  try {
    const token = await McpServicesImpl.createToken(
      await readJsonBody<CreateMcpTokenDto>(request)
    )
    return NextResponse.json(token, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    })
  } catch (error) {
    return handleApiError(error)
  }
}
