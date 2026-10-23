import { NextResponse, type NextRequest } from "next/server"

import { handleApiError, readSearchParams } from "@/app/api/api-handlers"
import type { ListTeamDto } from "@/features/employees/dto/schema"
import { EmployeesServicesImpl } from "@/features/employees/services"

// GET /api/v1/employees/team?page&pageSize&search&orderBy&orderDirection
// Le trombinoscope : l'équipe de l'agence, du plus haut rang au plus bas. Une session suffit (pas
// de permission `employee:read`) ; la réponse ne porte ni IBAN ni donnée RH, seulement ce que la
// carte affiche : { id, firstName, lastName, phone, photoUrl, role }.
export async function GET(request: NextRequest) {
  try {
    const page = await EmployeesServicesImpl.team(
      readSearchParams<ListTeamDto>(request)
    )
    return NextResponse.json(page)
  } catch (error) {
    return handleApiError(error)
  }
}
