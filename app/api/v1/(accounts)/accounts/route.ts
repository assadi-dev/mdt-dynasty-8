import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListAccountsDto } from "@/features/accounts/dto/schema"
import { AccountsServicesImpl } from "@/features/accounts/services"

// GET /api/v1/accounts?page&pageSize&search&orderBy&orderDirection&status&roleIds
// Les comptes de connexion (`account:read`). `status` : `active` ou `suspended` ; `roleIds` : un ou
// plusieurs rôles séparés par des virgules (`roleIds=a,b`). Les actions sur un compte passent par sa
// fiche (`/api/v1/employee/[id]/…`) : le service des employés orchestre la fiche et son compte.
export async function GET(request: NextRequest) {
  try {
    const page = await AccountsServicesImpl.collections(
      readSearchParams<ListAccountsDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
