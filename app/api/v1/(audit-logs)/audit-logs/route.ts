import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListAuditLogsDto } from "@/features/audit/dto/schema"
import { AuditServicesImpl } from "@/features/audit/services"

// Le journal est en lecture seule : la collection se lit au pluriel (`/audit-logs`), une ligne au singulier (`/audit-log/[id]`).
// Aucune écriture par l'API : le journal s'écrit par les services des features (`AuditServicesImpl.record`).

// GET /api/v1/audit-logs?page&pageSize&search&from&to&authorIds&categories&resources&actions&targetId&batchId&restorable&orderBy&orderDirection
// `audit-log:read-all`. `from` et `to` : des jours AAAA-MM-JJ ; les listes sont séparées par des virgules ; `restorable=true` est réservé
// au rôle système. Sans paramètre : la première page, la plus récente d'abord.
export async function GET(request: NextRequest) {
  try {
    const page = await AuditServicesImpl.collections(
      readSearchParams<ListAuditLogsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
