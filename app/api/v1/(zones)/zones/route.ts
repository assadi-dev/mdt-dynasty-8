import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListZonesDto } from "@/features/zones/dto/schema"
import { ZonesServicesImpl } from "@/features/zones/services"

// GET /api/v1/zones?page&pageSize&search&orderBy&orderDirection
// `search` : chaque mot doit se retrouver dans le nom ou la description. `orderBy` : name, createdAt ou
// updatedAt. Exige `zone:read`. (Les écritures — `POST /zone`, `PATCH` / `DELETE /zone/[id]`, `DELETE /zones` — ne
// sont pas encore exposées.)
export async function GET(request: NextRequest) {
  try {
    const page = await ZonesServicesImpl.collections(
      readSearchParams<ListZonesDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
